package com.his.dto.report;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 财务对账报表
 */
@Data
@Schema(description = "财务对账报表")
public class FinanceReconciliationVO {

    @Schema(description = "日期")
    private String date;

    @Schema(description = "收费总笔数")
    private Integer totalCharges;

    @Schema(description = "收费总金额")
    private Double totalChargeAmount;

    @Schema(description = "发药总笔数")
    private Integer totalDispensed;

    @Schema(description = "发药总金额")
    private Double totalDispenseAmount;

    @Schema(description = "差异金额")
    private Double difference;

    @Schema(description = "对账率(%)")
    private Double reconciliationRate;

    @Schema(description = "对账明细")
    private List<ReconciliationItem> details;
}
