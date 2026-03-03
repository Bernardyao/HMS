package com.his.service.impl;

import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import com.his.dto.admin.ResetPasswordResponse;
import com.his.entity.PasswordResetToken;
import com.his.entity.SysUser;
import com.his.repository.AuditLogRepository;
import com.his.repository.ChargeRepository;
import com.his.repository.PasswordResetTokenRepository;
import com.his.repository.PrescriptionRepository;
import com.his.repository.RefreshTokenRepository;
import com.his.repository.RegistrationRepository;
import com.his.repository.SysUserRepository;
import com.his.test.base.BaseServiceTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@DisplayName("AdminUserServiceImpl 重置密码测试")
class AdminUserServiceImplTest extends BaseServiceTest {

    @Mock
    private SysUserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private RegistrationRepository registrationRepository;

    @Mock
    private ChargeRepository chargeRepository;

    @Mock
    private PrescriptionRepository prescriptionRepository;

    @Mock
    private AuditLogRepository auditLogRepository;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @InjectMocks
    private AdminUserServiceImpl adminUserService;

    @Test
    @DisplayName("重置密码应返回一次性令牌，并设置必须修改密码标志")
    void resetPasswordShouldReturnTokenAndRequireChange() {
        Long userId = 100L;
        SysUser user = new SysUser();
        user.setId(userId);
        user.setUsername("user100");
        user.setPassword("$2b$10$AAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB");
        user.setStatus((short) 1);

        ReflectionTestUtils.setField(adminUserService, "passwordResetTokenTtlMinutes", 30L);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode(any())).thenReturn("$2b$10$CCCCCCCCCCCCCCCCCCCCCCDDDDDDDDDDDDDDDDDDDDDDDDDDDDD");
        when(userRepository.save(any(SysUser.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordResetTokenRepository.save(any(PasswordResetToken.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(refreshTokenRepository.revokeAllByUserId(anyLong(), any())).thenReturn(1);

        Optional<ResetPasswordResponse> respOpt = adminUserService.resetPassword(userId);
        assertThat(respOpt).isPresent();
        ResetPasswordResponse resp = respOpt.get();

        assertThat(resp.getUserId()).isEqualTo(userId);
        assertThat(resp.getResetToken()).isNotBlank();
        assertThat(resp.getExpiresAt()).isNotNull();
        assertThat(user.getMustChangePassword()).isEqualTo((short) 1);
        assertThat(user.getPassword()).startsWith("$2");

        ArgumentCaptor<PasswordResetToken> tokenCaptor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(passwordResetTokenRepository).deleteActiveTokensByUser(userId);
        verify(passwordResetTokenRepository).save(tokenCaptor.capture());
        PasswordResetToken saved = tokenCaptor.getValue();
        assertThat(saved.getUserMainId()).isEqualTo(userId);
        assertThat(saved.getTokenHash()).isEqualTo(sha256Hex(resp.getResetToken()));
    }

    @Test
    @DisplayName("重置密码应生成强密码并写入新哈希")
    void resetPasswordShouldGenerateStrongPasswordAndEncode() {
        Long userId = 200L;
        SysUser user = new SysUser();
        user.setId(userId);
        user.setUsername("user200");
        user.setPassword("$2b$10$AAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB");
        user.setStatus((short) 1);

        ReflectionTestUtils.setField(adminUserService, "passwordResetTokenTtlMinutes", 30L);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode(any())).thenReturn("$2b$10$CCCCCCCCCCCCCCCCCCCCCCDDDDDDDDDDDDDDDDDDDDDDDDDDDDD");
        when(userRepository.save(any(SysUser.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(passwordResetTokenRepository.save(any(PasswordResetToken.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(refreshTokenRepository.revokeAllByUserId(anyLong(), any())).thenReturn(1);

        Optional<ResetPasswordResponse> respOpt = adminUserService.resetPassword(userId);
        assertThat(respOpt).isPresent();
        ResetPasswordResponse resp = respOpt.get();

        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
        verify(passwordEncoder).encode(captor.capture());
        String rawPassword = captor.getValue();

        assertThat(rawPassword.length()).isGreaterThanOrEqualTo(12);
        assertThat(rawPassword).matches(".*[A-Z].*");
        assertThat(rawPassword).matches(".*[a-z].*");
        assertThat(rawPassword).matches(".*\\d.*");
        assertThat(rawPassword).matches(".*[!@#$%^&*()\\-_=+\\[\\]{}].*");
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
