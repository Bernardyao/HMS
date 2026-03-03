package com.his.service;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.his.dto.admin.CreateUserRequest;
import com.his.dto.admin.DashboardStatsVO;
import com.his.dto.admin.ResetPasswordResponse;
import com.his.dto.admin.UpdateUserRequest;
import com.his.dto.admin.UserQueryParams;
import com.his.entity.SysUser;

public interface AdminUserService {
    long countUsers();

    DashboardStatsVO getDashboardStats();

    Page<SysUser> getUsers(UserQueryParams params, Pageable pageable);

    List<SysUser> getAllUsers(Sort sort);

    Optional<SysUser> getUserById(Long id);

    boolean existsByUsername(String username);

    SysUser createUser(CreateUserRequest request);

    Optional<SysUser> updateUser(Long id, UpdateUserRequest request);

    boolean existsById(Long id);

    void deleteById(Long id);

    Optional<ResetPasswordResponse> resetPassword(Long id);

    Optional<SysUser> toggleUserStatus(Long id, Short status);
}
