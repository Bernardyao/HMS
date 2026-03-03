package com.his.config;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.his.entity.SysUser;
import com.his.repository.SysUserRepository;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("密码初始化器测试")
class PasswordInitializerTest {

    @Mock
    private SysUserRepository sysUserRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    @DisplayName("不应重置有效BCrypt密码")
    void shouldNotResetValidPassword() {
        SysUser user = new SysUser();
        user.setUsername("doctor001");
        user.setRole("DOCTOR");
        user.setPassword("$2b$10$AAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB");

        when(sysUserRepository.findAll()).thenReturn(List.of(user));
        when(passwordEncoder.matches(eq("probe"), anyString())).thenReturn(false);

        PasswordInitializer initializer = new PasswordInitializer(sysUserRepository, passwordEncoder);
        initializer.run();

        verify(sysUserRepository, never()).save(any(SysUser.class));
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    @DisplayName("应重置明显损坏的密码并保存")
    void shouldResetInvalidPassword() {
        SysUser user = new SysUser();
        user.setUsername("nurse001");
        user.setRole("NURSE");
        user.setPassword("bad");

        when(sysUserRepository.findAll()).thenReturn(List.of(user));
        when(passwordEncoder.encode(anyString())).thenReturn("$2b$10$AAAAAAAAAAAAAAAAAAAAAABBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB");

        PasswordInitializer initializer = new PasswordInitializer(sysUserRepository, passwordEncoder);
        initializer.run();

        verify(sysUserRepository, times(1)).save(any(SysUser.class));
        verify(passwordEncoder, times(1)).encode(anyString());
    }
}
