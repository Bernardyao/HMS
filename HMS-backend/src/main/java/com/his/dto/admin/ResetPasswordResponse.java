package com.his.dto.admin;

import java.time.LocalDateTime;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 重置密码响应
 */
@Data
@Schema(description = "重置密码响应")
public class ResetPasswordResponse {

    @Schema(description = "用户ID")
    private Long userId;

    @Schema(description = "一次性重置令牌（管理员需线下安全交付给用户）")
    private String resetToken;

    @Schema(description = "令牌过期时间")
    private LocalDateTime expiresAt;
}
