package com.his.service.impl;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.springframework.data.domain.Pageable;

import com.his.dto.report.ReportTimeDimension;
import com.his.entity.Registration;
import com.his.repository.ChargeRepository;
import com.his.repository.PatientRepository;
import com.his.repository.PrescriptionDetailRepository;
import com.his.repository.PrescriptionRepository;
import com.his.repository.RegistrationRepository;
import com.his.test.base.BaseServiceTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyShort;
import static org.mockito.Mockito.when;

@DisplayName("ReportServiceImpl 测试")
class ReportServiceImplTest extends BaseServiceTest {

    @Mock
    private RegistrationRepository registrationRepository;

    @Mock
    private ChargeRepository chargeRepository;

    @Mock
    private PrescriptionRepository prescriptionRepository;

    @Mock
    private PrescriptionDetailRepository prescriptionDetailRepository;

    @Mock
    private PatientRepository patientRepository;

    @InjectMocks
    private ReportServiceImpl reportService;

    @Test
    @DisplayName("挂号报表：按日统计")
    void registrationReportDaily() {
        when(registrationRepository.countByVisitDateAndIsDeleted(any(LocalDate.class), anyShort()))
                .thenReturn(1L, 2L, 3L);

        var report = reportService.getRegistrationReport(
                LocalDate.of(2026, 2, 1),
                LocalDate.of(2026, 2, 3),
                ReportTimeDimension.DAILY);

        assertThat(report.getData()).hasSize(3);
        assertThat(report.getTotal()).isEqualTo(6);
        assertThat(report.getAverage()).isEqualTo(2);
    }

    @Test
    @DisplayName("收费报表：按周统计并包含支付方式分布")
    void chargeReportWeekly() {
        when(chargeRepository.sumActualAmountByTimeRange(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(new BigDecimal("10.4"), new BigDecimal("20.4"), new BigDecimal("30.4"),
                        new BigDecimal("40.4"), new BigDecimal("50.4"), new BigDecimal("60.4"),
                        new BigDecimal("70.4"), new BigDecimal("80.4"));

        when(chargeRepository.statsByPaymentMethod(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(List.of(
                        new Object[] {(short) 1, 2L, new BigDecimal("100")},
                        new Object[] {(short) 3, 3L, new BigDecimal("300")}
                ));

        var report = reportService.getChargeReport(
                LocalDate.of(2026, 2, 1),
                LocalDate.of(2026, 2, 8),
                ReportTimeDimension.WEEKLY);

        assertThat(report.getData()).isNotEmpty();
        assertThat(report.getTotalAmount()).isPositive();
        assertThat(report.getPaymentMethodDistribution()).hasSize(2);
    }

    @Test
    @DisplayName("科室就诊统计：应计算百分比")
    void visitStatsByDepartment() {
        when(registrationRepository.statsVisitsByDepartment(any(LocalDate.class), any(LocalDate.class), any()))
                .thenReturn(List.of(
                        new Object[] {1L, "内科", 2L},
                        new Object[] {2L, "外科", 1L}
                ));

        var stats = reportService.getVisitStatsByDepartment(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 2));
        assertThat(stats).hasSize(2);
        assertThat(stats.get(0).getPercentage()).isGreaterThan(0.0);
    }

    @Test
    @DisplayName("药品使用统计：返回排行与汇总")
    void medicineUsageReport() {
        when(prescriptionDetailRepository.statsMedicineUsage(any(LocalDateTime.class), any(LocalDateTime.class), any(Pageable.class)))
                .thenReturn(List.of(
                        new Object[] {1L, "药A", "分类", 2L, new BigDecimal("10.5")},
                        new Object[] {2L, "药B", "分类", 1L, new BigDecimal("5.0")}
                ));

        var report = reportService.getMedicineUsageReport(
                LocalDate.of(2026, 2, 1),
                LocalDate.of(2026, 2, 5),
                10);

        assertThat(report.getTopMedicines()).hasSize(2);
        assertThat(report.getTotalQuantity()).isEqualTo(3);
        assertThat(report.getTotalAmount()).isGreaterThan(0.0);
    }

    @Test
    @DisplayName("时间范围错误应抛异常")
    void invalidRangeShouldThrow() {
        assertThatThrownBy(() -> reportService.getRegistrationReport(
                LocalDate.of(2026, 2, 2),
                LocalDate.of(2026, 2, 1),
                ReportTimeDimension.DAILY))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    @DisplayName("运营总览：包含关键字段")
    void operationOverviewShouldReturnData() {
        when(registrationRepository.countByVisitDateAndIsDeleted(any(LocalDate.class), anyShort()))
                .thenReturn(1L, 1L);
        when(registrationRepository.countByVisitDateAndStatusAndIsDeleted(any(LocalDate.class), anyShort(), anyShort()))
                .thenReturn(1L);
        when(chargeRepository.sumActualAmountByTimeRange(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(new BigDecimal("100.5"), new BigDecimal("50.0"));
        when(prescriptionRepository.countByCreatedAtBetweenAndIsDeleted(any(LocalDateTime.class), any(LocalDateTime.class), anyShort()))
                .thenReturn(5L);
        when(patientRepository.countByCreatedAtBetweenAndIsDeleted(any(LocalDateTime.class), any(LocalDateTime.class), anyShort()))
                .thenReturn(2L);
        when(registrationRepository.statsVisitsByDepartment(any(LocalDate.class), any(LocalDate.class), any()))
                .thenReturn(List.<Object[]>of(new Object[] {1L, "内科", 2L}));
        when(registrationRepository.findByDateRange(any(LocalDate.class), any(LocalDate.class)))
                .thenReturn(List.of(new Registration()));

        var report = reportService.getOperationOverview(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 1));
        assertThat(report.getTotalRegistrations()).isNotNull();
        assertThat(report.getDepartmentDistribution()).isNotNull();
        assertThat(report.getTimeDistribution()).isNotNull();
    }
}
