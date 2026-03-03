package com.his.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.his.common.Result;
import com.his.dto.report.*;
import com.his.log.annotation.AuditLog;
import com.his.log.annotation.AuditType;
import com.his.service.ReportService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 报表统计控制器
 *
 * <p>提供各类业务数据统计报表，包括挂号、收费、就诊、药品等维度的统计分析</p>
 *
 * <h3>主要功能</h3>
 * <ul>
 *   <li><b>挂号统计</b>：按日/周/月统计挂号量</li>
 *   <li><b>收费统计</b>：按日/周/月统计收费金额</li>
 *   <li><b>就诊统计</b>：按科室/医生统计就诊量</li>
 *   <li><b>药品统计</b>：按药品统计使用量</li>
 *   <li><b>财务对账</b>：收费与发药对账</li>
 * </ul>
 *
 * @author HIS 开发团队
 * @version 1.0
 * @since 1.0
 */
@Slf4j
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "数据统计报表", description = "各类业务数据统计报表接口")
public class ReportController {

    private final ReportService reportService;

    /**
     * 获取挂号统计报表
     */
    @GetMapping("/registration")
    @Operation(summary = "挂号统计报表", description = "按时间维度统计挂号量")
    @AuditLog(module = "数据统计", action = "查看挂号统计", description = "管理员查看挂号统计报表", auditType = AuditType.DATA_ACCESS)
    public Result<RegistrationReportVO> getRegistrationReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "DAILY") ReportTimeDimension dimension) {

        log.info("查询挂号统计报表, 时间范围: {} - {}, 维度: {}", startDate, endDate, dimension);

        try {
            RegistrationReportVO report = reportService.getRegistrationReport(startDate, endDate, dimension);
            return Result.success("查询成功", report);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "时间范围错误");
        } catch (Exception e) {
            log.error("查询挂号统计报表失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }

    /**
     * 获取收费统计报表
     */
    @GetMapping("/charge")
    @Operation(summary = "收费统计报表", description = "按时间维度统计收费金额")
    @AuditLog(module = "数据统计", action = "查看收费统计", description = "管理员查看收费统计报表", auditType = AuditType.DATA_ACCESS)
    public Result<ChargeReportVO> getChargeReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "DAILY") ReportTimeDimension dimension) {

        log.info("查询收费统计报表, 时间范围: {} - {}, 维度: {}", startDate, endDate, dimension);

        try {
            ChargeReportVO report = reportService.getChargeReport(startDate, endDate, dimension);
            return Result.success("查询成功", report);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "时间范围错误");
        } catch (Exception e) {
            log.error("查询收费统计报表失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }

    /**
     * 获取就诊统计报表（按科室）
     */
    @GetMapping("/visit/by-department")
    @Operation(summary = "就诊统计-按科室", description = "按科室统计就诊量")
    @AuditLog(module = "数据统计", action = "查看就诊统计", description = "管理员查看就诊统计报表", auditType = AuditType.DATA_ACCESS)
    public Result<List<DepartmentVisitStatsVO>> getVisitStatsByDepartment(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        log.info("查询科室就诊统计, 时间范围: {} - {}", startDate, endDate);

        try {
            List<DepartmentVisitStatsVO> stats = reportService.getVisitStatsByDepartment(startDate, endDate);
            return Result.success("查询成功", stats);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "时间范围错误");
        } catch (Exception e) {
            log.error("查询科室就诊统计失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }

    /**
     * 获取就诊统计报表（按医生）
     */
    @GetMapping("/visit/by-doctor")
    @Operation(summary = "就诊统计-按医生", description = "按医生统计就诊量")
    @AuditLog(module = "数据统计", action = "查看医生就诊统计", description = "管理员查看医生就诊统计报表", auditType = AuditType.DATA_ACCESS)
    public Result<List<DoctorVisitStatsVO>> getVisitStatsByDoctor(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long departmentId) {

        log.info("查询医生就诊统计, 时间范围: {} - {}, 科室: {}", startDate, endDate, departmentId);

        try {
            List<DoctorVisitStatsVO> stats = reportService.getVisitStatsByDoctor(startDate, endDate, departmentId);
            return Result.success("查询成功", stats);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "时间范围错误");
        } catch (Exception e) {
            log.error("查询医生就诊统计失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }

    /**
     * 获取药品使用统计报表
     */
    @GetMapping("/medicine/usage")
    @Operation(summary = "药品使用统计", description = "统计药品使用量排行")
    @AuditLog(module = "数据统计", action = "查看药品统计", description = "管理员查看药品使用统计报表", auditType = AuditType.DATA_ACCESS)
    public Result<MedicineUsageReportVO> getMedicineUsageReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "10") Integer topN) {

        log.info("查询药品使用统计, 时间范围: {} - {}, TopN: {}", startDate, endDate, topN);

        try {
            MedicineUsageReportVO report = reportService.getMedicineUsageReport(startDate, endDate, topN);
            return Result.success("查询成功", report);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "时间范围错误");
        } catch (Exception e) {
            log.error("查询药品使用统计失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }

    /**
     * 获取财务对账报表
     */
    @GetMapping("/finance/reconciliation")
    @Operation(summary = "财务对账报表", description = "收费与发药对账")
    @AuditLog(module = "数据统计", action = "查看财务对账", description = "管理员查看财务对账报表", auditType = AuditType.DATA_ACCESS)
    public Result<FinanceReconciliationVO> getFinanceReconciliation(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        log.info("查询财务对账报表, 日期: {}", date);

        try {
            FinanceReconciliationVO report = reportService.getFinanceReconciliation(date);
            return Result.success("查询成功", report);
        } catch (Exception e) {
            log.error("查询财务对账报表失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }

    /**
     * 获取综合运营报表
     */
    @GetMapping("/operation/overview")
    @Operation(summary = "运营总览报表", description = "获取综合运营数据")
    @AuditLog(module = "数据统计", action = "查看运营总览", description = "管理员查看运营总览报表", auditType = AuditType.DATA_ACCESS)
    public Result<OperationOverviewVO> getOperationOverview(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        log.info("查询运营总览报表, 时间范围: {} - {}", startDate, endDate);

        try {
            OperationOverviewVO report = reportService.getOperationOverview(startDate, endDate);
            return Result.success("查询成功", report);
        } catch (IllegalArgumentException e) {
            return Result.error(400, "时间范围错误");
        } catch (Exception e) {
            log.error("查询运营总览报表失败", e);
            return Result.error(500, "查询失败，请联系管理员");
        }
    }
}
