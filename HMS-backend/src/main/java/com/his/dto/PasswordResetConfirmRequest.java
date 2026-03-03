package com.his.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

@Data
@Schema(description = "密码重置确认请求")
public class PasswordResetConfirmRequest {

    @NotBlank(message = "重置令牌不能为空")
    @Schema(description = "一次性重置令牌", required = true)
    private String resetToken;

    @NotBlank(message = "新密码不能为空")
    @Size(min = 12, max = 50, message = "密码长度必须在12-50之间")
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[!@#$%^&*()\\-_=+\\[\\]{}]).{12,50}$",
            message = "密码需包含大小写字母、数字和特殊字符")
    @Schema(description = "新密码", required = true)
    private String newPassword;
}
