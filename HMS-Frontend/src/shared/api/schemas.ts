import { z } from 'zod';

/**
 * Zod Schema 定义
 * 作为前后端契约的运行时验证
 */

// 护士工作站挂号列表 VO
export const NurseRegistrationVOSchema = z.object({
  id: z.number(),
  regNo: z.string(),
  patientId: z.number(),
  patientName: z.string(),
  genderDesc: z.string(),
  age: z.number(),
  deptId: z.number(),
  deptName: z.string(),
  doctorId: z.number(),
  doctorName: z.string(),
  doctorTitle: z.string().optional(),
  status: z.number(),
  statusDesc: z.string(),
  visitType: z.number(),
  visitTypeDesc: z.string(),
  visitDate: z.string(),
  registrationFee: z.number(),
  queueNo: z.string(),
  hasMedicalRecord: z.boolean().optional(),
  idCard: z.string().optional(),
  phone: z.string().optional(),
});

// 挂号返回 VO
export const RegistrationVOSchema = z.object({
  id: z.number(),
  regNo: z.string(),
  patientId: z.number(),
  patientName: z.string(),
  deptId: z.number().optional(),
  deptName: z.string(),
  doctorId: z.number().optional(),
  doctorName: z.string(),
  status: z.number(),
  statusDesc: z.string(),
  visitDate: z.string(),
  registrationFee: z.number(),
  queueNo: z.string(),
  appointmentTime: z.string().optional(),
  createdAt: z.string().optional(),
});

// 患者搜索 VO
export const PatientSearchVOSchema = z.object({
  patientId: z.number(),
  patientNo: z.string(),
  name: z.string(),
  gender: z.number(),
  age: z.number(),
  phone: z.string(),
  idCard: z.string(),
});

// 导出类型（从 schema 推断）
export type NurseRegistrationVO = z.infer<typeof NurseRegistrationVOSchema>;
export type RegistrationVO = z.infer<typeof RegistrationVOSchema>;
export type PatientSearchVO = z.infer<typeof PatientSearchVOSchema>;
