package com.his.service;

import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.his.common.JwtUtils;
import com.his.dto.ChangePasswordRequest;
import com.his.dto.LoginRequest;
import com.his.dto.PasswordResetConfirmRequest;
import com.his.entity.PasswordResetToken;
import com.his.entity.SysUser;
import com.his.repository.PasswordResetTokenRepository;
import com.his.repository.RefreshTokenRepository;
import com.his.repository.SysUserRepository;
import com.his.security.LoginAttemptService;
import com.his.test.base.BaseServiceTest;
import com.his.vo.LoginVO;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@DisplayName("认证服务测试")
class AuthServiceTest extends BaseServiceTest {

    @Mock
    private SysUserRepository sysUserRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtils jwtUtils;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private LoginAttemptService loginAttemptService;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @InjectMocks
    private AuthService authService;

    @Test
    @DisplayName("登录成功应返回mustChangePassword标志")
    void loginShouldReturnMustChangePasswordFlag() {
        String username = "admin1";
        String password = "pass123";

        SysUser user = new SysUser();
        user.setId(1L);
        user.setUsername(username);
        user.setPassword("$2b$10$hashhashhashhashhashhashhashhashhashhashhashhashhash");
        user.setRole("ADMIN");
        user.setRealName("管理员一号");
        user.setStatus((short) 1);
        user.setMustChangePassword((short) 1);
        user.setRelatedId(10L);

        when(sysUserRepository.findByUsername(username)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(password, user.getPassword())).thenReturn(true);
        when(jwtUtils.generateToken(anyLong(), anyString(), anyString(), anyLong(), anyInt())).thenReturn("token-123");
        doNothing().when(loginAttemptService).checkAllowed(anyString(), anyString());
        when(refreshTokenRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        LoginRequest req = new LoginRequest();
        req.setUsername(username);
        req.setPassword(password);

        LoginVO vo = authService.login(req, "127.0.0.1");
        assertThat(vo.getToken()).isEqualTo("token-123");
        assertThat(vo.getRole()).isEqualTo("ADMIN");
        assertThat(vo.getMustChangePassword()).isTrue();
        assertThat(vo.getRefreshToken()).isNotBlank();
        verify(loginAttemptService, times(1)).recordSuccess(anyString(), anyString());
    }

    @Test
    @DisplayName("修改密码成功应清除mustChangePassword并保存新密码")
    void changePasswordShouldUpdateAndClearFlag() {
        Long userId = 10L;
        SysUser user = new SysUser();
        user.setId(userId);
        user.setUsername("user10");
        user.setPassword("$2b$10$oldhasholdhasholdhasholdhasholdhasholdhasholdha");
        user.setStatus((short) 1);
        user.setMustChangePassword((short) 1);

        when(sysUserRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("OldPass123!", user.getPassword())).thenReturn(true);
        when(passwordEncoder.encode("NewPass123!@#")).thenReturn("$2b$10$newhashnewhashnewhashnewhashnewhashnewhashnew");
        when(sysUserRepository.save(any(SysUser.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ChangePasswordRequest req = new ChangePasswordRequest();
        req.setOldPassword("OldPass123!");
        req.setNewPassword("NewPass123!@#");
        authService.changePassword(userId, req);

        assertThat(user.getPassword()).startsWith("$2");
        assertThat(user.getMustChangePassword()).isEqualTo((short) 0);
        verify(sysUserRepository, times(1)).save(any(SysUser.class));
    }

    @Test
    @DisplayName("修改密码原密码错误应抛异常")
    void changePasswordShouldFailOnWrongOldPassword() {
        Long userId = 20L;
        SysUser user = new SysUser();
        user.setId(userId);
        user.setUsername("user20");
        user.setPassword("$2b$10$oldhash");
        user.setStatus((short) 1);

        when(sysUserRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("WrongOld", user.getPassword())).thenReturn(false);

        ChangePasswordRequest req = new ChangePasswordRequest();
        req.setOldPassword("WrongOld");
        req.setNewPassword("NewPass123!@#");

        assertThatThrownBy(() -> authService.changePassword(userId, req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("原密码不正确");
    }

    @Test
    @DisplayName("确认重置密码成功应更新密码并标记令牌已使用")
    void confirmPasswordResetShouldUpdatePasswordAndMarkUsed() {
        String token = "token";
        String tokenHash = sha256Hex(token);

        PasswordResetToken prt = new PasswordResetToken();
        prt.setMainId(1L);
        prt.setUserMainId(10L);
        prt.setTokenHash(tokenHash);
        prt.setExpiresAt(java.time.LocalDateTime.now().plusMinutes(5));

        SysUser user = new SysUser();
        user.setId(10L);
        user.setStatus((short) 1);

        when(passwordResetTokenRepository.findByTokenHashAndUsedAtIsNullAndExpiresAtAfter(anyString(), any()))
                .thenReturn(Optional.of(prt));
        when(sysUserRepository.findById(10L)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("NewPass123!@#")).thenReturn("$2b$10$newhash");
        when(sysUserRepository.save(any(SysUser.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordResetTokenRepository.markUsed(anyLong(), any())).thenReturn(1);

        PasswordResetConfirmRequest req = new PasswordResetConfirmRequest();
        req.setResetToken(token);
        req.setNewPassword("NewPass123!@#");

        authService.confirmPasswordReset(req);

        assertThat(user.getMustChangePassword()).isEqualTo((short) 0);
        verify(sysUserRepository, times(1)).save(any(SysUser.class));
        verify(passwordResetTokenRepository, times(1)).markUsed(anyLong(), any());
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
            throw new IllegalStateException(e);
        }
    }
}
