package com.his.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.his.dto.admin.CreateUserRequest;
import com.his.dto.admin.DashboardStatsVO;
import com.his.dto.admin.ResetPasswordResponse;
import com.his.dto.admin.UpdateUserRequest;
import com.his.dto.admin.UserQueryParams;
import com.his.entity.PasswordResetToken;
import com.his.entity.SysUser;
import com.his.enums.PrescriptionStatusEnum;
import com.his.enums.RegStatusEnum;
import com.his.repository.AuditLogRepository;
import com.his.repository.ChargeRepository;
import com.his.repository.PasswordResetTokenRepository;
import com.his.repository.PrescriptionRepository;
import com.his.repository.RefreshTokenRepository;
import com.his.repository.RegistrationRepository;
import com.his.repository.SysUserRepository;
import com.his.service.AdminUserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminUserServiceImpl implements AdminUserService {
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final SysUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RegistrationRepository registrationRepository;
    private final ChargeRepository chargeRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    @Value("${security.password-reset-token.ttl-minutes:30}")
    private long passwordResetTokenTtlMinutes;

    @Value("${app.dashboard.online-window-minutes:15}")
    private long onlineWindowMinutes;

    @Override
    public long countUsers() {
        return userRepository.count();
    }

    @Override
    public DashboardStatsVO getDashboardStats() {
        LocalDate today = LocalDate.now();
        LocalDateTime startOfToday = today.atStartOfDay();
        LocalDateTime endOfToday = startOfToday.plusDays(1);

        short normal = 0;

        int todayRegistrations = (int) registrationRepository.countByVisitDateAndIsDeleted(today, normal);
        int todayVisits = (int) registrationRepository.countByVisitDateAndStatusAndIsDeleted(today, RegStatusEnum.COMPLETED.getCode(), normal)
                + (int) registrationRepository.countByVisitDateAndStatusAndIsDeleted(today, RegStatusEnum.IN_CONSULTATION.getCode(), normal);

        BigDecimal todayChargeAmount = chargeRepository.sumActualAmountByTimeRange(startOfToday, endOfToday);
        double todayCharges = todayChargeAmount.doubleValue();

        int todayPrescriptions = (int) prescriptionRepository.countByDispenseTimeBetweenAndStatusAndIsDeleted(
                startOfToday,
                endOfToday,
                PrescriptionStatusEnum.DISPENSED.getCode(),
                normal
        );

        int onlineUsers = (int) auditLogRepository.countDistinctOperatorIdByCreateTimeAfter(LocalDateTime.now().minusMinutes(onlineWindowMinutes));
        int totalUsers = (int) countUsers();

        DashboardStatsVO stats = new DashboardStatsVO();
        stats.setTodayRegistrations(todayRegistrations);
        stats.setTodayVisits(todayVisits);
        stats.setTodayCharges(todayCharges);
        stats.setTodayPrescriptions(todayPrescriptions);
        stats.setOnlineUsers(onlineUsers);
        stats.setTotalUsers(totalUsers);

        stats.setWeekRegistrations(buildWeekRegistrationTrend(today, normal));
        stats.setWeekCharges(buildWeekChargeTrend(today, normal));

        return stats;
    }

    private List<DashboardStatsVO.TrendData> buildWeekRegistrationTrend(LocalDate today, short normal) {
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE;
        List<DashboardStatsVO.TrendData> list = new ArrayList<>(7);
        for (int i = 6; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            int value = (int) registrationRepository.countByVisitDateAndIsDeleted(date, normal);
            DashboardStatsVO.TrendData td = new DashboardStatsVO.TrendData();
            td.setDate(date.format(formatter));
            td.setValue(value);
            list.add(td);
        }
        return list;
    }

    private List<DashboardStatsVO.TrendData> buildWeekChargeTrend(LocalDate today, short normal) {
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE;
        List<DashboardStatsVO.TrendData> list = new ArrayList<>(7);
        for (int i = 6; i >= 0; i--) {
            LocalDate date = today.minusDays(i);
            LocalDateTime start = date.atStartOfDay();
            LocalDateTime end = start.plusDays(1);
            int value = chargeRepository.sumActualAmountByTimeRange(start, end).setScale(0, RoundingMode.HALF_UP).intValue();
            DashboardStatsVO.TrendData td = new DashboardStatsVO.TrendData();
            td.setDate(date.format(formatter));
            td.setValue(value);
            list.add(td);
        }
        return list;
    }

    @Override
    public Page<SysUser> getUsers(UserQueryParams params, Pageable pageable) {
        if (params.getRole() != null && !params.getRole().isEmpty()) {
            return userRepository.findByRole(params.getRole(), pageable);
        }
        if (params.getStatus() != null) {
            return userRepository.findByStatus(params.getStatus(), pageable);
        }
        if (params.getUsername() != null && !params.getUsername().isEmpty()) {
            return userRepository.findByUsernameContaining(params.getUsername(), pageable);
        }
        return userRepository.findAll(pageable);
    }

    @Override
    public List<SysUser> getAllUsers(Sort sort) {
        return userRepository.findAll(sort);
    }

    @Override
    public Optional<SysUser> getUserById(Long id) {
        return userRepository.findById(id);
    }

    @Override
    public boolean existsByUsername(String username) {
        return userRepository.existsByUsername(username);
    }

    @Override
    public SysUser createUser(CreateUserRequest request) {
        SysUser user = new SysUser();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRealName(request.getRealName());
        user.setRole(request.getRole());
        user.setDepartmentId(request.getDepartmentId());
        user.setStatus((short) 1);
        return userRepository.save(user);
    }

    @Override
    public Optional<SysUser> updateUser(Long id, UpdateUserRequest request) {
        return userRepository.findById(id).map(user -> {
            if (request.getRealName() != null) {
                user.setRealName(request.getRealName());
            }
            if (request.getRole() != null) {
                user.setRole(request.getRole());
            }
            if (request.getDepartmentId() != null) {
                user.setDepartmentId(request.getDepartmentId());
            }
            if (request.getStatus() != null) {
                user.setStatus(request.getStatus());
            }
            return userRepository.save(user);
        });
    }

    @Override
    public boolean existsById(Long id) {
        return userRepository.existsById(id);
    }

    @Override
    public void deleteById(Long id) {
        userRepository.deleteById(id);
    }

    @Override
    @Transactional
    public Optional<ResetPasswordResponse> resetPassword(Long id) {
        return userRepository.findById(id).map(user -> {
            passwordResetTokenRepository.deleteActiveTokensByUser(id);

            String resetToken = generateResetToken();
            String tokenHash = sha256Hex(resetToken);
            LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(passwordResetTokenTtlMinutes);

            PasswordResetToken token = new PasswordResetToken();
            token.setUserMainId(id);
            token.setTokenHash(tokenHash);
            token.setExpiresAt(expiresAt);
            passwordResetTokenRepository.save(token);

            String newPassword = generateStrongRandomPassword();
            user.setPassword(passwordEncoder.encode(newPassword));
            user.setMustChangePassword((short) 1);
            user.setTokenVersion((user.getTokenVersion() != null ? user.getTokenVersion() : 0) + 1);
            userRepository.save(user);
            refreshTokenRepository.revokeAllByUserId(id, LocalDateTime.now());

            ResetPasswordResponse response = new ResetPasswordResponse();
            response.setUserId(id);
            response.setResetToken(resetToken);
            response.setExpiresAt(expiresAt);
            return response;
        });
    }

    @Override
    public Optional<SysUser> toggleUserStatus(Long id, Short status) {
        return userRepository.findById(id).map(user -> {
            user.setStatus(status);
            user.setTokenVersion((user.getTokenVersion() != null ? user.getTokenVersion() : 0) + 1);
            refreshTokenRepository.revokeAllByUserId(id, LocalDateTime.now());
            return userRepository.save(user);
        });
    }

    private String generateStrongRandomPassword() {
        String upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        String lower = "abcdefghijklmnopqrstuvwxyz";
        String digits = "0123456789";
        String specials = "!@#$%^&*()-_=+[]{}";

        String all = upper + lower + digits + specials;

        StringBuilder sb = new StringBuilder();
        sb.append(upper.charAt(SECURE_RANDOM.nextInt(upper.length())));
        sb.append(lower.charAt(SECURE_RANDOM.nextInt(lower.length())));
        sb.append(digits.charAt(SECURE_RANDOM.nextInt(digits.length())));
        sb.append(specials.charAt(SECURE_RANDOM.nextInt(specials.length())));
        for (int i = 0; i < 8; i++) {
            sb.append(all.charAt(SECURE_RANDOM.nextInt(all.length())));
        }
        return sb.toString();
    }

    private String generateResetToken() {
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
