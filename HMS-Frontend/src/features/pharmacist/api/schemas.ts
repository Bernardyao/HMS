import { z } from 'zod';

/**
 * 药师工作站 API Schema 定义
 */

// 待发药处方项
export const PrescriptionItemVOSchema = z.object({
  id: z.number(),
  medicineId: z.number(),
  medicineName: z.string(),
  specification: z.string(),
  unit: z.string(),
  unitPrice: z.number(),
  quantity: z.number(),
  totalPrice: z.number(),
  dosage: z.string(), // 用法用量
  stock: z.number(), // 当前库存
});

// 待发药处方
export const PendingPrescriptionVOSchema = z.object({
  id: z.number(),
  prescriptionNo: z.string(),
  registrationId: z.number(),
  patientId: z.number(),
  patientName: z.string(),
  gender: z.number(),
  age: z.number(),
  diagnosis: z.string(),
  doctorId: z.number(),
  doctorName: z.string(),
  deptName: z.string(),
  items: z.array(PrescriptionItemVOSchema),
  totalAmount: z.number(),
  status: z.number(), // 1=已提交, 2=已审核, 3=已缴费, 4=已发药
  statusDesc: z.string(),
  createdAt: z.string(),
  paidAt: z.string().optional(),
});

// 发药请求 DTO
export const DispenseRequestDTOSchema = z.object({
  prescriptionId: z.number(),
  items: z.array(z.object({
    itemId: z.number(),
    actualQuantity: z.number().positive(),
    batchNo: z.string().optional(), // 批次号
  })),
  remarks: z.string().optional(),
});

// 发药结果 VO
export const DispenseResultVOSchema = z.object({
  success: z.boolean(),
  prescriptionId: z.number(),
  dispensedAt: z.string(),
  pharmacistName: z.string(),
  items: z.array(z.object({
    itemId: z.number(),
    medicineName: z.string(),
    quantity: z.number(),
    batchNo: z.string().optional(),
  })),
});

// 库存药品 VO
export const MedicineInventoryVOSchema = z.object({
  id: z.number(),
  name: z.string(),
  specification: z.string(),
  unit: z.string(),
  manufacturer: z.string(),
  price: z.number(),
  stock: z.number(),
  stockThreshold: z.number(), // 库存预警阈值
  isLowStock: z.boolean(),
  expiryDate: z.string().optional(),
  location: z.string().optional(), // 存放位置
});

// 药品库存统计
export const MedicineStatsVOSchema = z.object({
  totalMedicines: z.number(),
  lowStockCount: z.number(),
  expiredCount: z.number(),
  nearExpiryCount: z.number(), // 即将过期（30天内）
});

// 导出类型
export type PrescriptionItemVO = z.infer<typeof PrescriptionItemVOSchema>;
export type PendingPrescriptionVO = z.infer<typeof PendingPrescriptionVOSchema>;
export type DispenseRequestDTO = z.infer<typeof DispenseRequestDTOSchema>;
export type DispenseResultVO = z.infer<typeof DispenseResultVOSchema>;
export type MedicineInventoryVO = z.infer<typeof MedicineInventoryVOSchema>;
export type MedicineStatsVO = z.infer<typeof MedicineStatsVOSchema>;
