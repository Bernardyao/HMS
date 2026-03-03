package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 时段分布统计
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "时段分布统计")
public class TimeDistribution {

    @Schema(description = "时段")
    private String timeSlot;

    @Schema(description = "数量")
    private Integer count;
}
