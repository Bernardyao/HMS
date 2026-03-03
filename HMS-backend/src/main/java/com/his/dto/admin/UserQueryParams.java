package com.his.dto.admin;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 用户查询参数
 */
@Data
@Schema(description = "用户查询参数")
public class UserQueryParams {

    @Schema(description = "用户名(模糊查询)")
    private String username;

    @Schema(description = "角色")
    private String role;

    @Schema(description = "状态(0=禁用,1=启用)")
    private Short status;

    @Schema(description = "页码(从0开始)")
    private Integer page = 0;

    @Schema(description = "每页大小")
    private Integer size = 20;
}
