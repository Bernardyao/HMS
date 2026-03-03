/**
 * 药师工作站 Query Key 工厂
 * 按照 TanStack Query 最佳实践，集中管理 query keys
 */

export const pharmacistKeys = {
  // 根 key
  all: ['pharmacist'] as const,

  // 待发药处方
  prescriptions: () => [...pharmacistKeys.all, 'prescriptions'] as const,
  pendingPrescriptions: (status?: number) =>
    [...pharmacistKeys.prescriptions(), 'pending', { status }] as const,
  pendingReview: () =>
    [...pharmacistKeys.prescriptions(), 'pending-review'] as const,
  prescriptionDetail: (id: number) =>
    [...pharmacistKeys.prescriptions(), 'detail', id] as const,

  // 药品库存
  medicines: () => [...pharmacistKeys.all, 'medicines'] as const,
  inventory: (keyword?: string, lowStockOnly?: boolean) =>
    [...pharmacistKeys.medicines(), 'inventory', { keyword, lowStockOnly }] as const,
  medicineStats: () => [...pharmacistKeys.medicines(), 'stats'] as const,

  // 发药记录
  dispense: () => [...pharmacistKeys.all, 'dispense'] as const,
  dispenseHistory: (date?: string) =>
    [...pharmacistKeys.dispense(), 'history', { date }] as const,

  // 统计（新增）
  statistics: () => [...pharmacistKeys.all, 'statistics'] as const,
  todayStatistics: () => [...pharmacistKeys.statistics(), 'today'] as const,
};
