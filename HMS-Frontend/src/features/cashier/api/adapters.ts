import { createLogger } from '@/shared/lib/logger';
import type {
  PendingChargeVO,
  ChargeItemVO,
  PaymentResultVO,
  CashierStatsVO,
  DailySettlementVO,
  ChargeDetailVO,
} from './schemas';

const logger = createLogger('CashierAdapter');

/**
 * 适配待收费账单列表
 */
export function adaptPendingChargeList(data: unknown): PendingChargeVO[] {
  const items = Array.isArray(data)
    ? data
    : (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).content))
      ? ((data as Record<string, unknown>).content as unknown[])
      : null;

  if (!items) {
    logger.warn('收到非数组数据:', typeof data, data);
    return [];
  }

  return items.map((item, index) => adaptPendingChargeVO(item, index));
}

/**
 * 适配单个待收费账单
 */
export function adaptPendingChargeVO(data: unknown, index?: number): PendingChargeVO {
  const defaultValue: PendingChargeVO = {
    id: 0,
    billNo: '',
    registrationId: 0,
    patientId: 0,
    patientName: '未知患者',
    gender: 1,
    age: 0,
    deptName: '',
    doctorName: '',
    items: [],
    totalAmount: 0,
    discountAmount: 0,
    payableAmount: 0,
    status: 0,
    statusDesc: '待收费',
    createdAt: new Date().toISOString(),
  };

  if (!data || typeof data !== 'object') {
    logger.warn(`账单数据格式错误[${index}]:`, data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;
  const totalAmount = Number(item.totalAmount) || 0;
  const discountAmount = Number(item.discountAmount) || 0;

  return {
    id: Number(item.id) || defaultValue.id,
    billNo: String(item.billNo || item.chargeNo || ''),
    registrationId: Number(item.registrationId) || defaultValue.registrationId,
    patientId: Number(item.patientId) || defaultValue.patientId,
    patientName: String(item.patientName || defaultValue.patientName),
    gender: Number(item.gender) ?? defaultValue.gender,
    age: Number(item.age) ?? defaultValue.age,
    deptName: String(item.deptName || ''),
    doctorName: String(item.doctorName || ''),
    items: adaptChargeItemList((item.items ?? item.details) as unknown),
    totalAmount,
    discountAmount,
    payableAmount: Number(item.payableAmount) || totalAmount - discountAmount,
    status: Number(item.status) || defaultValue.status,
    statusDesc: String(item.statusDesc || defaultValue.statusDesc),
    createdAt: String(item.createdAt || defaultValue.createdAt),
    payTime: item.payTime ? String(item.payTime) : undefined,
    payMethod: item.payMethod ? Number(item.payMethod) : undefined,
    payMethodDesc: item.payMethodDesc ? String(item.payMethodDesc) : undefined,
  };
}

/**
 * 适配收费项目列表
 */
export function adaptChargeItemList(data: unknown): ChargeItemVO[] {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item, index) => adaptChargeItemVO(item, index));
}

/**
 * 适配单个收费项目
 */
