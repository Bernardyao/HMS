package com.his.dto.report;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 支付方式统计
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "支付方式统计")
public class PaymentMethodStats {

    @Schema(description = "支付方式")
    private String method;

    @Schema(description = "占比(%)")
    private Integer percentage;

    @Schema(description = "金额")
    private Integer amount;
}
