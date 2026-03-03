package com.his.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.his.common.JwtUtils;
import com.his.dto.ChangePasswordRequest;
import com.his.dto.LoginRequest;
import com.his.dto.PasswordResetConfirmRequest;
import com.his.dto.TokenRefreshRequest;
import com.his.entity.PasswordResetToken;
import com.his.entity.RefreshToken;
import com.his.entity.SysUser;
import com.his.enums.UserRole;
import com.his.repository.PasswordResetTokenRepository;
import com.his.repository.RefreshTokenRepository;
import com.his.repository.SysUserRepository;
import com.his.security.LoginAttemptService;
import com.his.vo.LoginVO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 认证服务类
 *
 * <p>负责处理用户登录、Token 验证等认证相关业务逻辑。
 * 是 HIS 系统认证体系的核心服务之一。
 *
 * <h3>核心功能</h3>
 * <ul>
 *   <li><b>用户登录：</b>验证用户名密码，生成包含完整用户信息的 JWT Token</li>
 *   <li><b>Token 验证：</b>检查 Token 的有效性和过期时间</li>
 *   <li><b>用户信息提取：</b>从 Token 中解析并获取用户实体</li>
 * </ul>
 *
 * <h3>登录流程与安全设计</h3>
 * <pre>
 * 1. 前端提交登录请求 → POST /auth/login
 *    Body: { "username": "doctor001", "password": "******" }
 *
 * 2. 后端验证用户名密码（BCrypt 加密比对）
 *
 * 3. 从数据库查询用户的 relatedId（关键步骤）
 *    - 对于医生：relatedId = his_doctor.main_id (via related_id column)
 *    - 对于护士：relatedId = 护士ID (via related_id column)
 *    - 对于管理员：relatedId = null
 *
 * 4. 生成 JWT Token，将 userId、username、role、relatedId 写入 Claims
 *    ↓
 *    Token 示例：eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidXNlcm5hbWUiOi...
 *
 * 5. 返回给前端：
 *    {
 *      "code": 200,
 *      "data": {
 *        "token": "eyJhbGciOi...",
 *        "role": "DOCTOR",
 *        "realName": "张医生",
 *        "userId": 1,
 *        "relatedId": 10    ← 医生ID
 *      }
 *    }
 *
 * 6. 前端存储 Token 并在后续请求中携带（Authorization: Bearer {token}）
 *
 * 7. 后端通过 {@link com.his.config.JwtAuthenticationFilter} 拦截请求，
 *    解析 Token，将用户信息设置到 SecurityContext
 *
 * 8. 业务代码通过 {@link com.his.common.SecurityUtils} 获取当前用户信息
 * </pre>
 *
 * <h3>relatedId 的核心作用（防止 IDOR 攻击）</h3>
 * <p><b>问题背景：</b>如果后端接口直接信任前端传递的 doctorId 参数，
 * 攻击者可以修改参数值查看其他医生的数据（水平越权）。
 *
 * <p><b>解决方案：</b>在登录时将 relatedId 写入 JWT Token，
 * 业务代码从 Token 中提取此值，而非信任前端传参。
 *
 * <pre>
 * // ❌ 不安全：直接使用前端传递的 doctorId
 * {@code @GetMapping("/api/doctor/waiting-list")}
 * public Result getWaitingList(@RequestParam Long doctorId) {
 *     return doctorService.getWaitingList(doctorId); // 可被攻击者修改
 * }
 *
 * // ✅ 安全：从 JWT Token 获取 doctorId
 * {@code @GetMapping("/api/doctor/waiting-list")}
 * public Result getWaitingList() {
 *     Long doctorId = SecurityUtils.getCurrentDoctorId(); // 无法伪造
 *     return doctorService.getWaitingList(doctorId);
 * }
 * </pre>
 *
 * <h3>依赖的组件</h3>
 * <ul>
 *   <li>{@link JwtUtils} - JWT Token 生成和解析</li>
 *   <li>{@link SysUserRepository} - 用户数据查询</li>
 *   <li>{@link PasswordEncoder} - BCrypt 密码加密验证</li>
 * </ul>
 *
 * @author HIS 开发团队
 * @version 1.0
 * @see com.his.common.JwtUtils
 * @see com.his.common.SecurityUtils
 * @see com.his.config.JwtAuthenticationFilter
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final SysUserRepository sysUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final LoginAttemptService loginAttemptService;
    private final RefreshTokenRepository refreshTokenRepository;

    @Value("${jwt.expiration}")
    private long accessTokenExpirationMs;

    @Value("${jwt.refresh-expiration:604800000}")
    private long refreshTokenExpirationMs;

    /**
     * 用户登录
     *
     * <p><b>核心业务逻辑：</b>验证用户身份并生成包含完整用户信息的 JWT Token
     *
     * <p><b>登录流程：</b>
     * <ol>
     *   <li>根据用户名查询用户记录（his_sysuser表）</li>
     *   <li>检查账号状态（是否被停用）</li>
     *   <li>验证密码（BCrypt 加密比对）</li>
     *   <li><b>【关键步骤】</b>验证数据完整性，确保医生/护士等角色已关联业务ID</li>
     *   <li>生成 JWT Token，将 relatedId（医生ID）写入 Token Claims</li>
     *   <li>返回 Token 和用户基本信息</li>
     * </ol>
     *
     * <p><b>relatedId 的安全意义：</b>
     * <ul>
     *   <li>relatedId 来源于数据库（his_sysuser.related_id），对于医生角色即 his_doctor.main_id</li>
     *   <li>这个值由服务端控制，前端无法篡改</li>
     *   <li>后续业务接口通过 {@link com.his.common.SecurityUtils#getCurrentDoctorId()} 获取此值</li>
     *   <li>即使攻击者修改请求参数，也无法伪造 Token 中的 relatedId</li>
     * </ul>
     *
     * <p><b>返回数据示例：</b>
     * <pre>
     * {
     *   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     *   "role": "DOCTOR",
     *   "realName": "张医生",
     *   "userId": 1,
     *   "relatedId": 10    ← 医生ID
     * }
     * </pre>
     *
     * <p><b>异常处理：</b>
     * <ul>
     *   <li>用户不存在 → RuntimeException("用户名或密码错误")</li>
     *   <li>账号被停用 → RuntimeException("账号已被停用，请联系管理员")</li>
     *   <li>密码错误 → RuntimeException("用户名或密码错误")</li>
     *   <li>数据完整性违规 → DataIntegrityViolationException</li>
     * </ul>
     *
     * @param request 登录请求（包含 username 和 password）
     * @return 登录响应（包含 JWT Token、用户角色、姓名、ID、relatedId）
     * @throws RuntimeException 如果登录失败（用户名密码错误、账号被停用等）
     * @throws DataIntegrityViolationException 如果用户角色需要关联ID但未配置
     *
     * @see JwtUtils#generateToken(Long, String, String, Long) 生成包含 relatedId 的 Token
     * @see com.his.common.SecurityUtils#getCurrentDoctorId() 业务代码中获取医生ID的方式
     */
    public LoginVO login(LoginRequest request, String clientIp) {
        String username = request.getUsername();
        String password = request.getPassword();

        loginAttemptService.checkAllowed(clientIp, username);
        LocalDateTime now = LocalDateTime.now();

        // 1. 查询用户
        SysUser user = sysUserRepository.findByUsername(username)
                .orElseThrow(() -> {
                    loginAttemptService.recordFailure(clientIp, username);
                    return new RuntimeException("用户名或密码错误");
                });

        // 2. 检查用户状态
        if (user.getStatus() == null || user.getStatus() != (short) 1) {
            loginAttemptService.recordFailure(clientIp, username);
            throw new RuntimeException("用户名或密码错误");
        }

        // 3. 验证密码
        if (!passwordEncoder.matches(password, user.getPassword())) {
            loginAttemptService.recordFailure(clientIp, username);
            throw new RuntimeException("用户名或密码错误");
        }

        // 4. 生成 JWT Token（关键：将 relatedId 写入 Token）
        Long relatedId = user.getRelatedId();

        // 严格的数据完整性检查
        // 医生、护士等业务角色必须有关联的业务实体ID
        if (relatedId == null) {
            String role = user.getRole();
            if (UserRole.DOCTOR.getCode().equals(role)) {
                log.error("数据完整性违规：医生账户未关联医生档案，用户名: {}", username);
                throw new DataIntegrityViolationException("账户未关联到医生个人资料，请联系管理员修复数据");
            }
            // 未来可以扩展对护士、药师等角色的检查
        }

        // relatedId 对于医生角色即医生ID（his_doctor.main_id）
        // 后续业务接口通过 SecurityUtils.getCurrentDoctorId() 获取此值，防止水平越权
        String token = jwtUtils.generateToken(
                user.getId(),           // 系统用户ID
                user.getUsername(),     // 用户名
                user.getRole(),         // 角色（DOCTOR/ADMIN/NURSE等）
                relatedId,              // 关联ID（医生ID/护士ID等），来源于数据库，无法伪造
                user.getTokenVersion()  // 令牌版本号（用于立即失效）
        );

        user.setLastLoginTime(now);
        sysUserRepository.save(user);

        loginAttemptService.recordSuccess(clientIp, username);

        String refreshToken = generateRefreshToken();
        String refreshTokenHash = sha256Hex(refreshToken);
        LocalDateTime refreshExpiresAt = now.plusNanos(refreshTokenExpirationMs * 1_000_000L);

        RefreshToken refresh = new RefreshToken();
        refresh.setUserMainId(user.getId());
        refresh.setTokenHash(refreshTokenHash);
        refresh.setCreatedAt(now);
        refresh.setExpiresAt(refreshExpiresAt);
        refresh.setCreatedIp(clientIp);
        refreshTokenRepository.save(refresh);

        LocalDateTime accessExpiresAt = now.plusNanos(accessTokenExpirationMs * 1_000_000L);

        // 5. 构建返回结果（前端将 Token 存储并在后续请求中携带）
        return LoginVO.builder()
                .token(token)
                .role(user.getRole())
                .realName(user.getRealName())
                .userId(user.getId())
                .mustChangePassword(user.getMustChangePassword() != null && user.getMustChangePassword() == 1)
                .relatedId(relatedId)  // 也返回给前端展示，但后端不信任此值
                .refreshToken(refreshToken)
                .accessTokenExpiresAt(accessExpiresAt.toString())
                .refreshTokenExpiresAt(refreshExpiresAt.toString())
                .build();
    }

    @Transactional
    public LoginVO refreshAccessToken(TokenRefreshRequest request, String clientIp, String userAgent) {
        LocalDateTime now = LocalDateTime.now();
        String oldRefreshToken = request.getRefreshToken();
        String oldHash = sha256Hex(oldRefreshToken);

        RefreshToken existing = refreshTokenRepository.findValidByTokenHash(oldHash, now)
                .orElseThrow(() -> new RuntimeException("刷新令牌无效或已过期"));

        SysUser user = sysUserRepository.findById(existing.getUserMainId())
                .orElseThrow(() -> new RuntimeException("用户不存在"));

        if (user.getStatus() == null || user.getStatus() != (short) 1) {
            refreshTokenRepository.revokeAllByUserId(user.getId(), now);
            throw new RuntimeException("用户名或密码错误");
        }

        String newAccessToken = jwtUtils.generateToken(
                user.getId(),
                user.getUsername(),
                user.getRole(),
                user.getRelatedId(),
                user.getTokenVersion()
        );

        String newRefreshToken = generateRefreshToken();
        String newRefreshHash = sha256Hex(newRefreshToken);
        LocalDateTime newRefreshExpiresAt = now.plusNanos(refreshTokenExpirationMs * 1_000_000L);

        refreshTokenRepository.revokeById(existing.getMainId(), now, newRefreshHash);

        RefreshToken rotated = new RefreshToken();
        rotated.setUserMainId(user.getId());
        rotated.setTokenHash(newRefreshHash);
        rotated.setCreatedAt(now);
        rotated.setExpiresAt(newRefreshExpiresAt);
        rotated.setCreatedIp(clientIp);
        rotated.setUserAgent(userAgent);
        refreshTokenRepository.save(rotated);

        LocalDateTime accessExpiresAt = now.plusNanos(accessTokenExpirationMs * 1_000_000L);

        return LoginVO.builder()
                .token(newAccessToken)
                .refreshToken(newRefreshToken)
                .accessTokenExpiresAt(accessExpiresAt.toString())
                .refreshTokenExpiresAt(newRefreshExpiresAt.toString())
                .role(user.getRole())
                .realName(user.getRealName())
                .userId(user.getId())
                .mustChangePassword(user.getMustChangePassword() != null && user.getMustChangePassword() == 1)
                .relatedId(user.getRelatedId())
                .build();
    }

    @Transactional
    public void logout(TokenRefreshRequest request) {
        if (request == null || request.getRefreshToken() == null || request.getRefreshToken().isBlank()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        String hash = sha256Hex(request.getRefreshToken());
        refreshTokenRepository.findValidByTokenHash(hash, now).ifPresent(t -> refreshTokenRepository.revokeById(t.getMainId(), now, null));
    }

    /**
     * 验证 Token
     *
     * @param token JWT Token
     * @return 是否有效
     */
    public boolean validateToken(String token) {
        try {
            return jwtUtils.validateToken(token);
        } catch (Exception e) {
            log.error("Token 验证失败: {}", e.getMessage());
            return false;
        }
    }

    /**
     * 从 Token 中获取用户信息
     *
     * @param token JWT Token
     * @return 用户信息
     */
    public SysUser getUserFromToken(String token) {
        try {
            Long userId = jwtUtils.getUserIdFromToken(token);
            return sysUserRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("用户不存在"));
        } catch (Exception e) {
            log.error("从 Token 获取用户信息失败: {}", e.getMessage());
            throw new RuntimeException("Token 无效");
        }
    }

    /**
     * 修改密码
     *
     * <p>用于用户自助修改密码，需提供原密码进行校验。</p>
     *
     * @param userId 当前登录用户ID
     * @param request 改密请求（包含原密码与新密码）
     */
    public void changePassword(Long userId, ChangePasswordRequest request) {
        SysUser user = sysUserRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));

        if (user.getStatus() == null || user.getStatus() != (short) 1) {
            throw new RuntimeException("账号已被停用，请联系管理员");
        }

        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new RuntimeException("原密码不正确");
        }

        String newHash = passwordEncoder.encode(request.getNewPassword());
        user.setPassword(newHash);
        user.setMustChangePassword((short) 0);
        user.setTokenVersion((user.getTokenVersion() != null ? user.getTokenVersion() : 0) + 1);
        sysUserRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(userId, LocalDateTime.now());
        log.info("用户修改密码成功，用户ID: {}", userId);
    }

    @Transactional
    public void confirmPasswordReset(PasswordResetConfirmRequest request) {
        String token = request.getResetToken();
        String tokenHash = sha256Hex(token);

        PasswordResetToken prt = passwordResetTokenRepository
                .findByTokenHashAndUsedAtIsNullAndExpiresAtAfter(tokenHash, LocalDateTime.now())
                .orElseThrow(() -> new RuntimeException("重置令牌无效或已过期"));

        SysUser user = sysUserRepository.findById(prt.getUserMainId())
                .orElseThrow(() -> new RuntimeException("用户不存在"));

        String newHash = passwordEncoder.encode(request.getNewPassword());
        user.setPassword(newHash);
        user.setMustChangePassword((short) 0);
        user.setTokenVersion((user.getTokenVersion() != null ? user.getTokenVersion() : 0) + 1);
        sysUserRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getId(), LocalDateTime.now());

        passwordResetTokenRepository.markUsed(prt.getMainId(), LocalDateTime.now());
        log.info("用户密码重置确认成功，用户ID: {}", user.getId());
    }

    private String generateRefreshToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256Hex(String input) {
        try {
            java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to hash token", e);
        }
    }
}
