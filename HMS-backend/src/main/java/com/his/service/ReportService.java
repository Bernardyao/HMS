package com.his.service;

import java.time.LocalDate;
import java.util.List;

import com.his.dto.report.ChargeReportVO;
import com.his.dto.report.DepartmentVisitStatsVO;
import com.his.dto.report.DoctorVisitStatsVO;
import com.his.dto.report.FinanceReconciliationVO;
import com.his.dto.report.MedicineUsageReportVO;
import com.his.dto.report.OperationOverviewVO;
import com.his.dto.report.RegistrationReportVO;
import com.his.dto.report.ReportTimeDimension;

public interface ReportService {

    RegistrationReportVO getRegistrationReport(LocalDate startDate, LocalDate endDate, ReportTimeDimension dimension);

    ChargeReportVO getChargeReport(LocalDate startDate, LocalDate endDate, ReportTimeDimension dimension);

    List<DepartmentVisitStatsVO> getVisitStatsByDepartment(LocalDate startDate, LocalDate endDate);

    List<DoctorVisitStatsVO> getVisitStatsByDoctor(LocalDate startDate, LocalDate endDate, Long departmentId);

    MedicineUsageReportVO getMedicineUsageReport(LocalDate startDate, LocalDate endDate, Integer topN);

    FinanceReconciliationVO getFinanceReconciliation(LocalDate date);

    OperationOverviewVO getOperationOverview(LocalDate startDate, LocalDate endDate);
}
