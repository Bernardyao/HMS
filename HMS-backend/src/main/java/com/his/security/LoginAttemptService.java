package com.his.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.his.exception.TooManyRequestsException;

@Component
public class LoginAttemptService {

    private final ConcurrentHashMap<String, AttemptState> ipAttempts = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, AttemptState> userAttempts = new ConcurrentHashMap<>();
    private final Clock clock;

    private final int maxFailures;
    private final Duration lockDuration;
    private final Duration failureWindow;

    public LoginAttemptService(
            @Value("${app.security.login.max-failures:5}") int maxFailures,
            @Value("${app.security.login.lock-duration:PT15M}") Duration lockDuration,
            @Value("${app.security.login.failure-window:PT10M}") Duration failureWindow
    ) {
        this.clock = Clock.systemUTC();
        this.maxFailures = maxFailures;
        this.lockDuration = lockDuration;
        this.failureWindow = failureWindow;
    }

    public void checkAllowed(String clientIp, String username) {
        String ipKey = normalizeKey("ip", clientIp);
        String userKey = normalizeKey("user", username);

        Instant now = Instant.now(clock);
        AttemptState ipState = ipAttempts.get(ipKey);
        AttemptState userState = userAttempts.get(userKey);

        if (isLocked(ipState, now) || isLocked(userState, now)) {
            throw new TooManyRequestsException("请求过于频繁，请稍后再试");
        }
    }

    public void recordFailure(String clientIp, String username) {
        Instant now = Instant.now(clock);
        ipAttempts.compute(normalizeKey("ip", clientIp), (k, state) -> nextFailureState(state, now));
        userAttempts.compute(normalizeKey("user", username), (k, state) -> nextFailureState(state, now));
    }

    public void recordSuccess(String clientIp, String username) {
        ipAttempts.remove(normalizeKey("ip", clientIp));
        userAttempts.remove(normalizeKey("user", username));
    }

    private AttemptState nextFailureState(AttemptState state, Instant now) {
        AttemptState current = state != null ? state : new AttemptState(0, now, null);

        if (current.firstFailureAt == null || Duration.between(current.firstFailureAt, now).compareTo(failureWindow) > 0) {
            current = new AttemptState(0, now, current.lockedUntil);
        }

        int failures = current.failures + 1;
        Instant lockedUntil = current.lockedUntil;
        if (failures >= maxFailures) {
            lockedUntil = now.plus(lockDuration);
        }
        return new AttemptState(failures, current.firstFailureAt, lockedUntil);
    }

    private boolean isLocked(AttemptState state, Instant now) {
        if (state == null || state.lockedUntil == null) {
            return false;
        }
        if (now.isAfter(state.lockedUntil)) {
            return false;
        }
        return true;
    }

    private static String normalizeKey(String prefix, String value) {
        String v = value == null ? "" : value.trim().toLowerCase();
        if (v.length() > 200) {
            v = v.substring(0, 200);
        }
        return prefix + ":" + v;
    }

    private static final class AttemptState {
        private final int failures;
        private final Instant firstFailureAt;
        private final Instant lockedUntil;

        private AttemptState(int failures, Instant firstFailureAt, Instant lockedUntil) {
            this.failures = failures;
            this.firstFailureAt = firstFailureAt;
            this.lockedUntil = lockedUntil;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) {
                return true;
            }
            if (o == null || getClass() != o.getClass()) {
                return false;
            }
            AttemptState that = (AttemptState) o;
            return failures == that.failures
                    && Objects.equals(firstFailureAt, that.firstFailureAt)
                    && Objects.equals(lockedUntil, that.lockedUntil);
        }

        @Override
        public int hashCode() {
            return Objects.hash(failures, firstFailureAt, lockedUntil);
        }
    }
}
