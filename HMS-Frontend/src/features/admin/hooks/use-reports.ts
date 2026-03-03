/**
 * 报表统计 React Query Hooks
 */

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { format, subDays } from 'date-fns';
import {
  getRegistrationReport,
  getChargeReport,
  getVisitStatsByDepartment,
  getVisitStatsByDoctor,
  getMedicineUsageReport,
  getFinanceReconciliation,
  getOperationOverview,
} from '../api/report-api';
import {
  ReportQueryParams,
  FinanceReconciliationParams,
  MedicineUsageParams,
} from '../types';

// ==================== Query Keys ====================

export const reportQueryKeys = {
  registration: (params: ReportQueryParams) => ['reports', 'registration', params] as const,
  charge: (params: ReportQueryParams) => ['reports', 'charge', params] as const,
  visitByDepartment: (params: ReportQueryParams) => ['reports', 'visit', 'department', params] as const,
  visitByDoctor: (params: ReportQueryParams & { departmentId?: number }) => 
    ['reports', 'visit', 'doctor', params] as const,
  medicineUsage: (params: MedicineUsageParams) => ['reports', 'medicine', params] as const,
  financeReconciliation: (params: FinanceReconciliationParams) => ['reports', 'finance', params] as const,
  operationOverview: (params: ReportQueryParams) => ['reports', 'overview', params] as const,
};

// ==================== 默认日期范围 ====================

const getDefaultDateRange = () => {
  const endDate = new Date();
  const startDate = subDays(endDate, 30);
  return {
    startDate: format(startDate, 'yyyy-MM-dd'),
    endDate: format(endDate, 'yyyy-MM-dd'),
  };
};

// ==================== 挂号统计 Hook ====================

export const useRegistrationReport = () => {
  const [params, setParams] = useState<ReportQueryParams>({
    ...getDefaultDateRange(),
    dimension: 'DAILY',
  });

  const query = useQuery({
    queryKey: reportQueryKeys.registration(params),
    queryFn: () => getRegistrationReport(params),
  });

  return {
    ...query,
    params,
    setParams,
  };
};

// ==================== 收费统计 Hook ====================

export const useChargeReport = () => {
  const [params, setParams] = useState<ReportQueryParams>({
    ...getDefaultDateRange(),
    dimension: 'DAILY',
  });

  const query = useQuery({
    queryKey: reportQueryKeys.charge(params),
    queryFn: () => getChargeReport(params),
  });

  return {
    ...query,
    params,
    setParams,
  };
};

// ==================== 就诊统计 Hooks ====================

export const useVisitStatsByDepartment = () => {
  const [params, setParams] = useState<ReportQueryParams>(getDefaultDateRange());

  const query = useQuery({
    queryKey: reportQueryKeys.visitByDepartment(params),
    queryFn: () => getVisitStatsByDepartment(params),
  });

  return {
    ...query,
    params,
    setParams,
  };
};

export const useVisitStatsByDoctor = (departmentId?: number) => {
  const [params, setParams] = useState<ReportQueryParams>(getDefaultDateRange());

  const query = useQuery({
    queryKey: reportQueryKeys.visitByDoctor({ ...params, departmentId }),
    queryFn: () => getVisitStatsByDoctor({ ...params, departmentId }),
    enabled: !!departmentId,
  });

  return {
    ...query,
    params,
    setParams,
  };
};

// ==================== 药品使用统计 Hook ====================

export const useMedicineUsageReport = () => {
  const [params, setParams] = useState<MedicineUsageParams>({
    ...getDefaultDateRange(),
    topN: 10,
  });

  const query = useQuery({
    queryKey: reportQueryKeys.medicineUsage(params),
    queryFn: () => getMedicineUsageReport(params),
  });

  return {
    ...query,
    params,
    setParams,
  };
};

// ==================== 财务对账 Hook ====================

export const useFinanceReconciliation = () => {
  const [params, setParams] = useState<FinanceReconciliationParams>({
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  const query = useQuery({
    queryKey: reportQueryKeys.financeReconciliation(params),
    queryFn: () => getFinanceReconciliation(params),
  });

  return {
    ...query,
    params,
    setParams,
  };
};

// ==================== 运营总览 Hook ====================

export const useOperationOverview = () => {
  const [params, setParams] = useState<ReportQueryParams>({
    ...getDefaultDateRange(),
  });

  const query = useQuery({
    queryKey: reportQueryKeys.operationOverview(params),
    queryFn: () => getOperationOverview(params),
  });

  return {
    ...query,
    params,
    setParams,
  };
};
