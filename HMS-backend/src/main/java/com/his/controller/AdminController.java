package com.his.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.his.common.Result;
import com.his.dto.admin.CreateUserRequest;
import com.his.dto.admin.DashboardStatsVO;
import com.his.dto.admin.ResetPasswordResponse;
import com.his.dto.admin.SysUserVO;
import com.his.dto.admin.UpdateUserRequest;
import com.his.dto.admin.UserQueryParams;
import com.his.entity.SysUser;
import com.his.log.annotation.AuditLog;
import com.his.log.annotation.AuditType;
import com.his.service.AdminUserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 管理员控制器
 * 管理员控制器
 *
 * <p>提供超级管理员专属功能，包括用户管理、系统监控、数据统计等</p>
 *
 * <h3>主要功能</h3>
 * <ul>
 *   <li><b>用户管理</b>：创建、编辑、删除系统用户</li>
 *   <li><b>系统监控</b>：查看系统运行状态、在线用户</li>
 *   <li><b>数据统计</b>：各工作站业务数据统计</li>
 * </ul>
 *
 * <h3>权限控制</h3>
 * <ul>
 *   <li>所有接口需要 ADMIN 角色权限</li>
 *   <li>使用 @PreAuthorize("hasRole('ADMIN')") 进行方法级控制</li>
 * </ul>
 *
 * @author HIS 开发团队
 * @version 1.0
 * @since 1.0
 * @see AuditLogController
 */
@Slf4j
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "管理员功能", description = "超级管理员专属功能接口")
public class AdminController {

    private final AdminUserService adminUserService;

    /**
     * 获取仪表盘统计数据
     *
     * @return 仪表盘统计数据
     */
    @GetMapping("/dashboard")
    @Operation(summary = "获取仪表盘统计", description = "获取系统各模块的统计数据用于仪表盘展示")
    @AuditLog(module = "系统管理", action = "查看仪表盘", description = "管理员查看系统仪表盘", auditType = AuditType.DATA_ACCESS)
    public Result<DashboardStatsVO> getDashboardStats() {
        log.info("管理员获取仪表盘统计数据");

        try {
            DashboardStatsVO stats = adminUserService.getDashboardStats();
            return Result.success("获取成功", stats);
        } catch (Exception e) {
            log.error("获取仪表盘统计数据失败", e);
            return Result.error(500, "获取统计数据失败: " + e.getMessage());
        }
    }

    /**
     * 获取用户列表
     *
     * @param params 查询参数
     * @return 用户列表
     */
    @GetMapping("/users")
    @Operation(summary = "获取用户列表", description = "分页查询系统用户列表")
    @AuditLog(module = "用户管理", action = "查询用户列表", description = "管理员查询用户列表", auditType = AuditType.DATA_ACCESS)
    public Result<Page<SysUserVO>> getUsers(UserQueryParams params) {
        log.info("管理员查询用户列表, 参数: {}", params);

        try {
            Pageable pageable = PageRequest.of(
                params.getPage() != null ? params.getPage() : 0,
                params.getSize() != null ? params.getSize() : 20,
                Sort.by(Sort.Direction.DESC, "createdAt")
            );

            Page<SysUser> userPage;

            userPage = adminUserService.getUsers(params, pageable);

            Page<SysUserVO> voPage = userPage.map(this::convertToVO);
            return Result.success("查询成功", voPage);
        } catch (Exception e) {
            log.error("查询用户列表失败", e);
            return Result.error(500, "查询失败: " + e.getMessage());
        }
    }

    /**
     * 获取所有用户（不分页）
     *
     * @return 用户列表
     */
    @GetMapping("/users/all")
    @Operation(summary = "获取所有用户", description = "获取所有系统用户（不分页）")
    public Result<List<SysUserVO>> getAllUsers() {
        log.info("管理员获取所有用户");

        try {
            List<SysUser> users = adminUserService.getAllUsers(Sort.by(Sort.Direction.DESC, "createdAt"));
            List<SysUserVO> voList = new java.util.ArrayList<>(users.size());
            for (SysUser user : users) {
                voList.add(convertToVO(user));
            }
            return Result.success("查询成功", voList);
        } catch (Exception e) {
            log.error("查询用户列表失败", e);
            return Result.error(500, "查询失败: " + e.getMessage());
        }
    }

    /**
     * 根据ID获取用户详情
     *
     * @param id 用户ID
     * @return 用户详情
     */
    @GetMapping("/users/{id}")
    @Operation(summary = "获取用户详情", description = "根据用户ID获取详细信息")
    public Result<SysUserVO> getUserById(@PathVariable Long id) {
        log.info("管理员查询用户详情, ID: {}", id);

        return adminUserService.getUserById(id)
            .map(user -> Result.success("查询成功", convertToVO(user)))
            .orElse(Result.error(404, "用户不存在"));
    }

