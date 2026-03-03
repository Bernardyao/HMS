package com.his.dto.admin;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 仪表盘统计数据VO
 */
@Data
@Schema(description = "仪表盘统计数据")
public class DashboardStatsVO {

    @Schema(description = "今日挂号数")
    private Integer todayRegistrations;

    @Schema(description = "今日就诊数")
    private Integer todayVisits;

    @Schema(description = "今日收费金额")
    private Double todayCharges;

    @Schema(description = "今日发药数")
    private Integer todayPrescriptions;

    @Schema(description = "在线用户数")
    private Integer onlineUsers;

    @Schema(description = "系统总用户数")
    private Integer totalUsers;

    @Schema(description = "本周挂号趋势")
    private List<TrendData> weekRegistrations;

    @Schema(description = "本周收费趋势")
    private List<TrendData> weekCharges;

    /**
     * 趋势数据
     */
    @Data
    @Schema(description = "趋势数据项")
    public static class TrendData {
        @Schema(description = "日期")
        private String date;

        @Schema(description = "数值")
        private Integer value;
    }
}
