/**
 * 医生工作站 Query Key 工厂
 * 按照 TanStack Query 最佳实践，集中管理 query keys
 */

export const doctorKeys = {
  // 根 key
  all: ['doctor'] as const,

  // 候诊列表
  waitingList: () => [...doctorKeys.all, 'waiting-list'] as const,
  waitingListWithFilter: (showAll: boolean) =>
    [...doctorKeys.waitingList(), { showAll }] as const,

  // 患者详情
  patient: () => [...doctorKeys.all, 'patient'] as const,
  patientDetail: (id: number) => [...doctorKeys.patient(), id] as const,

  // 病历
  medicalRecord: () => [...doctorKeys.all, 'medical-record'] as const,
  medicalRecordByRegistration: (registrationId: number) =>
    [...doctorKeys.medicalRecord(), 'by-registration', registrationId] as const,
  patientMedicalHistory: (patientId: number) =>
    [...doctorKeys.medicalRecord(), 'history', patientId] as const,

  // 处方
  prescription: () => [...doctorKeys.all, 'prescription'] as const,
  prescriptionByRegistration: (registrationId: number) =>
    [...doctorKeys.prescription(), 'by-registration', registrationId] as const,

  // 药品
  medicines: () => [...doctorKeys.all, 'medicines'] as const,
  medicinesWithKeyword: (keyword: string) =>
    [...doctorKeys.medicines(), { keyword }] as const,
};
