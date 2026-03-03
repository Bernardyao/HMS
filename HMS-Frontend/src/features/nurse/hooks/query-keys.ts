/**
 * 护士工作站 Query Key 工厂
 * 按照 TanStack Query 最佳实践，集中管理 query keys
 */

export const nurseKeys = {
  // 根 key
  all: ['nurse'] as const,

  // 挂号相关
  registrations: () => [...nurseKeys.all, 'registrations'] as const,
  todayRegistrations: (filters?: Record<string, unknown>) =>
    [...nurseKeys.registrations(), 'today', filters] as const,
  registrationDetail: (id: number) =>
    [...nurseKeys.registrations(), 'detail', id] as const,

  // 患者相关
  patients: () => [...nurseKeys.all, 'patients'] as const,
  patientSearch: (keyword: string) =>
    [...nurseKeys.patients(), 'search', keyword] as const,

  // 基础数据
  departments: () => [...nurseKeys.all, 'departments'] as const,
  doctors: (deptId?: number) =>
    [...nurseKeys.all, 'doctors', deptId] as const,
};
