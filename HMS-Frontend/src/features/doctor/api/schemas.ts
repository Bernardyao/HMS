import { z } from 'zod';

/**
 * 医生工作站 API Schema 定义
 */

// 候诊列表 VO（与 RegistrationVO 类似）
export const WaitingRegistrationVOSchema = z.object({
  id: z.number(),
  regNo: z.string(),
  patientId: z.number(),
  patientName: z.string(),
  gender: z.number(), // 0=女, 1=男
  age: z.number(),
  deptId: z.number(),
  deptName: z.string(),
  doctorId: z.number(),
  doctorName: z.string(),
  status: z.number(), // 0=待就诊, 1=已就诊, 5=就诊中
  statusDesc: z.string(),
  visitDate: z.string(),
  queueNo: z.string(),
  registrationFee: z.number(),
  appointmentTime: z.string().optional(),
  createdAt: z.string().optional(),
});

// 患者详细信息 VO
export const PatientDetailVOSchema = z.object({
  patientId: z.number(),
  name: z.string(),
  gender: z.number(),
  genderDesc: z.string(),
  age: z.number(),
  phone: z.string(),
  idCard: z.string(),
  address: z.string().optional(),
  allergyHistory: z.string().optional(),
  medicalHistory: z.string().optional(),
});

// 病历 VO
export const MedicalRecordVOSchema = z.object({
  recordId: z.number(),
  registrationId: z.number(),
  patientId: z.number(),
  patientName: z.string(),
  chiefComplaint: z.string(), // 主诉
  presentIllness: z.string(), // 现病史
  pastHistory: z.string(),    // 既往史
  physicalExam: z.string(),   // 体格检查
  diagnosis: z.string(),      // 诊断
  treatment: z.string(),      // 治疗方案
  doctorId: z.number(),
  doctorName: z.string(),
  visitDate: z.string(),
  createdAt: z.string(),
});

// 处方药品项
export const PrescriptionItemDTOSchema = z.object({
  medicineId: z.number(),
  quantity: z.number().positive(),
  dosage: z.string().optional(), // 用法用量
});

// 处方 VO
export const PrescriptionVOSchema = z.object({
  id: z.number(),
  prescriptionNo: z.string(),
  registrationId: z.number(),
  patientId: z.number(),
  patientName: z.string(),
  diagnosis: z.string(),
  items: z.array(z.object({
    id: z.number(),
    medicineId: z.number(),
    medicineName: z.string(),
    specification: z.string(),
    unitPrice: z.number(),
    quantity: z.number(),
    totalPrice: z.number(),
    dosage: z.string(),
  })),
  totalAmount: z.number(),
  status: z.number(), // 0=草稿, 1=已提交, 2=已审核, 3=已缴费
  statusDesc: z.string(),
  createdAt: z.string(),
});

// 药品信息 VO
export const MedicineVOSchema = z.object({
  id: z.number(),
  name: z.string(),
  specification: z.string(),
  unit: z.string(),
  price: z.number(),
  stock: z.number(),
  usage: z.string().optional(),
});

// 导出类型
export type WaitingRegistrationVO = z.infer<typeof WaitingRegistrationVOSchema>;
export type PatientDetailVO = z.infer<typeof PatientDetailVOSchema>;
export type MedicalRecordVO = z.infer<typeof MedicalRecordVOSchema>;
export type PrescriptionItemDTO = z.infer<typeof PrescriptionItemDTOSchema>;
export type PrescriptionVO = z.infer<typeof PrescriptionVOSchema>;
export type MedicineVO = z.infer<typeof MedicineVOSchema>;
