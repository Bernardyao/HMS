package com.his.controller;

import java.time.Duration;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.his.common.Result;
import com.his.common.SecurityUtils;
import com.his.dto.ChangePasswordRequest;
import com.his.dto.LoginRequest;
import com.his.dto.PasswordResetConfirmRequest;
import com.his.dto.TokenRefreshRequest;
import com.his.log.annotation.AuditLog;
import com.his.log.annotation.AuditType;
import com.his.log.utils.LogUtils;
import com.his.security.ClientIpUtils;
import com.his.service.AuthService;
import com.his.vo.LoginVO;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 认证控制器
 *
 * <p>负责用户登录、登出、Token验证等认证相关功能</p>
 *
 * <h3>主要功能</h3>
 * <ul>
 *   <li><b>用户登录</b>：用户名密码登录，返回JWT Token</li>
 *   <li><b>Token验证</b>：验证Token是否有效</li>
 *   <li><b>用户登出</b>：清除客户端Token（服务端无状态）</li>
 * </ul>
 *
 * <h3>接口说明</h3>
 * <ul>
 *   <li>登录接口：POST /auth/login（无需认证）</li>
 *   <li>Token验证：GET /auth/validate（需要认证）</li>
 * </ul>
 *
 * @author HIS 开发团队
 * @version 1.0
 * @since 1.0
 * @see com.his.service.AuthService
 */
@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "认证管理", description = "用户登录、登出等认证相关接口")
public class AuthController {

    private final AuthService authService;

    @Value("${app.security.cookies.access-token-name:hms_at}")
    private String accessTokenCookieName;

    @Value("${app.security.cookies.refresh-token-name:hms_rt}")
    private String refreshTokenCookieName;

    @Value("${app.security.cookies.same-site:Strict}")
    private String cookieSameSite;

    @Value("${app.security.cookies.secure:false}")
    private boolean cookieSecure;

    @Value("${jwt.expiration}")
    private long accessTokenExpirationMs;

    @Value("${jwt.refresh-expiration:604800000}")
    private long refreshTokenExpirationMs;

