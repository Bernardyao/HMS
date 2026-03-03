package com.his.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.util.Assert;

import com.his.dto.report.ChargeReportVO;
import com.his.dto.report.DepartmentStats;
import com.his.dto.report.DepartmentVisitStatsVO;
import com.his.dto.report.DoctorVisitStatsVO;
import com.his.dto.report.FinanceReconciliationVO;
import com.his.dto.report.MedicineUsageReportVO;
import com.his.dto.report.MedicineUsageStats;
import com.his.dto.report.OperationOverviewVO;
import com.his.dto.report.PaymentMethodStats;
import com.his.dto.report.ReconciliationItem;
import com.his.dto.report.RegistrationReportVO;
import com.his.dto.report.ReportTimeDimension;
import com.his.dto.report.TimeDistribution;
import com.his.dto.report.TimeSeriesData;
import com.his.entity.Registration;
import com.his.enums.PaymentMethodEnum;
import com.his.enums.PrescriptionStatusEnum;
import com.his.enums.RegStatusEnum;
import com.his.repository.ChargeRepository;
import com.his.repository.PatientRepository;
import com.his.repository.PrescriptionDetailRepository;
import com.his.repository.PrescriptionRepository;
import com.his.repository.RegistrationRepository;
import com.his.service.ReportService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final RegistrationRepository registrationRepository;
    private final ChargeRepository chargeRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final PrescriptionDetailRepository prescriptionDetailRepository;
    private final PatientRepository patientRepository;

    @Override
    public RegistrationReportVO getRegistrationReport(LocalDate startDate, LocalDate endDate, ReportTimeDimension dimension) {
        validateRange(startDate, endDate);

        List<TimeSeriesData> dataList = buildRegistrationTimeSeries(startDate, endDate, dimension);
        int total = dataList.stream().mapToInt(TimeSeriesData::getValue).sum();

        RegistrationReportVO report = new RegistrationReportVO();
        report.setData(dataList);
        report.setTotal(total);
        report.setAverage(dataList.isEmpty() ? 0 : total / dataList.size());
        return report;
    }

    @Override
    public ChargeReportVO getChargeReport(LocalDate startDate, LocalDate endDate, ReportTimeDimension dimension) {
        validateRange(startDate, endDate);

        List<TimeSeriesData> dataList = buildChargeTimeSeries(startDate, endDate, dimension);
        int total = dataList.stream().mapToInt(TimeSeriesData::getValue).sum();

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.plusDays(1).atStartOfDay();
        List<PaymentMethodStats> paymentMethodDistribution = buildPaymentMethodStats(start, end);

        ChargeReportVO report = new ChargeReportVO();
        report.setData(dataList);
        report.setTotalAmount(total);
        report.setAverageAmount(dataList.isEmpty() ? 0 : total / dataList.size());
        report.setPaymentMethodDistribution(paymentMethodDistribution);
        return report;
    }

    @Override
    public List<DepartmentVisitStatsVO> getVisitStatsByDepartment(LocalDate startDate, LocalDate endDate) {
        validateRange(startDate, endDate);
        List<Short> statuses = visitStatuses();

        List<Object[]> rows = registrationRepository.statsVisitsByDepartment(startDate, endDate, statuses);
        long total = 0;
        for (Object[] row : rows) {
            total += ((Number) row[2]).longValue();
        }

        List<DepartmentVisitStatsVO> result = new ArrayList<>(rows.size());
        for (Object[] row : rows) {
            Long deptId = ((Number) row[0]).longValue();
            String deptName = (String) row[1];
            int count = ((Number) row[2]).intValue();
            double percentage = total == 0 ? 0.0 : (count * 100.0 / total);
            result.add(new DepartmentVisitStatsVO(deptId, deptName, count, percentage));
        }
        return result;
    }

    @Override
    public List<DoctorVisitStatsVO> getVisitStatsByDoctor(LocalDate startDate, LocalDate endDate, Long departmentId) {
        validateRange(startDate, endDate);
        List<Short> statuses = visitStatuses();

        List<Object[]> rows = registrationRepository.statsVisitsByDoctor(startDate, endDate, departmentId, statuses);
        List<DoctorVisitStatsVO> result = new ArrayList<>(rows.size());
        for (Object[] row : rows) {
            Long doctorId = ((Number) row[0]).longValue();
            String doctorName = (String) row[1];
            String title = (String) row[2];
            String departmentName = (String) row[3];
            int visitCount = ((Number) row[4]).intValue();
            result.add(new DoctorVisitStatsVO(doctorId, doctorName, title, departmentName, visitCount));
        }
        return result;
    }

    @Override
    public MedicineUsageReportVO getMedicineUsageReport(LocalDate startDate, LocalDate endDate, Integer topN) {
        validateRange(startDate, endDate);
        int size = topN == null || topN <= 0 ? 10 : Math.min(topN, 100);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.plusDays(1).atStartOfDay().minusNanos(1);

        List<Object[]> rows = prescriptionDetailRepository.statsMedicineUsage(start, end, PageRequest.of(0, size));
        List<MedicineUsageStats> list = new ArrayList<>(rows.size());

        int totalQuantity = 0;
        double totalAmount = 0.0;
        for (Object[] row : rows) {
            Long medicineId = ((Number) row[0]).longValue();
            String medicineName = (String) row[1];
            String category = (String) row[2];
            int quantity = ((Number) row[3]).intValue();
            BigDecimal amount = (BigDecimal) row[4];
            double amountDouble = amount.doubleValue();
            list.add(new MedicineUsageStats(medicineId, medicineName, category, quantity, amountDouble));
            totalQuantity += quantity;
            totalAmount += amountDouble;
        }

        MedicineUsageReportVO report = new MedicineUsageReportVO();
        report.setTopMedicines(list);
        report.setTotalQuantity(totalQuantity);
        report.setTotalAmount(totalAmount);
        return report;
    }

    @Override
    public FinanceReconciliationVO getFinanceReconciliation(LocalDate date) {
        Assert.notNull(date, "date must not be null");

        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();
        short normal = 0;

        int totalCharges = (int) chargeRepository.countByChargeTimeBetweenAndStatusAndIsDeleted(start, end, (short) 1, normal);
        double totalChargeAmount = chargeRepository.sumActualAmountByTimeRange(start, end).doubleValue();

        int totalDispensed = (int) prescriptionRepository.countByDispenseTimeBetweenAndStatusAndIsDeleted(
                start, end, PrescriptionStatusEnum.DISPENSED.getCode(), normal);
        double totalDispenseAmount = prescriptionRepository.sumTotalAmountByDispenseTimeRange(
                start, end, PrescriptionStatusEnum.DISPENSED.getCode(), normal).doubleValue();

        double difference = totalChargeAmount - totalDispenseAmount;
        double reconciliationRate = totalChargeAmount == 0.0
                ? 100.0
                : Math.max(0.0, 100.0 - (Math.abs(difference) / totalChargeAmount * 100.0));

        FinanceReconciliationVO report = new FinanceReconciliationVO();
        report.setDate(date.format(DateTimeFormatter.ISO_DATE));
        report.setTotalCharges(totalCharges);
        report.setTotalChargeAmount(totalChargeAmount);
        report.setTotalDispensed(totalDispensed);
        report.setTotalDispenseAmount(totalDispenseAmount);
        report.setDifference(difference);
        report.setReconciliationRate(reconciliationRate);
        report.setDetails(new ArrayList<ReconciliationItem>());
        return report;
    }

    @Override
    public OperationOverviewVO getOperationOverview(LocalDate startDate, LocalDate endDate) {
        validateRange(startDate, endDate);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.plusDays(1).atStartOfDay();
        short normal = 0;

        int totalRegistrations = sumRegistrations(startDate, endDate);
        int totalVisits = sumVisits(startDate, endDate);
        double totalCharges = chargeRepository.sumActualAmountByTimeRange(start, end).doubleValue();
        int totalPrescriptions = (int) prescriptionRepository.countByCreatedAtBetweenAndIsDeleted(start, end, normal);
        int newPatients = (int) patientRepository.countByCreatedAtBetweenAndIsDeleted(start, end, normal);

        long periodDays = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        LocalDate prevStartDate = startDate.minusDays(periodDays);
        LocalDate prevEndDate = startDate.minusDays(1);

        int prevRegistrations = sumRegistrations(prevStartDate, prevEndDate);
        int prevVisits = sumVisits(prevStartDate, prevEndDate);
        double prevCharges = chargeRepository.sumActualAmountByTimeRange(prevStartDate.atStartOfDay(), startDate.atStartOfDay()).doubleValue();

        double registrationGrowth = calcGrowth(prevRegistrations, totalRegistrations);
        double visitGrowth = calcGrowth(prevVisits, totalVisits);
        double chargeGrowth = calcGrowth(prevCharges, totalCharges);

        List<DepartmentStats> departmentDistribution = buildDepartmentDistribution(startDate, endDate);
        List<TimeDistribution> timeDistribution = buildTimeDistribution(startDate, endDate);

        OperationOverviewVO report = new OperationOverviewVO();
        report.setTotalRegistrations(totalRegistrations);
        report.setTotalVisits(totalVisits);
        report.setTotalCharges(totalCharges);
        report.setTotalPrescriptions(totalPrescriptions);
        report.setNewPatients(newPatients);
        report.setRegistrationGrowth(registrationGrowth);
        report.setChargeGrowth(chargeGrowth);
        report.setVisitGrowth(visitGrowth);
        report.setDepartmentDistribution(departmentDistribution);
        report.setTimeDistribution(timeDistribution);
        return report;
    }

    private void validateRange(LocalDate startDate, LocalDate endDate) {
        Assert.notNull(startDate, "startDate must not be null");
        Assert.notNull(endDate, "endDate must not be null");
        if (startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("startDate must not be after endDate");
        }
    }

    private List<TimeSeriesData> buildRegistrationTimeSeries(LocalDate startDate, LocalDate endDate, ReportTimeDimension dimension) {
        Map<LocalDate, Integer> buckets = new LinkedHashMap<>();
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            buckets.put(bucketKey(cursor, dimension), 0);
            cursor = cursor.plusDays(1);
        }

        short normal = 0;
        for (LocalDate date : new ArrayList<>(buckets.keySet())) {
            int value;
            if (dimension == ReportTimeDimension.DAILY) {
                value = (int) registrationRepository.countByVisitDateAndIsDeleted(date, normal);
            } else {
                value = 0;
            }
            buckets.put(date, value);
        }

        if (dimension != ReportTimeDimension.DAILY) {
            Map<LocalDate, Integer> agg = new LinkedHashMap<>();
            cursor = startDate;
            while (!cursor.isAfter(endDate)) {
                LocalDate key = bucketKey(cursor, dimension);
                agg.putIfAbsent(key, 0);
                agg.put(key, agg.get(key) + (int) registrationRepository.countByVisitDateAndIsDeleted(cursor, normal));
                cursor = cursor.plusDays(1);
            }
            buckets = agg;
        }

        List<TimeSeriesData> list = new ArrayList<>(buckets.size());
        DateTimeFormatter formatter = DateTimeFormatter.ISO_DATE;
        for (Map.Entry<LocalDate, Integer> entry : buckets.entrySet()) {
            TimeSeriesData ts = new TimeSeriesData();
            ts.setDate(entry.getKey().format(formatter));
            ts.setValue(entry.getValue());
            list.add(ts);
        }
        return list;
    }

    private List<TimeSeriesData> buildChargeTimeSeries(LocalDate startDate, LocalDate endDate, ReportTimeDimension dimension) {
        Map<LocalDate, Integer> agg = new LinkedHashMap<>();
        LocalDate cursor = startDate;
        while (!cursor.isAfter(endDate)) {
            LocalDate key = bucketKey(cursor, dimension);
            agg.putIfAbsent(key, 0);
            LocalDateTime start = cursor.atStartOfDay();
            LocalDateTime end = cursor.plusDays(1).atStartOfDay();
            int dayAmount = toIntAmount(chargeRepository.sumActualAmountByTimeRange(start, end));
            agg.put(key, agg.get(key) + dayAmount);
            cursor = cursor.plusDays(1);
        }
        List<TimeSeriesData> list = new ArrayList<>(agg.size());
        DateTimeFormatter formatter = DateTimeFormatter.ISO_DATE;
        for (Map.Entry<LocalDate, Integer> entry : agg.entrySet()) {
            TimeSeriesData ts = new TimeSeriesData();
            ts.setDate(entry.getKey().format(formatter));
            ts.setValue(entry.getValue());
            list.add(ts);
        }
        return list;
    }

    private List<PaymentMethodStats> buildPaymentMethodStats(LocalDateTime start, LocalDateTime end) {
        List<Object[]> rows = chargeRepository.statsByPaymentMethod(start, end);

        BigDecimal totalAmount = BigDecimal.ZERO;
        for (Object[] row : rows) {
            totalAmount = totalAmount.add((BigDecimal) row[2]);
        }

        List<PaymentMethodStats> list = new ArrayList<>(rows.size());
        for (Object[] row : rows) {
            Short methodCode = (Short) row[0];
            BigDecimal amount = (BigDecimal) row[2];
            int amountInt = toIntAmount(amount);
            int percentage = totalAmount.compareTo(BigDecimal.ZERO) == 0
                    ? 0
                    : amount.multiply(BigDecimal.valueOf(100))
                    .divide(totalAmount, 0, RoundingMode.HALF_UP)
                    .intValue();

            String methodName = methodCode == null ? "未知" : PaymentMethodEnum.fromCode(methodCode).getDescription();
            list.add(new PaymentMethodStats(methodName, percentage, amountInt));
        }
        return list;
    }

    private List<DepartmentStats> buildDepartmentDistribution(LocalDate startDate, LocalDate endDate) {
        List<Short> statuses = visitStatuses();
        List<Object[]> rows = registrationRepository.statsVisitsByDepartment(startDate, endDate, statuses);
        long total = 0;
        for (Object[] row : rows) {
            total += ((Number) row[2]).longValue();
        }

        List<DepartmentStats> list = new ArrayList<>(rows.size());
        for (Object[] row : rows) {
            String deptName = (String) row[1];
            int count = ((Number) row[2]).intValue();
            double percentage = total == 0 ? 0.0 : (count * 100.0 / total);
            list.add(new DepartmentStats(deptName, count, percentage));
        }
        return list;
    }

    private List<TimeDistribution> buildTimeDistribution(LocalDate startDate, LocalDate endDate) {
        List<Registration> regs = registrationRepository.findByDateRange(startDate, endDate);
        int[] buckets = new int[4];
        for (Registration r : regs) {
            LocalDateTime t = r.getAppointmentTime() != null ? r.getAppointmentTime() : r.getCreatedAt();
            if (t == null) {
                continue;
            }
            int hour = t.getHour();
            if (hour < 6) {
                buckets[0]++;
            } else if (hour < 12) {
                buckets[1]++;
            } else if (hour < 18) {
                buckets[2]++;
            } else {
                buckets[3]++;
            }
        }

        List<TimeDistribution> list = new ArrayList<>(4);
        list.add(new TimeDistribution("00-06", buckets[0]));
        list.add(new TimeDistribution("06-12", buckets[1]));
        list.add(new TimeDistribution("12-18", buckets[2]));
        list.add(new TimeDistribution("18-24", buckets[3]));
        return list;
    }

    private int sumRegistrations(LocalDate startDate, LocalDate endDate) {
        if (startDate.isAfter(endDate)) {
            return 0;
        }
        short normal = 0;
        LocalDate cursor = startDate;
        int total = 0;
        while (!cursor.isAfter(endDate)) {
            total += (int) registrationRepository.countByVisitDateAndIsDeleted(cursor, normal);
            cursor = cursor.plusDays(1);
        }
        return total;
    }

    private int sumVisits(LocalDate startDate, LocalDate endDate) {
        if (startDate.isAfter(endDate)) {
            return 0;
        }
        short normal = 0;
        List<Short> statuses = visitStatuses();
        LocalDate cursor = startDate;
        int total = 0;
        while (!cursor.isAfter(endDate)) {
            for (Short status : statuses) {
                total += (int) registrationRepository.countByVisitDateAndStatusAndIsDeleted(cursor, status, normal);
            }
            cursor = cursor.plusDays(1);
        }
        return total;
    }

    private double calcGrowth(int prev, int current) {
        if (prev == 0) {
            return current == 0 ? 0.0 : 100.0;
        }
        return (current - prev) * 100.0 / prev;
    }

    private double calcGrowth(double prev, double current) {
        if (prev == 0.0) {
            return current == 0.0 ? 0.0 : 100.0;
        }
        return (current - prev) * 100.0 / prev;
    }

    private LocalDate bucketKey(LocalDate date, ReportTimeDimension dimension) {
        if (dimension == ReportTimeDimension.WEEKLY) {
            return date.with(TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        }
        if (dimension == ReportTimeDimension.MONTHLY) {
            return date.withDayOfMonth(1);
        }
        return date;
    }

    private List<Short> visitStatuses() {
        return List.of(RegStatusEnum.COMPLETED.getCode(), RegStatusEnum.IN_CONSULTATION.getCode());
    }

    private int toIntAmount(BigDecimal amount) {
        return amount.setScale(0, RoundingMode.HALF_UP).intValue();
    }
}
