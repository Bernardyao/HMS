import { createLogger } from '@/shared/lib/logger';
import { NurseRegistrationVO, RegistrationVO, PatientSearchVO } from './schemas';
import type { RegistrationDetail } from '@/features/nurse/types';

const logger = createLogger('SharedAdapter');

/**
 * 后端字段 → 前端字段 映射
 * 解决前后端字段命名不一致问题
 * 
 * 支持的字段映射：
 * - id / registrationId → id
 * - genderDesc / patientGender → genderDesc
 * - age / patientAge → age
 * - deptId / departmentId → deptId
 * - deptName / departmentName → deptName
 * - statusDesc / statusName → statusDesc
 * - visitTypeDesc / visitTypeName → visitTypeDesc
 */

/**
 * 适配单条 NurseRegistrationVO
 */
export function adaptNurseRegistrationVO(data: unknown): NurseRegistrationVO {
  const backend = data as Record<string, unknown>;
  // 性别转换：number → string
  let genderDesc: string;
  if (typeof backend.genderDesc === 'string') {
    genderDesc = backend.genderDesc;
  } else if (typeof backend.patientGender === 'number') {
    genderDesc = backend.patientGender === 1 ? '男' : backend.patientGender === 0 ? '女' : '未知';
  } else {
    genderDesc = '未知';
  }

  return {
    id: ((backend.id ?? backend.registrationId) as number | undefined) ?? 0,
    regNo: (backend.regNo as string | undefined) ?? '',
    patientId: (backend.patientId as number | undefined) ?? 0,
    patientName: (backend.patientName as string | undefined) ?? '',
    genderDesc,
    age: ((backend.age ?? backend.patientAge) as number | undefined) ?? 0,
    deptId: ((backend.deptId ?? backend.departmentId) as number | undefined) ?? 0,
    deptName: ((backend.deptName ?? backend.departmentName) as string | undefined) ?? '',
    doctorId: (backend.doctorId as number | undefined) ?? 0,
    doctorName: (backend.doctorName as string | undefined) ?? '',
    doctorTitle: backend.doctorTitle as string | undefined,
    status: (backend.status as number | undefined) ?? 0,
    statusDesc: ((backend.statusDesc ?? backend.statusName) as string | undefined) ?? '',
    visitType: (backend.visitType as number | undefined) ?? 1,
    visitTypeDesc: ((backend.visitTypeDesc ?? backend.visitTypeName) as string | undefined) ?? '',
    visitDate: (backend.visitDate as string | undefined) ?? '',
    registrationFee: (backend.registrationFee as number | undefined) ?? 0,
    queueNo: (backend.queueNo as string | undefined) ?? '',
    hasMedicalRecord: backend.hasMedicalRecord as boolean | undefined,
    idCard: backend.idCard as string | undefined,
    phone: backend.phone as string | undefined,
  };
}

/**
 * 适配 NurseRegistrationVO 数组
 */
export function adaptNurseRegistrationList(list: unknown): NurseRegistrationVO[] {
  if (!Array.isArray(list)) {
    logger.warn('收到非数组数据:', typeof list, list);
    return [];
  }
  if (list.length === 0) {
    return [];
  }
  return list.map((item, index) => {
    try {
      return adaptNurseRegistrationVO(item as Record<string, unknown>);
    } catch (error) {
      logger.error(`第 ${index} 项适配失败:`, error);
      throw error;
    }
  });
}

/**
 * 适配单条 RegistrationVO
 */
export function adaptRegistrationVO(data: unknown): RegistrationVO {
  const backend = data as Record<string, unknown>;
  return {
    id: ((backend.id ?? backend.registrationId) as number | undefined) ?? 0,
    regNo: (backend.regNo as string | undefined) ?? '',
    patientId: (backend.patientId as number | undefined) ?? 0,
    patientName: (backend.patientName as string | undefined) ?? '',
    deptId: ((backend.deptId ?? backend.departmentId) as number | undefined),
    deptName: ((backend.deptName ?? backend.departmentName) as string | undefined) ?? '',
    doctorId: (backend.doctorId as number | undefined),
    doctorName: (backend.doctorName as string | undefined) ?? '',
    status: (backend.status as number | undefined) ?? 0,
    statusDesc: ((backend.statusDesc ?? backend.statusName) as string | undefined) ?? '',
    visitDate: (backend.visitDate as string | undefined) ?? '',
    registrationFee: (backend.registrationFee as number | undefined) ?? 0,
    queueNo: (backend.queueNo as string | undefined) ?? '',
    appointmentTime: backend.appointmentTime as string | undefined,
    createdAt: backend.createdAt as string | undefined,
  };
}

