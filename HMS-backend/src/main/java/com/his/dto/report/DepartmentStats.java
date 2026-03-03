package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 科室统计数据
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "科室统计数据")
public class DepartmentStats {

    @Schema(description = "科室名称")
    private String departmentName;

    @Schema(description = "数量")
    private Integer count;

    @Schema(description = "占比(%)")
    private Double percentage;
}
