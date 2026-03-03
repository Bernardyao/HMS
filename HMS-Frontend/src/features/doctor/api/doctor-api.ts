import { request, requestAdapt, requestContract } from '@/shared/api/request';
import {
  PrescriptionVOSchema,
  MedicalRecordVOSchema,
  type PrescriptionItemDTO,
} from './schemas';
import {
  adaptWaitingRegistrationList,
  adaptPatientDetailVO,
  adaptMedicineList,
  adaptMedicalRecordVO,
} from './adapters';

const API_BASE = '/api';

/**
 * 查询今日候诊列表
 * GET /api/doctor/waiting-list?showAll=false
 */
export const getWaitingList = async (showAll: boolean = false) => {
  return requestAdapt(
    {
      url: `${API_BASE}/doctor/waiting-list`,
      params: { showAll },
      context: 'doctor.getWaitingList',
    },
    adaptWaitingRegistrationList
  );
};

/**
 * 更新就诊状态（接诊/完成就诊）
 * PUT /api/doctor/registrations/{id}/status?status=1
 * status: 0=待就诊, 1=已就诊, 5=就诊中
 */
export const updateRegistrationStatus = async (id: number, status: number) => {
  return request({
    method: 'PUT',
    url: `${API_BASE}/doctor/registrations/${id}/status`,
    params: { status },
    context: 'doctor.updateRegistrationStatus',
  });
};

/**
 * 获取患者详细信息
 * GET /api/doctor/patients/{id}
 */
export const getPatientDetail = async (id: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/doctor/patients/${id}`,
      context: 'doctor.getPatientDetail',
    },
    adaptPatientDetailVO
  );
};

/**
 * 保存或更新病历
 * POST /api/doctor/medical-records/save
 */
export const createMedicalRecord = async (data: {
  registrationId: number;
  patientId: number;
  chiefComplaint: string;
  presentIllness: string;
  pastHistory: string;
  physicalExam: string;
  diagnosis: string;
  treatment: string;
}) => {
  return requestContract(
    {
      method: 'POST',
      url: `${API_BASE}/doctor/medical-records/save`,
      data,
      context: 'doctor.createMedicalRecord',
    },
    MedicalRecordVOSchema
  );
};

/**
 * 创建处方
 * POST /api/doctor/prescriptions/create
 */
export const createPrescription = async (data: {
  registrationId: number;
  diagnosis: string;
  items: PrescriptionItemDTO[];
}) => {
  return requestContract(
    {
      method: 'POST',
      url: `${API_BASE}/doctor/prescriptions/create`,
      data,
      context: 'doctor.createPrescription',
    },
    PrescriptionVOSchema
  );
};

/**
 * 获取药品列表
 * GET /api/common/medicines
 */
export const getMedicines = async (keyword?: string) => {
  return requestAdapt(
    {
      url: `${API_BASE}/common/medicines`,
      params: keyword ? { keyword } : undefined,
      context: 'doctor.getMedicines',
    },
    adaptMedicineList
  );
};

/**
 * 根据挂号单ID查询病历
 * GET /api/doctor/medical-records/by-registration/{registrationId}
 */
export const getMedicalRecordByRegistration = async (registrationId: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/doctor/medical-records/by-registration/${registrationId}`,
      context: 'doctor.getMedicalRecordByRegistration',
    },
    adaptMedicalRecordVO
  );
};

/**
 * 根据病历ID查询病历详情
 * GET /api/doctor/medical-records/{id}
 */
export const getMedicalRecordById = async (id: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/doctor/medical-records/${id}`,
      context: 'doctor.getMedicalRecordById',
    },
    adaptMedicalRecordVO
  );
};

/**
 * 提交病历
 * POST /api/doctor/medical-records/{id}/submit
 */
export const submitMedicalRecord = async (id: number) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/doctor/medical-records/${id}/submit`,
    context: 'doctor.submitMedicalRecord',
  });
};
