package com.his.dto.report;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 运营总览报表
 */
@Data
@Schema(description = "运营总览报表")
public class OperationOverviewVO {

    // 关键指标
    @Schema(description = "总挂号数")
    private Integer totalRegistrations;

    @Schema(description = "总就诊数")
    private Integer totalVisits;

    @Schema(description = "总收费金额")
    private Double totalCharges;

    @Schema(description = "总处方数")
    private Integer totalPrescriptions;

    @Schema(description = "新增患者数")
    private Integer newPatients;

    // 增长指标
    @Schema(description = "挂号增长率(%)")
    private Double registrationGrowth;

    @Schema(description = "收费增长率(%)")
    private Double chargeGrowth;

    @Schema(description = "就诊增长率(%)")
    private Double visitGrowth;

    // 分布数据
    @Schema(description = "科室就诊分布")
    private List<DepartmentStats> departmentDistribution;

    @Schema(description = "时段分布")
    private List<TimeDistribution> timeDistribution;
}
