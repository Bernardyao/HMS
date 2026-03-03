package com.his.dto.admin;

import jakarta.validation.constraints.Pattern;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 更新用户请求
 */
@Data
@Schema(description = "更新用户请求")
public class UpdateUserRequest {

    @Schema(description = "真实姓名")
    private String realName;

    @Pattern(regexp = "^(ADMIN|DOCTOR|NURSE|PHARMACIST|CASHIER)$", message = "角色必须是 ADMIN、DOCTOR、NURSE、PHARMACIST 或 CASHIER")
    @Schema(description = "角色", allowableValues = {"ADMIN", "DOCTOR", "NURSE", "PHARMACIST", "CASHIER"})
    private String role;

    @Schema(description = "科室ID")
    private Long departmentId;

    @Schema(description = "状态(0=禁用,1=启用)")
    private Short status;
}
