/**
 * 收费员工作站 Query Key 工厂
 */

export const cashierKeys = {
  // 根 key
  all: ['cashier'] as const,

  // 账单
  bills: () => [...cashierKeys.all, 'bills'] as const,
  pendingBills: () => [...cashierKeys.bills(), 'pending'] as const,
  billDetail: (id: number) => [...cashierKeys.bills(), 'detail', id] as const,

  // 收费记录（新）
  charges: () => [...cashierKeys.all, 'charges'] as const,
  chargeList: (
    page: number,
    size: number,
    params?: Record<string, unknown>
  ) => [...cashierKeys.charges(), 'list', { page, size, params }] as const,
  chargeDetail: (id: number) => [...cashierKeys.charges(), 'detail', id] as const,

  // 统计
  stats: () => [...cashierKeys.all, 'stats'] as const,
  todayStats: () => [...cashierKeys.stats(), 'today'] as const,

  // 日结报表（新）
  settlement: () => [...cashierKeys.all, 'settlement'] as const,
  dailySettlement: (date?: string) =>
    [...cashierKeys.settlement(), 'daily', { date }] as const,

  // 交易记录
  transactions: () => [...cashierKeys.all, 'transactions'] as const,
  transactionHistory: (date?: string) =>
    [...cashierKeys.transactions(), 'history', { date }] as const,
};