/**
 * 适配 RegistrationVO 数组
 */
export function adaptRegistrationList(list: unknown): RegistrationVO[] {
  if (!Array.isArray(list)) {
    logger.warn('收到非数组数据:', typeof list, list);
    return [];
  }
  return list.map(item => adaptRegistrationVO(item as Record<string, unknown>));
}

/**
 * 适配单条 PatientSearchVO
 * 此类型后端字段与前端一致，无需映射
 */
export function adaptPatientSearchVO(data: unknown): PatientSearchVO {
  const backend = data as Record<string, unknown>;
  return {
    patientId: backend.patientId as number,
    patientNo: backend.patientNo as string,
    name: backend.name as string,
    gender: backend.gender as number,
    age: backend.age as number,
    phone: backend.phone as string,
    idCard: backend.idCard as string,
  };
}

/**
 * 适配 PatientSearchVO 数组
 */
export function adaptPatientSearchList(list: unknown): PatientSearchVO[] {
  if (!Array.isArray(list)) {
    logger.warn('收到非数组数据:', typeof list, list);
    return [];
  }
  return list.map(item => adaptPatientSearchVO(item as Record<string, unknown>));
}

/**
 * 适配挂号详情 RegistrationDetail（新增）
 * 
 * 比 RegistrationVO 包含更多字段：
 * - 患者完整信息（phone, idCard）
 * - 支付信息（paymentMethod, payTime）
 * - 收费单信息（chargeStatus, chargeNo）
 * - 时间信息（createTime, updateTime）
 */
export function adaptRegistrationDetail(data: unknown): RegistrationDetail {
  const backend = data as Record<string, unknown>;
  
  // 性别描述转换
  let genderDesc: string;
  if (typeof backend.genderDesc === 'string') {
    genderDesc = backend.genderDesc;
  } else if (typeof backend.gender === 'number') {
    genderDesc = backend.gender === 1 ? '男' : backend.gender === 0 ? '女' : '未知';
  } else {
    genderDesc = '未知';
  }
  
  // 就诊类型描述
  const visitTypeMap: Record<number, string> = {
    1: '初诊',
    2: '复诊',
    3: '急诊',
  };
  const visitType = (backend.visitType as number) ?? 1;
  const visitTypeDesc = visitTypeMap[visitType] ?? '初诊';
  
  // 支付方式描述
  const paymentMethodMap: Record<number, string> = {
    1: '现金',
    2: '银行卡',
    3: '微信',
    4: '支付宝',
    5: '医保',
  };
  const paymentMethod = backend.paymentMethod as number | undefined;
  const paymentMethodDesc = paymentMethod ? paymentMethodMap[paymentMethod] : undefined;
  
  return {
    id: ((backend.id ?? backend.registrationId) as number | undefined) ?? 0,
    regNo: (backend.regNo as string | undefined) ?? '',
    patientId: (backend.patientId as number | undefined) ?? 0,
    patientName: (backend.patientName as string | undefined) ?? '',
    gender: (backend.gender as number | undefined) ?? 2,
    genderDesc,
    age: (backend.age as number | undefined) ?? 0,
    phone: (backend.phone as string | undefined) ?? '',
    idCard: (backend.idCard as string | undefined) ?? '',
    deptId: ((backend.deptId ?? backend.departmentId) as number | undefined) ?? 0,
    deptName: ((backend.deptName ?? backend.departmentName) as string | undefined) ?? '',
    doctorId: (backend.doctorId as number | undefined) ?? 0,
    doctorName: (backend.doctorName as string | undefined) ?? '',
    status: (backend.status as number | undefined) ?? 0,
    statusDesc: ((backend.statusDesc ?? backend.statusName) as string | undefined) ?? '',
    visitType,
    visitTypeDesc,
    visitDate: (backend.visitDate ?? backend.scheduledDate) as string | undefined ?? '',
    queueNo: (backend.queueNo as string | undefined) ?? '',
    createTime: (backend.createdAt ?? backend.createTime) as string | undefined ?? '',
    updateTime: (backend.updatedAt ?? backend.updateTime) as string | undefined ?? '',
    // 费用信息（同时提供两种字段名以兼容不同接口）
    regFee: (backend.registrationFee ?? backend.regFee) as number | undefined ?? 0,
    registrationFee: (backend.registrationFee ?? backend.regFee) as number | undefined ?? 0,
    // 支付信息
    paymentMethod,
    paymentMethodDesc,
    payTime: (backend.payTime ?? backend.paymentTime) as string | undefined,
    // 收费单信息
    chargeStatus: backend.chargeStatus as string | undefined,
    chargeNo: backend.chargeNo as string | undefined,
  };
}