export function adaptChargeItemVO(data: unknown, index?: number): ChargeItemVO {
  const defaultValue: ChargeItemVO = {
    id: 0,
    itemType: 'TREATMENT',
    itemTypeDesc: '治疗费',
    itemName: '未知项目',
    quantity: 1,
    unitPrice: 0,
    totalPrice: 0,
  };

  if (!data || typeof data !== 'object') {
    logger.warn(`收费项数据格式错误[${index}]:`, data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;
  const quantity = Number(item.quantity) || 1;
  const unitPrice = Number(item.unitPrice ?? item.itemAmount) || 0;
  const totalPrice = Number(item.totalPrice ?? item.itemAmount) || quantity * unitPrice;
  const itemType = String(item.itemType || '').toUpperCase();
  const itemTypeDescMap: Record<string, string> = {
    REGISTRATION: '挂号费',
    PRESCRIPTION: '处方费',
    EXAMINATION: '检查费',
    TREATMENT: '治疗费',
  };

  return {
    id: Number(item.id) || defaultValue.id,
    itemType: (itemType as ChargeItemVO['itemType']) || defaultValue.itemType,
    itemTypeDesc: String(item.itemTypeDesc || itemTypeDescMap[itemType] || defaultValue.itemTypeDesc),
    itemName: String(item.itemName || defaultValue.itemName),
    quantity,
    unitPrice,
    totalPrice,
  };
}

/**
 * 适配支付结果
 */
export function adaptPaymentResultVO(data: unknown): PaymentResultVO {
  const defaultValue: PaymentResultVO = {
    success: false,
    billId: 0,
    receiptNo: '',
    paidAmount: 0,
    payMethod: 0,
    payMethodDesc: '',
    paidAt: new Date().toISOString(),
    cashierName: '',
  };

  if (!data || typeof data !== 'object') {
    logger.warn('支付结果数据格式错误:', data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;

  return {
    success: Boolean(item.success),
    billId: Number(item.billId) || defaultValue.billId,
    receiptNo: String(item.receiptNo || ''),
    paidAmount: Number(item.paidAmount) || 0,
    payMethod: Number(item.payMethod) || 0,
    payMethodDesc: String(item.payMethodDesc || ''),
    paidAt: String(item.paidAt || defaultValue.paidAt),
    cashierName: String(item.cashierName || ''),
  };
}

/**
 * 适配收费统计
 */
export function adaptCashierStatsVO(data: unknown): CashierStatsVO {
  const defaultValue: CashierStatsVO = {
    pendingCount: 0,
    todayIncome: 0,
    todayRefund: 0,
    transactionCount: 0,
  };

  if (!data || typeof data !== 'object') {
    return defaultValue;
  }

  const item = data as Record<string, unknown>;

  return {
    pendingCount: Number(item.pendingCount) || 0,
    todayIncome: Number(item.todayIncome) || 0,
    todayRefund: Number(item.todayRefund) || 0,
    transactionCount: Number(item.transactionCount) || 0,
  };
}

/**
 * 适配日结算报表（新增）
 */
export function adaptDailySettlementVO(data: unknown): DailySettlementVO {
  const defaultValue: DailySettlementVO = {
    date: new Date().toISOString().split('T')[0],
    cashierName: '',
    totalCharges: 0,
    totalAmount: 0,
    paymentBreakdown: {},
    refunds: { count: 0, amount: 0 },
    netCollection: 0,
  };

  if (!data || typeof data !== 'object') {
    logger.warn('日结算报表数据格式错误:', data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;
  const totalAmount = Number(item.totalAmount) || 0;
  const refundAmount = Number((item.refunds as Record<string, unknown>)?.amount) || 0;

  // 适配支付方式分解
  const paymentBreakdown: DailySettlementVO['paymentBreakdown'] = {};
  const rawBreakdown = item.paymentBreakdown as Record<string, unknown> | undefined;
  if (rawBreakdown && typeof rawBreakdown === 'object') {
    Object.entries(rawBreakdown).forEach(([key, value]) => {
      if (value && typeof value === 'object') {
        const breakdown = value as Record<string, unknown>;
        paymentBreakdown[key] = {
          count: Number(breakdown.count) || 0,
          amount: Number(breakdown.amount) || 0,
        };
      }
    });
  }

  return {
    date: String(item.date || defaultValue.date),
    cashierName: item.cashierName ? String(item.cashierName) : undefined,
    totalCharges: Number(item.totalCharges) || 0,
    totalAmount,
    paymentBreakdown,
    refunds: item.refunds ? {
      count: Number((item.refunds as Record<string, unknown>).count) || 0,
      amount: refundAmount,
    } : { count: 0, amount: 0 },
    netCollection: Number(item.netCollection) || totalAmount - refundAmount,
  };
}

/**
 * 适配收费单详情（新增）
 */
export function adaptChargeDetailVO(data: unknown): ChargeDetailVO {
  const defaultValue: ChargeDetailVO = {
    id: 0,
    chargeNo: '',
    registrationId: 0,
    patientId: 0,
    patientName: '未知患者',
    gender: 1,
    age: 0,
    deptName: '',
    doctorName: '',
    items: [],
    totalAmount: 0,
    discountAmount: 0,
    payableAmount: 0,
    status: 0,
    statusDesc: '待支付',
    createdAt: new Date().toISOString(),
  };

  if (!data || typeof data !== 'object') {
    logger.warn('收费单详情数据格式错误:', data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;
  const totalAmount = Number(item.totalAmount) || 0;
  const discountAmount = Number(item.discountAmount) || 0;

  return {
    id: Number(item.id) || defaultValue.id,
    chargeNo: String(item.chargeNo || item.billNo || ''),
    registrationId: Number(item.registrationId) || defaultValue.registrationId,
    patientId: Number(item.patientId) || defaultValue.patientId,
    patientName: String(item.patientName || defaultValue.patientName),
    gender: Number(item.gender) ?? defaultValue.gender,
    age: Number(item.age) ?? defaultValue.age,
    phone: item.phone ? String(item.phone) : undefined,
    deptName: String(item.deptName || ''),
    doctorName: String(item.doctorName || ''),
    items: adaptChargeItemList(item.items),
    totalAmount,
    discountAmount,
    payableAmount: Number(item.payableAmount) || totalAmount - discountAmount,
    status: Number(item.status) || defaultValue.status,
    statusDesc: String(item.statusDesc || defaultValue.statusDesc),
    payMethod: item.payMethod ? Number(item.payMethod) : undefined,
    payMethodDesc: item.payMethodDesc ? String(item.payMethodDesc) : undefined,
    receiptNo: item.receiptNo ? String(item.receiptNo) : undefined,
    createdAt: String(item.createdAt || defaultValue.createdAt),
    payTime: item.payTime ? String(item.payTime) : undefined,
    cashierName: item.cashierName ? String(item.cashierName) : undefined,
    remark: item.remark ? String(item.remark) : undefined,
  };
}
