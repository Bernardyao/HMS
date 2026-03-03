package com.his.dto.report;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 挂号统计报表
 */
@Data
@Schema(description = "挂号统计报表")
public class RegistrationReportVO {

    @Schema(description = "时间序列数据")
    private List<TimeSeriesData> data;

    @Schema(description = "总挂号数")
    private Integer total;

    @Schema(description = "平均每日挂号数")
    private Integer average;
}
