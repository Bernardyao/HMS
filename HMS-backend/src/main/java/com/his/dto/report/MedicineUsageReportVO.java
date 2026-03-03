package com.his.dto.report;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 药品使用统计报表
 */
@Data
@Schema(description = "药品使用统计报表")
public class MedicineUsageReportVO {

    @Schema(description = "药品使用排行")
    private List<MedicineUsageStats> topMedicines;

    @Schema(description = "总使用数量")
    private Integer totalQuantity;

    @Schema(description = "总金额")
    private Double totalAmount;
}
