package com.his.dto.report;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

import lombok.Data;

/**
 * 收费统计报表
 */
@Data
@Schema(description = "收费统计报表")
public class ChargeReportVO {

    @Schema(description = "时间序列数据")
    private List<TimeSeriesData> data;

    @Schema(description = "收费总金额")
    private Integer totalAmount;

    @Schema(description = "平均每日收费金额")
    private Integer averageAmount;

    @Schema(description = "支付方式分布")
    private List<PaymentMethodStats> paymentMethodDistribution;
}
