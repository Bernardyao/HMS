import { 
  NurseRegistrationVO, 
  RegistrationVO, 
  PatientSearchVO 
} from '@/shared/api/schemas';

// 从 schemas 重新导出类型
export type { NurseRegistrationVO, RegistrationVO, PatientSearchVO };

/**
 * 护士工作站查询 DTO
 */
export interface NurseWorkstationDTO {
  visitDate?: string;
  departmentId?: number;
  status?: number; // 0=待就诊, 1=已就诊, 2=已取消, 3=已退费, 4=已缴挂号费, 5=就诊中
  visitType?: number; // 1=初诊, 2=复诊, 3=急诊
  keyword?: string;
  [key: string]: unknown;
}

/**
 * 挂号请求 DTO
 * 与后端 RegistrationDTO 保持一致
 */
export interface RegistrationDTO {
  // 患者信息（新患者必填，老患者可选）
  patientName?: string;
  idCard?: string;
  gender?: number; // 0=女, 1=男, 2=未知
  age?: number;
  phone?: string;
  // 患者ID（老患者直接传ID）
  patientId?: number;
  // 挂号信息（必填）
  deptId: number;
  doctorId: number;
  regFee: number;
  // 就诊类型 1=初诊, 2=复诊, 3=急诊
  visitType?: number;
  // 支付信息（可选）
  paymentMethod?: number; // 1=现金, 2=银行卡, 3=微信, 4=支付宝, 5=医保
  transactionNo?: string;
}

/**
 * 创建挂号表单数据
 * 用于前端表单收集
 */
export interface RegistrationFormData {
  // 患者信息
  isNewPatient: boolean;
  patientId?: number;
  patientName: string;
  idCard: string;
  gender: number;
  age: number;
  phone: string;
  // 挂号信息
  deptId: number;
  doctorId: number;
  regFee: number;
  visitType: number;
  // 支付信息
  paymentMethod?: number;
}

/**
 * 挂号详情
 * 与 NurseRegistrationVO 兼容的详情类型
 */
export interface RegistrationDetail {
  id: number;
  regNo: string;
  patientId: number;
  patientName: string;
  gender?: number;
  genderDesc: string;
  age: number;
  phone?: string;
  idCard?: string;
  deptId: number;
  deptName: string;
  doctorId: number;
  doctorName: string;
  doctorTitle?: string;
  regFee?: number;
  registrationFee: number; // 标准字段名
  status: number;
  statusDesc: string;
  visitType: number;
  visitTypeDesc: string;
  visitDate: string; // 就诊日期
  queueNo: string;
  createTime?: string;
  updateTime?: string;
  hasMedicalRecord?: boolean;
  // 关联信息
  chargeStatus?: string;
  chargeNo?: string;
  // 支付信息
  paymentMethod?: number;
  paymentMethodDesc?: string;
  payTime?: string;
}
