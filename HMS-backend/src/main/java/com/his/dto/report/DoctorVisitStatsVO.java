package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 医生就诊统计
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "医生就诊统计")
public class DoctorVisitStatsVO {

    @Schema(description = "医生ID")
    private Long doctorId;

    @Schema(description = "医生姓名")
    private String doctorName;

    @Schema(description = "职称")
    private String title;

    @Schema(description = "所属科室")
    private String departmentName;

    @Schema(description = "就诊人次")
    private Integer visitCount;
}