    /**
     * 创建用户
     *
     * @param request 创建用户请求
     * @return 创建结果
     */
    @PostMapping("/users")
    @Operation(summary = "创建用户", description = "创建新的系统用户")
    @AuditLog(module = "用户管理", action = "创建用户", description = "管理员创建新用户", auditType = AuditType.SENSITIVE_OPERATION)
    public Result<SysUserVO> createUser(@Valid @RequestBody CreateUserRequest request) {
        log.info("管理员创建用户, 用户名: {}", request.getUsername());

        try {
            // 检查用户名是否已存在
            if (adminUserService.existsByUsername(request.getUsername())) {
                return Result.error(400, "用户名已存在");
            }

            SysUser saved = adminUserService.createUser(request);
            return Result.success("创建成功", convertToVO(saved));
        } catch (Exception e) {
            log.error("创建用户失败", e);
            return Result.error(500, "创建失败: " + e.getMessage());
        }
    }

    /**
     * 更新用户
     *
     * @param id 用户ID
     * @param request 更新请求
     * @return 更新结果
     */
    @PutMapping("/users/{id}")
    @Operation(summary = "更新用户", description = "更新用户信息")
    @AuditLog(module = "用户管理", action = "更新用户", description = "管理员更新用户信息", auditType = AuditType.SENSITIVE_OPERATION)
    public Result<SysUserVO> updateUser(@PathVariable Long id, @RequestBody UpdateUserRequest request) {
        log.info("管理员更新用户, ID: {}", id);

        return adminUserService.updateUser(id, request)
            .map(updated -> Result.success("更新成功", convertToVO(updated)))
            .orElse(Result.error(404, "用户不存在"));
    }

    /**
     * 删除用户
     *
     * @param id 用户ID
     * @return 删除结果
     */
    @DeleteMapping("/users/{id}")
    @Operation(summary = "删除用户", description = "删除系统用户")
    @AuditLog(module = "用户管理", action = "删除用户", description = "管理员删除用户", auditType = AuditType.SENSITIVE_OPERATION)
    public Result<Void> deleteUser(@PathVariable Long id) {
        log.info("管理员删除用户, ID: {}", id);

        if (!adminUserService.existsById(id)) {
            return Result.error(404, "用户不存在");
        }

        adminUserService.deleteById(id);
        return Result.success("删除成功", null);
    }

    /**
     * 重置用户密码
     *
     * @param id 用户ID
     * @return 重置结果
     */
    @PostMapping("/users/{id}/reset-password")
    @Operation(summary = "重置密码", description = "重置用户密码，不返回明文密码；用户登录后需修改密码")
    @AuditLog(module = "用户管理", action = "重置密码", description = "管理员重置用户密码", auditType = AuditType.SENSITIVE_OPERATION)
    public Result<ResetPasswordResponse> resetPassword(@PathVariable Long id) {
        log.info("管理员重置用户密码, ID: {}", id);

        return adminUserService.resetPassword(id)
            .map(response -> Result.success("密码重置成功，请使用一次性令牌设置新密码", response))
            .orElse(Result.error(404, "用户不存在"));
    }

    /**
     * 切换用户状态
     *
     * @param id 用户ID
     * @param status 状态（0=禁用，1=启用）
     * @return 操作结果
     */
    @PutMapping("/users/{id}/status")
    @Operation(summary = "切换用户状态", description = "启用或禁用用户账号")
    @AuditLog(module = "用户管理", action = "切换用户状态", description = "管理员切换用户状态", auditType = AuditType.SENSITIVE_OPERATION)
    public Result<SysUserVO> toggleUserStatus(
            @PathVariable Long id,
            @RequestParam Short status) {
        log.info("管理员切换用户状态, ID: {}, status: {}", id, status);

        return adminUserService.toggleUserStatus(id, status)
            .map(updated -> Result.success(status == 1 ? "用户已启用" : "用户已禁用", convertToVO(updated)))
            .orElse(Result.error(404, "用户不存在"));
    }

    /**
     * 实体转换为VO
     */
    private SysUserVO convertToVO(SysUser user) {
        SysUserVO vo = new SysUserVO();
        vo.setId(user.getId());
        vo.setUsername(user.getUsername());
        vo.setRealName(user.getRealName());
        vo.setRole(user.getRole());
        vo.setDepartmentId(user.getDepartmentId());
        vo.setStatus(user.getStatus());
        vo.setCreatedAt(user.getCreatedAt());
        vo.setUpdatedAt(user.getUpdatedAt());
        vo.setLastLoginTime(user.getLastLoginTime());
        return vo;
    }

}
