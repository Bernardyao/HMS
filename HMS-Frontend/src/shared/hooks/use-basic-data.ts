/**
 * 基础数据查询 Hooks
 */

import { useQuery } from '@tanstack/react-query';
import { getDepartments, getDoctorsByDepartment, DepartmentBasicVO, DoctorBasicVO } from '@/shared/api/basic-data';

// Query Keys
export const basicDataQueryKeys = {
  departments: ['basicData', 'departments'] as const,
  doctors: (deptId: number) => ['basicData', 'doctors', deptId] as const,
};

/**
 * 获取科室列表 Hook
 */
export const useDepartments = () => {
  return useQuery<DepartmentBasicVO[]>({
    queryKey: basicDataQueryKeys.departments,
    queryFn: getDepartments,
    staleTime: 5 * 60 * 1000, // 5分钟
  });
};

/**
 * 根据科室获取医生列表 Hook
 */
export const useDoctorsByDepartment = (deptId: number | null) => {
  return useQuery<DoctorBasicVO[]>({
    queryKey: basicDataQueryKeys.doctors(deptId || 0),
    queryFn: () => getDoctorsByDepartment(deptId!),
    enabled: !!deptId,
    staleTime: 5 * 60 * 1000,
  });
};
