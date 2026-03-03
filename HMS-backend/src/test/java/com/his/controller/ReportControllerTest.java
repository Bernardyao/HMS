package com.his.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.test.context.support.WithMockUser;

import com.his.test.base.BaseControllerTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DisplayName("报表统计控制器测试")
class ReportControllerTest extends BaseControllerTest {

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询挂号统计报表：成功")
    void getRegistrationReport_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/registration")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05")
                        .param("dimension", "DAILY"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").exists())
                .andExpect(jsonPath("$.data.total").exists())
                .andExpect(jsonPath("$.data.data").isArray());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询挂号统计报表：时间范围错误返回失败")
    void getRegistrationReport_ShouldReturnError_WhenStartDateAfterEndDate() throws Exception {
        mockMvc.perform(get("/api/reports/registration")
                        .param("startDate", "2026-02-10")
                        .param("endDate", "2026-02-01")
                        .param("dimension", "DAILY"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.message").value("时间范围错误"))
                .andExpect(jsonPath("$.data").doesNotExist());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询收费统计报表：成功")
    void getChargeReport_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/charge")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05")
                        .param("dimension", "DAILY"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").exists())
                .andExpect(jsonPath("$.data.totalAmount").exists())
                .andExpect(jsonPath("$.data.paymentMethodDistribution").isArray());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询收费统计报表：时间范围错误返回失败")
    void getChargeReport_ShouldReturnError_WhenStartDateAfterEndDate() throws Exception {
        mockMvc.perform(get("/api/reports/charge")
                        .param("startDate", "2026-02-10")
                        .param("endDate", "2026-02-01")
                        .param("dimension", "DAILY"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.message").value("时间范围错误"))
                .andExpect(jsonPath("$.data").doesNotExist());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询科室就诊统计：成功")
    void getDepartmentVisitStats_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/visit/by-department")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询医生就诊统计：成功")
    void getDoctorVisitStats_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/visit/by-doctor")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询药品使用统计：成功")
    void getMedicineUsage_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/medicine/usage")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05")
                        .param("topN", "10"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.topMedicines").isArray())
                .andExpect(jsonPath("$.data.totalAmount").exists());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询财务对账报表：成功")
    void getFinanceReconciliation_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/finance/reconciliation")
                        .param("date", "2026-02-05"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.reconciliationRate").exists())
                .andExpect(jsonPath("$.data.details").isArray());
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("管理员查询运营总览报表：成功")
    void getOperationOverview_ShouldReturnData() throws Exception {
        mockMvc.perform(get("/api/reports/operation/overview")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05"))
                .andDo(print())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.totalRegistrations").exists())
                .andExpect(jsonPath("$.data.departmentDistribution").isArray())
                .andExpect(jsonPath("$.data.timeDistribution").isArray());
    }

    @Test
    @WithMockUser(username = "doctor", roles = {"DOCTOR"})
    @DisplayName("非管理员查询报表：应该被拒绝")
    void getRegistrationReport_ShouldBeForbidden_ForNonAdmin() throws Exception {
        mockMvc.perform(get("/api/reports/registration")
                        .param("startDate", "2026-02-01")
                        .param("endDate", "2026-02-05")
                        .param("dimension", "DAILY"))
                .andDo(print())
                .andExpect(status().isForbidden());
    }
}
