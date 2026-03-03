package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 时间序列数据
 */
@Data
@Schema(description = "时间序列数据")
public class TimeSeriesData {

    @Schema(description = "日期")
    private String date;

    @Schema(description = "数值")
    private Integer value;
}
