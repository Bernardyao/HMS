package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 对账明细项
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "对账明细项")
public class ReconciliationItem {

    @Schema(description = "挂号单号")
    private String registrationNo;

    @Schema(description = "患者姓名")
    private String patientName;

    @Schema(description = "收费金额")
    private Double chargeAmount;

    @Schema(description = "发药金额")
    private Double dispenseAmount;

    @Schema(description = "是否对平")
    private Boolean reconciled;
}
