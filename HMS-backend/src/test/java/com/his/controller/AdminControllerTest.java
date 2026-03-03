package com.his.controller;

import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;

import com.his.dto.admin.CreateUserRequest;
import com.his.dto.admin.ResetPasswordResponse;
import com.his.entity.SysUser;
import com.his.service.AdminUserService;
import com.his.test.base.BaseControllerTest;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DisplayName("管理员控制器测试")
class AdminControllerTest extends BaseControllerTest {

    @MockBean
    private AdminUserService adminUserService;

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员重置密码：成功返回一次性令牌")
    void resetPassword_ShouldReturnResetToken() throws Exception {
        Long userId = 123L;
        ResetPasswordResponse resp = new ResetPasswordResponse();
        resp.setUserId(userId);
        resp.setResetToken("token");
        resp.setExpiresAt(java.time.LocalDateTime.now().plusMinutes(30));
        when(adminUserService.resetPassword(anyLong())).thenReturn(Optional.of(resp));

        mockMvc.perform(post("/api/admin/users/{id}/reset-password", userId))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.message").value("密码重置成功，请使用一次性令牌设置新密码"))
                .andExpect(jsonPath("$.data.userId").value(userId))
                .andExpect(jsonPath("$.data.resetToken").isString())
                .andExpect(jsonPath("$.data.resetToken").isNotEmpty())
                .andExpect(jsonPath("$.data.expiresAt").exists());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员重置密码：用户不存在返回失败")
    void resetPassword_ShouldReturnNotFound_WhenUserMissing() throws Exception {
        when(adminUserService.resetPassword(anyLong())).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/admin/users/{id}/reset-password", 999L))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(404))
                .andExpect(jsonPath("$.message").value("用户不存在"))
                .andExpect(jsonPath("$.data").doesNotExist());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("创建用户：弱密码应被拒绝")
    void createUser_ShouldRejectWeakPassword() throws Exception {
        CreateUserRequest request = new CreateUserRequest();
        request.setUsername("newuser");
        request.setPassword("Password1234");
        request.setRealName("新用户");
        request.setRole("DOCTOR");
        request.setDepartmentId(1L);

        SysUser saved = new SysUser();
        saved.setId(100L);
        saved.setUsername("newuser");
        saved.setRealName("新用户");
        saved.setRole("DOCTOR");
        saved.setStatus((short) 1);

        when(adminUserService.existsByUsername(anyString())).thenReturn(false);
        when(adminUserService.createUser(any(CreateUserRequest.class))).thenReturn(saved);

        mockMvc.perform(post("/api/admin/users")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(request)))
                .andDo(print())
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "doctor", roles = {"DOCTOR"})
    @DisplayName("非管理员重置密码：应该被拒绝")
    void resetPassword_ShouldBeForbidden_ForNonAdmin() throws Exception {
        mockMvc.perform(post("/api/admin/users/{id}/reset-password", 1L))
                .andDo(print())
                .andExpect(status().isForbidden());
    }
}
