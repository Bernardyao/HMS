import { createLogger } from '@/shared/lib/logger';
import {
  WaitingRegistrationVO,
  PatientDetailVO,
  MedicalRecordVO,
  PrescriptionVO,
  MedicineVO,
} from './schemas';

const logger = createLogger('DoctorAdapter');

/**
 * 医生工作站 API 字段适配器
 */

// 适配候诊列表
export function adaptWaitingRegistrationVO(data: unknown): WaitingRegistrationVO {
  const backend = data as Record<string, unknown>;
  return {
    id: ((backend.id ?? backend.registrationId) as number | undefined) ?? 0,
    regNo: (backend.regNo as string | undefined) ?? '',
    patientId: (backend.patientId as number | undefined) ?? 0,
    patientName: (backend.patientName as string | undefined) ?? '',
    gender: (backend.gender as number | undefined) ?? 0,
    age: (backend.age as number | undefined) ?? 0,
    deptId: (backend.deptId as number | undefined) ?? 0,
    deptName: ((backend.deptName ?? backend.departmentName) as string | undefined) ?? '',
    doctorId: (backend.doctorId as number | undefined) ?? 0,
    doctorName: (backend.doctorName as string | undefined) ?? '',
    status: (backend.status as number | undefined) ?? 0,
    statusDesc: ((backend.statusDesc ?? backend.statusName) as string | undefined) ?? '',
    visitDate: (backend.visitDate as string | undefined) ?? '',
    queueNo: (backend.queueNo as string | undefined) ?? '',
    registrationFee: (backend.registrationFee as number | undefined) ?? 0,
    appointmentTime: backend.appointmentTime as string | undefined,
    createdAt: backend.createdAt as string | undefined,
  };
}

export function adaptWaitingRegistrationList(list: unknown): WaitingRegistrationVO[] {
  if (!Array.isArray(list)) {
    logger.warn('收到非数组数据:', typeof list, list);
    return [];
  }
  return list.map(adaptWaitingRegistrationVO);
}

// 适配患者详情
export function adaptPatientDetailVO(data: unknown): PatientDetailVO {
  const backend = data as Record<string, unknown>;
  return {
    patientId: (backend.patientId as number | undefined) ?? 0,
    name: (backend.name as string | undefined) ?? '',
    gender: (backend.gender as number | undefined) ?? 0,
    genderDesc: ((backend.genderDesc ?? backend.genderText) as string | undefined) ?? '',
    age: (backend.age as number | undefined) ?? 0,
    phone: (backend.phone as string | undefined) ?? '',
    idCard: (backend.idCard as string | undefined) ?? '',
    address: backend.address as string | undefined,
    allergyHistory: (backend.allergyHistory ?? backend.allergy) as string | undefined,
    medicalHistory: (backend.medicalHistory ?? backend.medicalHistory) as string | undefined,
  };
}

// 适配病历
export function adaptMedicalRecordVO(data: unknown): MedicalRecordVO {
  const backend = data as Record<string, unknown>;
  return {
    recordId: ((backend.recordId ?? backend.id) as number | undefined) ?? 0,
    registrationId: (backend.registrationId as number | undefined) ?? 0,
    patientId: (backend.patientId as number | undefined) ?? 0,
    patientName: (backend.patientName as string | undefined) ?? '',
    chiefComplaint: (backend.chiefComplaint as string | undefined) ?? '',
    presentIllness: ((backend.presentIllness ?? backend.presentIllnessHistory) as string | undefined) ?? '',
    pastHistory: (backend.pastHistory ?? backend.pastMedicalHistory) as string | undefined ?? '',
    physicalExam: (backend.physicalExam ?? backend.physicalExamination) as string | undefined ?? '',
    diagnosis: (backend.diagnosis as string | undefined) ?? '',
    treatment: (backend.treatment ?? backend.treatmentPlan) as string | undefined ?? '',
    doctorId: (backend.doctorId as number | undefined) ?? 0,
    doctorName: (backend.doctorName as string | undefined) ?? '',
    visitDate: (backend.visitDate as string | undefined) ?? '',
    createdAt: (backend.createdAt as string | undefined) ?? '',
  };
}

// 适配处方
export function adaptPrescriptionVO(data: unknown): PrescriptionVO {
  const backend = data as Record<string, unknown>;
  return {
    id: ((backend.id ?? backend.prescriptionId) as number | undefined) ?? 0,
    prescriptionNo: (backend.prescriptionNo as string | undefined) ?? '',
    registrationId: (backend.registrationId as number | undefined) ?? 0,
    patientId: (backend.patientId as number | undefined) ?? 0,
    patientName: (backend.patientName as string | undefined) ?? '',
    diagnosis: (backend.diagnosis as string | undefined) ?? '',
    items: Array.isArray(backend.items)
      ? backend.items.map((item: unknown) => {
          const i = item as Record<string, unknown>;
          return {
            id: (i.id as number | undefined) ?? 0,
            medicineId: (i.medicineId as number | undefined) ?? 0,
            medicineName: ((i.medicineName ?? i.name) as string | undefined) ?? '',
            specification: (i.specification as string | undefined) ?? '',
            unitPrice: (i.unitPrice as number | undefined) ?? 0,
            quantity: (i.quantity as number | undefined) ?? 0,
            totalPrice: (i.totalPrice as number | undefined) ?? 0,
            dosage: (i.dosage as string | undefined) ?? '',
          };
        })
      : [],
    totalAmount: (backend.totalAmount as number | undefined) ?? 0,
    status: (backend.status as number | undefined) ?? 0,
    statusDesc: ((backend.statusDesc ?? backend.statusName) as string | undefined) ?? '',
    createdAt: (backend.createdAt as string | undefined) ?? '',
  };
}

// 适配药品
export function adaptMedicineVO(data: unknown): MedicineVO {
  const backend = data as Record<string, unknown>;
  return {
    id: ((backend.id ?? backend.mainId) as number | undefined) ?? 0,
    name: (backend.name as string | undefined) ?? '',
    specification: (backend.specification as string | undefined) ?? '',
    unit: (backend.unit as string | undefined) ?? '',
    price: Number((backend.price ?? backend.retailPrice) as number | string | undefined) || 0,
    stock: Number((backend.stock ?? backend.stockQuantity) as number | string | undefined) || 0,
    usage: backend.usage as string | undefined,
  };
}

export function adaptMedicineList(list: unknown): MedicineVO[] {
  const items = Array.isArray(list)
    ? list
    : (list && typeof list === 'object' && Array.isArray((list as Record<string, unknown>).content))
      ? ((list as Record<string, unknown>).content as unknown[])
      : null;

  if (!items) {
    logger.warn('收到非数组数据:', typeof list, list);
    return [];
  }

  return items.map(adaptMedicineVO);
}
