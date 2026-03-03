package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 科室就诊统计
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "科室就诊统计")
public class DepartmentVisitStatsVO {

    @Schema(description = "科室ID")
    private Long departmentId;

    @Schema(description = "科室名称")
    private String departmentName;

    @Schema(description = "就诊人次")
    private Integer visitCount;

    @Schema(description = "占比(%)")
    private Double percentage;
}
