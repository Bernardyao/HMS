import { createLogger } from '@/shared/lib/logger';
import type {
  PendingPrescriptionVO,
  PrescriptionItemVO,
  MedicineInventoryVO,
  MedicineStatsVO,
} from './schemas';

const logger = createLogger('PharmacistAdapter');

/**
 * 适配待发药处方列表
 */
export function adaptPendingPrescriptionList(data: unknown): PendingPrescriptionVO[] {
  if (!Array.isArray(data)) {
    logger.warn('收到非数组数据:', typeof data, data);
    return [];
  }

  return data.map((item, index) => adaptPendingPrescriptionVO(item, index));
}

/**
 * 适配单个待发药处方
 */
export function adaptPendingPrescriptionVO(data: unknown, index?: number): PendingPrescriptionVO {
  const defaultValue: PendingPrescriptionVO = {
    id: 0,
    prescriptionNo: '',
    registrationId: 0,
    patientId: 0,
    patientName: '未知患者',
    gender: 1,
    age: 0,
    diagnosis: '',
    doctorId: 0,
    doctorName: '未知医生',
    deptName: '',
    items: [],
    totalAmount: 0,
    status: 1,
    statusDesc: '待处理',
    createdAt: new Date().toISOString(),
  };

  if (!data || typeof data !== 'object') {
    logger.warn(`处方数据格式错误[${index}]:`, data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;
  const gender = Number(item.gender);
  const age = Number(item.age);

  return {
    id: Number(item.id ?? item.mainId) || defaultValue.id,
    prescriptionNo: String(item.prescriptionNo || ''),
    registrationId: Number(item.registrationId ?? item.recordId) || defaultValue.registrationId,
    patientId: Number(item.patientId) || defaultValue.patientId,
    patientName: String(item.patientName || defaultValue.patientName),
    gender: Number.isFinite(gender) ? gender : defaultValue.gender,
    age: Number.isFinite(age) ? age : defaultValue.age,
    diagnosis: String(item.diagnosis || ''),
    doctorId: Number(item.doctorId) || defaultValue.doctorId,
    doctorName: String(item.doctorName || defaultValue.doctorName),
    deptName: String(item.deptName || ''),
    items: adaptPrescriptionItemList((item.items ?? item.details) as unknown),
    totalAmount: Number(item.totalAmount) || 0,
    status: Number(item.status) || defaultValue.status,
    statusDesc: String(item.statusDesc || defaultValue.statusDesc),
    createdAt: String(item.createdAt || defaultValue.createdAt),
    paidAt: item.paidAt ? String(item.paidAt) : undefined,
  };
}

/**
 * 适配处方药品项列表
 */
export function adaptPrescriptionItemList(data: unknown): PrescriptionItemVO[] {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item, index) => adaptPrescriptionItemVO(item, index));
}

/**
 * 适配单个处方药品项
 */
export function adaptPrescriptionItemVO(data: unknown, index?: number): PrescriptionItemVO {
  const defaultValue: PrescriptionItemVO = {
    id: 0,
    medicineId: 0,
    medicineName: '未知药品',
    specification: '',
    unit: '',
    unitPrice: 0,
    quantity: 0,
    totalPrice: 0,
    dosage: '',
    stock: 0,
  };

  if (!data || typeof data !== 'object') {
    logger.warn(`药品项数据格式错误[${index}]:`, data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;

  return {
    id: Number(item.id ?? item.mainId) || defaultValue.id,
    medicineId: Number(item.medicineId) || defaultValue.medicineId,
    medicineName: String(item.medicineName || defaultValue.medicineName),
    specification: String(item.specification || ''),
    unit: String(item.unit || ''),
    unitPrice: Number(item.unitPrice) || 0,
    quantity: Number(item.quantity) || 0,
    totalPrice: Number(item.totalPrice ?? item.subtotal) || Number(item.unitPrice) * Number(item.quantity) || 0,
    dosage: String(item.dosage || ''),
    stock: Number(item.stock ?? item.stockQuantity) || 0,
  };
}

/**
 * 适配药品库存列表
 */
export function adaptMedicineInventoryList(data: unknown): MedicineInventoryVO[] {
  const items = Array.isArray(data)
    ? data
    : (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).content))
      ? ((data as Record<string, unknown>).content as unknown[])
      : null;

  if (!items) {
    logger.warn('收到非数组数据:', typeof data, data);
    return [];
  }

  return items.map((item, index) => adaptMedicineInventoryVO(item, index));
}

/**
 * 适配单个药品库存
 */
export function adaptMedicineInventoryVO(data: unknown, index?: number): MedicineInventoryVO {
  const defaultValue: MedicineInventoryVO = {
    id: 0,
    name: '未知药品',
    specification: '',
    unit: '',
    manufacturer: '',
    price: 0,
    stock: 0,
    stockThreshold: 10,
    isLowStock: false,
  };

  if (!data || typeof data !== 'object') {
    logger.warn(`库存数据格式错误[${index}]:`, data);
    return defaultValue;
  }

  const item = data as Record<string, unknown>;
  const stock = Number(item.stock ?? item.stockQuantity) || 0;
  const threshold = Number(item.stockThreshold ?? item.minStock) || 10;
  const stockStatus = String(item.stockStatus || '');

  return {
    id: Number(item.id ?? item.mainId) || defaultValue.id,
    name: String(item.name || item.medicineName || defaultValue.name),
    specification: String(item.specification || ''),
    unit: String(item.unit || ''),
    manufacturer: String(item.manufacturer || ''),
    price: Number(item.price ?? item.retailPrice) || 0,
    stock,
    stockThreshold: threshold,
    isLowStock: stockStatus === 'LOW_STOCK' || stock <= threshold,
    expiryDate: item.expiryDate ? String(item.expiryDate) : undefined,
    location: String(item.location || ''),
  };
}

/**
 * 适配药品库存统计
 */
export function adaptMedicineStatsVO(data: unknown): MedicineStatsVO {
  const defaultValue: MedicineStatsVO = {
    totalMedicines: 0,
    lowStockCount: 0,
    expiredCount: 0,
    nearExpiryCount: 0,
  };

  if (!data || typeof data !== 'object') {
    return defaultValue;
  }

  const item = data as Record<string, unknown>;

  return {
    totalMedicines: Number(item.totalMedicines) || 0,
    lowStockCount: Number(item.lowStockCount ?? item.lowStock) || 0,
    expiredCount: Number(item.expiredCount) || 0,
    nearExpiryCount: Number(item.nearExpiryCount) || 0,
  };
}
