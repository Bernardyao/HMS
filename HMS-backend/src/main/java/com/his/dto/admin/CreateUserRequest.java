package com.his.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 创建用户请求
 */
@Data
@Schema(description = "创建用户请求")
public class CreateUserRequest {

    @NotBlank(message = "用户名不能为空")
    @Size(min = 3, max = 50, message = "用户名长度必须在3-50之间")
    @Schema(description = "用户名", required = true)
    private String username;

    @NotBlank(message = "密码不能为空")
    @Size(min = 12, max = 50, message = "密码长度必须在12-50之间")
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[!@#$%^&*()\\-_=+\\[\\]{}]).{12,50}$",
            message = "密码需包含大小写字母、数字和特殊字符")
    @Schema(description = "密码", required = true)
    private String password;

    @NotBlank(message = "真实姓名不能为空")
    @Schema(description = "真实姓名", required = true)
    private String realName;

    @NotBlank(message = "角色不能为空")
    @Pattern(regexp = "^(ADMIN|DOCTOR|NURSE|PHARMACIST|CASHIER)$", message = "角色必须是 ADMIN、DOCTOR、NURSE、PHARMACIST 或 CASHIER")
    @Schema(description = "角色", required = true, allowableValues = {"ADMIN", "DOCTOR", "NURSE", "PHARMACIST", "CASHIER"})
    private String role;

    @Schema(description = "科室ID")
    private Long departmentId;
}
