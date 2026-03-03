/**
 * 报表统计 API
 */

import { request } from '@/shared/api/request';
import {
  RegistrationReportVO,
  ChargeReportVO,
  DepartmentVisitStatsVO,
  DoctorVisitStatsVO,
  MedicineUsageReportVO,
  FinanceReconciliationVO,
  OperationOverviewVO,
  ReportQueryParams,
  FinanceReconciliationParams,
  MedicineUsageParams,
} from '../types';

/**
 * 获取挂号统计报表
 * GET /api/reports/registration
 */
export const getRegistrationReport = async (
  params: ReportQueryParams
): Promise<RegistrationReportVO> => {
  const searchParams = new URLSearchParams();
  searchParams.append('startDate', params.startDate);
  searchParams.append('endDate', params.endDate);
  searchParams.append('dimension', params.dimension || 'DAILY');
  return request({
    url: `/api/reports/registration?${searchParams.toString()}`,
    context: 'reports.getRegistrationReport',
  });
};

/**
 * 获取收费统计报表
 * GET /api/reports/charge
 */
export const getChargeReport = async (
  params: ReportQueryParams
): Promise<ChargeReportVO> => {
  const searchParams = new URLSearchParams();
  searchParams.append('startDate', params.startDate);
  searchParams.append('endDate', params.endDate);
  searchParams.append('dimension', params.dimension || 'DAILY');
  return request({
    url: `/api/reports/charge?${searchParams.toString()}`,
    context: 'reports.getChargeReport',
  });
};

/**
 * 获取科室就诊统计
 * GET /api/reports/visit/by-department
 */
export const getVisitStatsByDepartment = async (
  params: ReportQueryParams
): Promise<DepartmentVisitStatsVO[]> => {
  const searchParams = new URLSearchParams();
  searchParams.append('startDate', params.startDate);
  searchParams.append('endDate', params.endDate);
  const data = await request<DepartmentVisitStatsVO[] | undefined>({
    url: `/api/reports/visit/by-department?${searchParams.toString()}`,
    context: 'reports.getVisitStatsByDepartment',
  });
  return data || [];
};

/**
 * 获取医生就诊统计
 * GET /api/reports/visit/by-doctor
 */
export const getVisitStatsByDoctor = async (
  params: ReportQueryParams & { departmentId?: number }
): Promise<DoctorVisitStatsVO[]> => {
  const searchParams = new URLSearchParams();
  searchParams.append('startDate', params.startDate);
  searchParams.append('endDate', params.endDate);
  if (params.departmentId) {
    searchParams.append('departmentId', String(params.departmentId));
  }
  const data = await request<DoctorVisitStatsVO[] | undefined>({
    url: `/api/reports/visit/by-doctor?${searchParams.toString()}`,
    context: 'reports.getVisitStatsByDoctor',
  });
  return data || [];
};

/**
 * 获取药品使用统计
 * GET /api/reports/medicine/usage
 */
export const getMedicineUsageReport = async (
  params: MedicineUsageParams
): Promise<MedicineUsageReportVO> => {
  const searchParams = new URLSearchParams();
  searchParams.append('startDate', params.startDate);
  searchParams.append('endDate', params.endDate);
  searchParams.append('topN', String(params.topN || 10));
  return request({
    url: `/api/reports/medicine/usage?${searchParams.toString()}`,
    context: 'reports.getMedicineUsageReport',
  });
};

/**
 * 获取财务对账报表
 * GET /api/reports/finance/reconciliation
 */
export const getFinanceReconciliation = async (
  params: FinanceReconciliationParams
): Promise<FinanceReconciliationVO> => {
  const searchParams = new URLSearchParams();
  searchParams.append('date', params.date);
  return request({
    url: `/api/reports/finance/reconciliation?${searchParams.toString()}`,
    context: 'reports.getFinanceReconciliation',
  });
};

/**
 * 获取运营总览报表
 * GET /api/reports/operation/overview
 */
export const getOperationOverview = async (
  params: ReportQueryParams
): Promise<OperationOverviewVO> => {
  const searchParams = new URLSearchParams();
  searchParams.append('startDate', params.startDate);
  searchParams.append('endDate', params.endDate);
  return request({
    url: `/api/reports/operation/overview?${searchParams.toString()}`,
    context: 'reports.getOperationOverview',
  });
};
