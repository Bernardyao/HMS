import { request, requestAdapt } from '@/shared/api/request';
import { createLogger } from '@/shared/lib/logger';
import {
  adaptPendingPrescriptionList,
  adaptPendingPrescriptionVO,
  adaptMedicineInventoryList,
  adaptMedicineStatsVO,
} from './adapters';

const API_BASE = '/api';
const logger = createLogger('PharmacistAPI');

/**
 * 查询待发药处方列表
 * GET /api/pharmacist/prescriptions/pending
 */
export const getPendingPrescriptions = async (status?: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/pharmacist/prescriptions/pending`,
      params: status !== undefined ? { status } : undefined,
      context: 'pharmacist.getPendingPrescriptions',
    },
    adaptPendingPrescriptionList
  );
};

/**
 * 查询待审核处方列表（新增）
 * GET /api/pharmacist/prescriptions/pending-review
 */
export const getPendingReviewList = async () => {
  return requestAdapt(
    {
      url: `${API_BASE}/pharmacist/prescriptions/pending-review`,
      context: 'pharmacist.getPendingReviewList',
    },
    adaptPendingPrescriptionList
  );
};

/**
 * 查询处方详情
 * GET /api/pharmacist/prescriptions/{id}
 */
export const getPrescriptionDetail = async (id: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/common/prescriptions/${id}`,
      context: 'pharmacist.getPrescriptionDetail',
    },
    adaptPendingPrescriptionVO
  );
};

/**
 * 审核处方
 * POST /api/pharmacist/prescriptions/{id}/review
 * 
 * 修复说明：后端路径为 /review 非 /audit
 * 参数：reviewDoctorId（审核医生ID，可选）, remark（备注，可选）
 */
export const reviewPrescription = async (
  id: number, 
  approved: boolean, 
  reviewDoctorId?: number,
  remark?: string
) => {
  if (!approved) {
    throw new Error('后端暂不支持处方驳回');
  }
  return request({
    method: 'POST',
    url: `${API_BASE}/pharmacist/prescriptions/${id}/review`,
    params: { reviewDoctorId, remark },
    context: 'pharmacist.reviewPrescription',
  });
};

/**
 * 发药
 * POST /api/pharmacist/prescriptions/{id}/dispense
 */
export const dispenseMedicine = async (id: number) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/pharmacist/prescriptions/${id}/dispense`,
    context: 'pharmacist.dispenseMedicine',
  });
};

/**
 * 退药（新增）
 * POST /api/pharmacist/prescriptions/{id}/return
 * 
 * 后端支持，前端后续实现UI
 */
export const returnMedicine = async (id: number, reason: string) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/pharmacist/prescriptions/${id}/return`,
    params: { reason },
    context: 'pharmacist.returnMedicine',
  });
};

/**
 * 查询今日发药统计（新增）
 * GET /api/pharmacist/prescriptions/statistics/today
 * 
 * 后端支持，前端后续实现UI
 */
export const getTodayStatistics = async () => {
  return request({
    url: `${API_BASE}/pharmacist/prescriptions/statistics/today`,
    context: 'pharmacist.getTodayStatistics',
  });
};

/**
 * 查询药品库存列表
 * GET /api/pharmacist/medicines/inventory
 */
export const getMedicineInventory = async (keyword?: string, lowStockOnly?: boolean) => {
  return requestAdapt(
    {
      url: `${API_BASE}/common/medicines`,
      params: {
        keyword: keyword || undefined,
        stockStatus: lowStockOnly ? 'LOW' : undefined,
        page: 0,
        size: 200,
      },
      context: 'pharmacist.getMedicineInventory',
    },
    adaptMedicineInventoryList
  );
};

/**
 * 查询药品库存统计
 * GET /api/pharmacist/medicines/stats
 */
export const getMedicineStats = async () => {
  return requestAdapt(
    {
      url: `${API_BASE}/pharmacist/medicines/inventory-stats`,
      context: 'pharmacist.getMedicineStats',
    },
    adaptMedicineStatsVO
  );
};

/**
 * 更新药品库存
 * PUT /api/pharmacist/medicines/{id}/stock
 * 
 * 注意：后端路径确认正确
 */
export const updateMedicineStock = async (id: number, quantity: number, reason?: string) => {
  if (!reason) {
    throw new Error('更新库存必须填写原因');
  }
  return request({
    method: 'PUT',
    url: `${API_BASE}/pharmacist/medicines/${id}/stock`,
    params: { quantity, reason },
    context: 'pharmacist.updateMedicineStock',
  });
};

/**
 * @deprecated 请使用 reviewPrescription 替代
 * 保留旧函数以保持兼容性，内部调用新的 reviewPrescription
 */
export const auditPrescription = async (id: number, approved: boolean, remarks?: string) => {
  logger.warn('auditPrescription 已废弃，请使用 reviewPrescription');
  return reviewPrescription(id, approved, undefined, remarks);
};
