import { z } from 'zod';
import { pageSchema } from '@/shared/api/contract';

/**
 * 收费员工作站 API Schema 定义
 */

// 收费项目
export const ChargeItemVOSchema = z.object({
  id: z.number(),
  itemType: z.enum(['REGISTRATION', 'PRESCRIPTION', 'EXAMINATION', 'TREATMENT']),
  itemTypeDesc: z.string(),
  itemName: z.string(),
  quantity: z.number(),
  unitPrice: z.number(),
  totalPrice: z.number(),
});

// 待收费账单
export const PendingChargeVOSchema = z.object({
  id: z.number(),
  billNo: z.string(),
  registrationId: z.number(),
  patientId: z.number(),
  patientName: z.string(),
  gender: z.number(),
  age: z.number(),
  deptName: z.string(),
  doctorName: z.string(),
  items: z.array(ChargeItemVOSchema),
  totalAmount: z.number(),
  discountAmount: z.number().default(0),
  payableAmount: z.number(),
  status: z.number(), // 0=待收费, 1=已收费, 2=已退费
  statusDesc: z.string(),
  createdAt: z.string(),
  payTime: z.string().optional(),
  payMethod: z.number().optional(), // 1=现金, 2=医保, 3=银行卡, 4=微信, 5=支付宝
  payMethodDesc: z.string().optional(),
});

// 支付请求 DTO
export const PaymentRequestDTOSchema = z.object({
  billId: z.number(),
  payMethod: z.number(),
  amount: z.number().positive(),
  remark: z.string().optional(),
});

// 支付结果 VO
export const PaymentResultVOSchema = z.object({
  success: z.boolean(),
  billId: z.number(),
  receiptNo: z.string(),
  paidAmount: z.number(),
  payMethod: z.number(),
  payMethodDesc: z.string(),
  paidAt: z.string(),
  cashierName: z.string(),
});

// 退费请求 DTO
export const RefundRequestDTOSchema = z.object({
  refundReason: z.string().min(1),
});

// 收费统计 VO
export const CashierStatsVOSchema = z.object({
  pendingCount: z.number(),
  todayIncome: z.number(),
  todayRefund: z.number(),
  transactionCount: z.number(),
});

// 支付方式分解
export const PaymentBreakdownVOSchema = z.object({
  count: z.number(),
  amount: z.number(),
});

// 退费统计
export const RefundStatsVOSchema = z.object({
  count: z.number(),
  amount: z.number(),
});

// 日结算报表 VO (新增)
export const DailySettlementVOSchema = z.object({
  date: z.string(),
  cashierName: z.string().optional(),
  totalCharges: z.number(),
  totalAmount: z.number(),
  paymentBreakdown: z.record(z.string(), PaymentBreakdownVOSchema).default({}),
  refunds: RefundStatsVOSchema.optional(),
  netCollection: z.number(),
});

// 收费单详情 VO (新增)
export const ChargeDetailVOSchema = z.object({
  id: z.number(),
  chargeNo: z.string(),
  registrationId: z.number(),
  patientId: z.number(),
  patientName: z.string(),
  gender: z.number(),
  age: z.number(),
  phone: z.string().optional(),
  deptName: z.string(),
  doctorName: z.string(),
  items: z.array(ChargeItemVOSchema),
  totalAmount: z.number(),
  discountAmount: z.number().default(0),
  payableAmount: z.number(),
  status: z.number(), // 0=未支付, 1=已支付, 2=已退费
  statusDesc: z.string(),
  payMethod: z.number().optional(),
  payMethodDesc: z.string().optional(),
  receiptNo: z.string().optional(),
  createdAt: z.string(),
  payTime: z.string().optional(),
  cashierName: z.string().optional(),
  remark: z.string().optional(),
});

// 创建收费单 DTO (新增)
export const CreateChargeDTOSchema = z.object({
  registrationId: z.number(),
  prescriptionIds: z.array(z.number()).optional(),
  chargeType: z.enum(['REGISTRATION', 'PRESCRIPTION', 'COMBINED']),
  items: z.array(z.object({
    itemType: z.string(),
    itemName: z.string(),
    quantity: z.number(),
    unitPrice: z.number(),
  })).optional(),
});

// 导出类型
export type ChargeItemVO = z.infer<typeof ChargeItemVOSchema>;
export type PendingChargeVO = z.infer<typeof PendingChargeVOSchema>;
export type PaymentRequestDTO = z.infer<typeof PaymentRequestDTOSchema>;
export type PaymentResultVO = z.infer<typeof PaymentResultVOSchema>;
export type RefundRequestDTO = z.infer<typeof RefundRequestDTOSchema>;
export type CashierStatsVO = z.infer<typeof CashierStatsVOSchema>;
export type PaymentBreakdownVO = z.infer<typeof PaymentBreakdownVOSchema>;
export type RefundStatsVO = z.infer<typeof RefundStatsVOSchema>;
export type DailySettlementVO = z.infer<typeof DailySettlementVOSchema>;
export type ChargeDetailVO = z.infer<typeof ChargeDetailVOSchema>;
export type CreateChargeDTO = z.infer<typeof CreateChargeDTOSchema>;

export const BackendChargeVOSchema = z.object({
  id: z.number(),
  chargeNo: z.string().optional(),
  patientId: z.number().optional(),
  patientName: z.string().optional(),
  status: z.number().optional(),
  statusDesc: z.string().optional(),
  createdAt: z.string().optional(),
  details: z.array(z.unknown()).optional(),
});

export const BackendChargePageSchema = pageSchema(BackendChargeVOSchema);
