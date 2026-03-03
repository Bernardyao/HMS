import { request, requestAdapt, requestContract } from '@/shared/api/request';
import { BackendChargePageSchema } from './schemas';
import type { PaymentRequestDTO, RefundRequestDTO } from './schemas';
import {
  adaptPendingChargeList,
  adaptPendingChargeVO,
  adaptPaymentResultVO,
  adaptCashierStatsVO,
  adaptDailySettlementVO,
} from './adapters';

const API_BASE = '/api';

/**
 * 查询待收费账单列表
 * GET /api/cashier/charges?status=0
 * 
 * 修复说明：后端路径为 /charges 非 /bills，使用查询参数 status=0 筛选待收费
 */
export const getPendingBills = async () => {
  return requestAdapt(
    {
      url: `${API_BASE}/cashier/charges`,
      params: { status: 0 },
      context: 'cashier.getPendingBills',
    },
    adaptPendingChargeList
  );
};

/**
 * 查询账单详情
 * GET /api/cashier/charges/{id}
 * 
 * 修复说明：后端路径为 /charges 非 /bills
 */
export const getBillDetail = async (id: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/cashier/charges/${id}`,
      context: 'cashier.getBillDetail',
    },
    adaptPendingChargeVO
  );
};

/**
 * 支付账单
 * POST /api/cashier/charges/{id}/pay
 * 
 * 修复说明：后端路径为 /charges 非 /bills
 */
export const payBill = async (id: number, data: PaymentRequestDTO) => {
  return requestAdapt(
    {
      method: 'POST',
      url: `${API_BASE}/cashier/charges/${id}/pay`,
      data,
      context: 'cashier.payBill',
    },
    adaptPaymentResultVO
  );
};

/**
 * 退费
 * POST /api/cashier/charges/{id}/refund
 * 
 * 修复说明：后端路径为 /charges 非 /bills
 */
export const refundBill = async (id: number, data: RefundRequestDTO) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/cashier/charges/${id}/refund`,
    data,
    context: 'cashier.refundBill',
  });
};

/**
 * 查询收费统计
 * GET /api/cashier/charges/statistics/daily
 * 
 * 修复说明：后端路径为 /charges/statistics/daily 非 /stats/today
 */
export const getCashierStats = async (date?: string) => {
  return requestAdapt(
    {
      url: `${API_BASE}/cashier/charges/statistics/daily`,
      params: date ? { date } : undefined,
      context: 'cashier.getCashierStats',
    },
    adaptCashierStatsVO
  );
};

/**
 * 创建收费单（新增）
 * POST /api/cashier/charges
 * 
 * 后端支持，前端后续实现
 */
export const createCharge = async (data: {
  registrationId: number;
  prescriptionIds?: number[];
  chargeType: string;
}) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/cashier/charges`,
    data,
    context: 'cashier.createCharge',
  });
};

/**
 * 创建挂号收费单（新增）
 * POST /api/cashier/charges/registration/{registrationId}
 * 
 * 后端支持，前端后续实现
 */
export const createRegistrationCharge = async (
  registrationId: number
) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/cashier/charges/registration/${registrationId}`,
    context: 'cashier.createRegistrationCharge',
  });
};

/**
 * 检查挂号费支付状态（新增）
 * GET /api/cashier/charges/registration/{registrationId}/payment-status
 * 
 * 后端支持，前端后续实现
 */
export const checkRegistrationPaymentStatus = async (registrationId: number) => {
  return request<boolean | undefined>({
    url: `${API_BASE}/cashier/charges/registration/${registrationId}/payment-status`,
    context: 'cashier.checkRegistrationPaymentStatus',
  });
};

/**
 * 查询收费单列表（新增，带分页）
 * GET /api/cashier/charges
 * 
 * 支持多条件筛选：收费单号、患者ID、状态、日期范围
 */
export const getChargeList = async (
  page?: number,
  size?: number,
  params?: {
    status?: number;
    chargeNo?: string;
    patientId?: number;
    startDate?: string;
    endDate?: string;
  }
) => {
  const contract = await requestContract(
    {
      url: `${API_BASE}/cashier/charges`,
      params: {
        status: params?.status,
        chargeNo: params?.chargeNo,
        patientId: params?.patientId,
        startDate: params?.startDate,
        endDate: params?.endDate,
        page: page ?? 0,
        size: size ?? 20,
      },
      context: 'cashier.getChargeList',
    },
    BackendChargePageSchema
  );

  return {
    content: (contract.content || []).map(adaptPendingChargeVO),
    totalElements: contract.totalElements ?? 0,
    totalPages: contract.totalPages ?? 0,
    size: contract.size ?? 20,
    number: contract.number ?? 0,
  };
};

/**
 * 查询日结算报表（新增）
 * GET /api/cashier/charges/statistics/daily
 * 
 * 返回指定日期的结算报表，包含：
 * - 总收费笔数和金额
 * - 各支付方式的统计
 * - 退费统计
 * - 实收净额
 */
export const getDailySettlement = async (date?: string) => {
  return requestAdapt(
    {
      url: `${API_BASE}/cashier/charges/statistics/daily`,
      params: date ? { date } : undefined,
      context: 'cashier.getDailySettlement',
    },
    adaptDailySettlementVO
  );
};
