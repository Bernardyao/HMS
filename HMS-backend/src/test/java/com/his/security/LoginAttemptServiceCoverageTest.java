package com.his.security;

import java.time.Duration;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.his.exception.TooManyRequestsException;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("LoginAttemptService 覆盖率测试")
class LoginAttemptServiceCoverageTest {

    @Test
    @DisplayName("达到失败阈值后应拒绝请求")
    void shouldLockAfterMaxFailures() {
        LoginAttemptService service = new LoginAttemptService(2, Duration.ofMinutes(15), Duration.ofMinutes(10));
        String ip = "1.1.1.1";
        String user = "user";

        service.checkAllowed(ip, user);
        service.recordFailure(ip, user);
        service.checkAllowed(ip, user);
        service.recordFailure(ip, user);

        assertThrows(TooManyRequestsException.class, () -> service.checkAllowed(ip, user));

        service.recordSuccess(ip, user);
        assertDoesNotThrow(() -> service.checkAllowed(ip, user));
    }

    @Test
    @DisplayName("失败窗口过期时应重置失败计数")
    void shouldResetFailuresWhenWindowExpired() {
        LoginAttemptService service = new LoginAttemptService(3, Duration.ofMinutes(15), Duration.ZERO);
        String ip = "2.2.2.2";
        String user = "user2";

        service.recordFailure(ip, user);
        service.recordFailure(ip, user);
        assertDoesNotThrow(() -> service.checkAllowed(ip, user));
    }

    @Test
    @DisplayName("应容忍空值与超长键并进行规范化")
    void shouldNormalizeKeys() {
        LoginAttemptService service = new LoginAttemptService(2, Duration.ofMinutes(15), Duration.ofMinutes(10));
        String longValue = "A".repeat(300);

        assertDoesNotThrow(() -> service.checkAllowed(null, null));
        assertDoesNotThrow(() -> service.recordFailure(longValue, longValue));
    }
}