    /**
     * 用户登录
     *
     * @param request 登录请求
     * @return 登录响应
     */
    @PostMapping("/login")
    @Operation(summary = "用户登录", description = "用户通过用户名和密码登录系统，返回 JWT Token")
    @SecurityRequirements() // 明确标记此接口不需要认证
    @AuditLog(
        module = "认证管理",
        action = "用户登录",
        description = "用户登录系统",
        auditType = AuditType.SENSITIVE_OPERATION
    )
    public Result<LoginVO> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpServletRequest, HttpServletResponse httpServletResponse) {
        String clientIp = ClientIpUtils.getClientIp(httpServletRequest);
        LogUtils.logBusinessOperation("认证管理", "用户登录尝试", "来源IP: " + clientIp);
        try {
            LoginVO loginVO = authService.login(request, clientIp);
            setAuthCookies(httpServletResponse, loginVO.getToken(), loginVO.getRefreshToken());
            return Result.success("登录成功", loginVO);
        } catch (RuntimeException e) {
            String message = e.getMessage();
            if (message != null && (message.contains("用户名或密码错误") || message.contains("停用"))) {
                return Result.error(401, "用户名或密码错误");
            }
            throw e; // 其他异常继续抛出
        }
    }

    /**
     * 验证 Token
     *
     * @param token JWT Token
     * @return 验证结果
     */
    @GetMapping("/validate")
    @Operation(summary = "验证Token", description = "验证 JWT Token 是否有效")
    @SecurityRequirements() // 此接口不需要认证
    public Result<Boolean> validateToken(@RequestHeader(value = "Authorization", required = false) String token,
                                         HttpServletRequest httpServletRequest) {
        String accessToken = token;
        if (accessToken != null && accessToken.startsWith("Bearer ")) {
            accessToken = accessToken.substring(7);
        }
        if ((accessToken == null || accessToken.isBlank()) && httpServletRequest.getCookies() != null) {
            for (jakarta.servlet.http.Cookie cookie : httpServletRequest.getCookies()) {
                if (cookie != null && accessTokenCookieName.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    accessToken = cookie.getValue();
                    break;
                }
            }
        }
        if (accessToken == null || accessToken.isBlank()) {
            return Result.error(401, "Token 验证失败");
        }
        boolean valid = authService.validateToken(accessToken);
        if (!valid) {
            return Result.error(401, "Token 验证失败");
        }
        return Result.success("Token 有效", valid);
    }

    /**
     * 登出（客户端删除 Token 即可，服务端无需处理）
     * 注意：此接口在SecurityConfig中配置为permitAll，无需认证
     *
     * @return 登出结果
     */
    @PostMapping("/logout")
    @Operation(summary = "用户登出", description = "用户登出系统（JWT 模式下客户端删除 Token 即可）")
    @AuditLog(
        module = "认证管理",
        action = "用户登出",
        description = "用户退出系统",
        auditType = AuditType.BUSINESS
    )
    public Result<String> logout(@RequestBody(required = false) TokenRefreshRequest request,
                                 HttpServletRequest httpServletRequest,
                                 HttpServletResponse httpServletResponse) {
        LogUtils.logBusinessOperation("认证管理", "用户登出", "用户主动登出");
        TokenRefreshRequest effective = request;
        if (effective == null) {
            String cookieToken = getCookieValue(httpServletRequest, refreshTokenCookieName);
            if (cookieToken != null && !cookieToken.isBlank()) {
                effective = new TokenRefreshRequest();
                effective.setRefreshToken(cookieToken);
            }
        }
        authService.logout(effective);
        clearAuthCookies(httpServletResponse);
        return Result.success("登出成功", null);
    }

    /**
     * 用户自助修改密码
     *
     * @param request 改密请求（原密码与新密码）
     * @return 修改结果
     */
    @PostMapping("/change-password")
    @Operation(summary = "修改密码", description = "用户自助修改密码，需提供原密码进行校验")
    @PreAuthorize("isAuthenticated()")
    @AuditLog(
        module = "认证管理",
        action = "修改密码",
        description = "用户修改密码",
        auditType = AuditType.SENSITIVE_OPERATION
    )
    public Result<String> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        try {
            Long userId = SecurityUtils.getCurrentUserId();
            authService.changePassword(userId, request);
            return Result.success("密码修改成功", null);
        } catch (RuntimeException e) {
            String msg = e.getMessage();
            if (msg != null && msg.contains("原密码不正确")) {
                return Result.error(401, "原密码不正确");
            } else if (msg != null && msg.contains("账号已被停用")) {
                return Result.error(401, "账号已被停用，请联系管理员");
            } else if (msg != null && msg.contains("用户不存在")) {
                return Result.error(404, "用户不存在");
            }
            throw e;
        }
    }

    @PostMapping("/password-reset/confirm")
    @Operation(summary = "确认重置密码", description = "使用一次性重置令牌设置新密码")
    @SecurityRequirements()
    public Result<String> confirmPasswordReset(@Valid @RequestBody PasswordResetConfirmRequest request) {
        try {
            authService.confirmPasswordReset(request);
            return Result.success("密码重置成功", null);
        } catch (RuntimeException e) {
            String msg = e.getMessage();
            if (msg != null && msg.contains("无效") || msg != null && msg.contains("过期")) {
                return Result.error(400, "重置令牌无效或已过期");
            }
            throw e;
        }
    }

    @PostMapping("/refresh")
    @Operation(summary = "刷新Token", description = "使用刷新令牌获取新的访问令牌")
    @SecurityRequirements()
    public Result<LoginVO> refresh(@RequestBody(required = false) TokenRefreshRequest request,
                                   HttpServletRequest httpServletRequest,
                                   HttpServletResponse httpServletResponse) {
        String clientIp = ClientIpUtils.getClientIp(httpServletRequest);
        String userAgent = httpServletRequest.getHeader("User-Agent");
        try {
            TokenRefreshRequest effective = request;
            if (effective == null || effective.getRefreshToken() == null || effective.getRefreshToken().isBlank()) {
                String cookieToken = getCookieValue(httpServletRequest, refreshTokenCookieName);
                if (cookieToken != null && !cookieToken.isBlank()) {
                    effective = new TokenRefreshRequest();
                    effective.setRefreshToken(cookieToken);
                }
            }
            if (effective == null || effective.getRefreshToken() == null || effective.getRefreshToken().isBlank()) {
                return Result.error(400, "刷新令牌无效或已过期");
            }
            LoginVO loginVO = authService.refreshAccessToken(effective, clientIp, userAgent);
            setAuthCookies(httpServletResponse, loginVO.getToken(), loginVO.getRefreshToken());
            return Result.success("刷新成功", loginVO);
        } catch (RuntimeException e) {
            String msg = e.getMessage();
            if (msg != null && msg.contains("刷新令牌无效或已过期")) {
                return Result.error(400, "刷新令牌无效或已过期");
            }
            if (msg != null && msg.contains("用户名或密码错误")) {
                return Result.error(401, "认证失败");
            }
            throw e;
        }
    }

    private void setAuthCookies(HttpServletResponse response, String accessToken, String refreshToken) {
        if (accessToken != null && !accessToken.isBlank()) {
            ResponseCookie cookie = ResponseCookie.from(accessTokenCookieName, accessToken)
                    .httpOnly(true)
                    .secure(cookieSecure)
                    .path("/")
                    .sameSite(cookieSameSite)
                    .maxAge(Duration.ofMillis(accessTokenExpirationMs))
                    .build();
            response.addHeader("Set-Cookie", cookie.toString());
        }
        if (refreshToken != null && !refreshToken.isBlank()) {
            ResponseCookie cookie = ResponseCookie.from(refreshTokenCookieName, refreshToken)
                    .httpOnly(true)
                    .secure(cookieSecure)
                    .path("/api/auth")
                    .sameSite(cookieSameSite)
                    .maxAge(Duration.ofMillis(refreshTokenExpirationMs))
                    .build();
            response.addHeader("Set-Cookie", cookie.toString());
        }
    }

    private void clearAuthCookies(HttpServletResponse response) {
        ResponseCookie access = ResponseCookie.from(accessTokenCookieName, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .sameSite(cookieSameSite)
                .maxAge(Duration.ZERO)
                .build();
        ResponseCookie refresh = ResponseCookie.from(refreshTokenCookieName, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/api/auth")
                .sameSite(cookieSameSite)
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader("Set-Cookie", access.toString());
        response.addHeader("Set-Cookie", refresh.toString());
    }

    private String getCookieValue(HttpServletRequest request, String name) {
        if (request.getCookies() == null) {
            return null;
        }
        for (jakarta.servlet.http.Cookie cookie : request.getCookies()) {
            if (cookie != null && name.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
