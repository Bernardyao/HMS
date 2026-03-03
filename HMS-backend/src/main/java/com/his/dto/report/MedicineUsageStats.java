package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 药品使用统计项
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "药品使用统计项")
public class MedicineUsageStats {

    @Schema(description = "药品ID")
    private Long medicineId;

    @Schema(description = "药品名称")
    private String medicineName;

    @Schema(description = "药品分类")
    private String category;

    @Schema(description = "使用数量")
    private Integer quantity;

    @Schema(description = "使用金额")
    private Double amount;
}
