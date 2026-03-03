package com.his.common;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.his.dto.CurrentUser;
import com.his.enums.UserRole;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("UserContextHolder 测试")
class UserContextHolderTest {

    @AfterEach
    void tearDown() {
        UserContextHolder.clear();
    }

    @Test
    @DisplayName("未设置用户时应返回null或false")
    void shouldReturnNullWhenNoUserSet() {
        assertNull(UserContextHolder.getCurrentUser());
        assertNull(UserContextHolder.getCurrentUserId());
        assertNull(UserContextHolder.getCurrentUserDeptId());
        assertFalse(UserContextHolder.isCurrentUserAdmin());
    }

    @Test
    @DisplayName("设置管理员用户后应返回对应信息")
    void shouldReturnUserInfoWhenUserSet_Admin() {
        CurrentUser admin = CurrentUser.builder()
                .id(1L)
                .deptId(10L)
                .username("admin")
                .name("管理员")
                .role(UserRole.ADMIN)
                .build();

        UserContextHolder.setCurrentUser(admin);

        assertSame(admin, UserContextHolder.getCurrentUser());
        assertEquals(1L, UserContextHolder.getCurrentUserId());
        assertEquals(10L, UserContextHolder.getCurrentUserDeptId());
        assertTrue(UserContextHolder.isCurrentUserAdmin());
    }

    @Test
    @DisplayName("设置非管理员用户后应正确返回false")
    void shouldReturnFalseForNonAdmin() {
        CurrentUser doctor = CurrentUser.builder()
                .id(2L)
                .deptId(20L)
                .username("doctor")
                .name("医生")
                .role(UserRole.DOCTOR)
                .build();

        UserContextHolder.setCurrentUser(doctor);

        assertEquals(2L, UserContextHolder.getCurrentUserId());
        assertEquals(20L, UserContextHolder.getCurrentUserDeptId());
        assertFalse(UserContextHolder.isCurrentUserAdmin());
    }
}
