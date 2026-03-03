import { PatientSearchVOSchema } from '@/shared/api/schemas';
import { adaptNurseRegistrationList, adaptRegistrationDetail } from '@/shared/api/adapters';
import { request, requestAdapt, requestContract } from '@/shared/api/request';
import type { NurseWorkstationDTO, RegistrationDTO } from '../types';

const API_BASE = '/api';

/**
 * 查询今日挂号列表
 * 
 * 后端路径：POST /api/nurse/registrations/today
 * 响应：NurseRegistrationVO[]
 * 
 * 字段适配说明：
 * - 后端字段名与前端不完全一致，使用 adaptNurseRegistrationList 进行映射
 * - 已处理的映射：id/registrationId, genderDesc/patientGender, age/patientAge, deptName/departmentName 等
 */
export const getTodayRegistrations = async (data?: NurseWorkstationDTO) => {
  return requestAdapt(
    {
      method: 'POST',
      url: `${API_BASE}/nurse/registrations/today`,
      data: data || {},
      context: 'nurse.getTodayRegistrations',
    },
    adaptNurseRegistrationList
  );
};

/**
 * 搜索患者
 * 
 * 后端路径：GET /api/nurse/patients/search?keyword=xxx
 * 响应：PatientSearchVO[]
 * 
 * 注意：此接口后端字段与前端一致，无需适配，仅做校验
 */
export const searchPatients = async (keyword: string) => {
  return requestContract(
    {
      url: `${API_BASE}/nurse/patients/search`,
      params: { keyword },
      context: 'nurse.searchPatients',
    },
    PatientSearchVOSchema.array()
  );
};

/**
 * 创建挂号（新增）
 * 
 * 后端路径：POST /api/nurse/registrations
 * 请求体：RegistrationDTO
 * 响应：RegistrationVO
 * 
 * 支持新患者挂号和老患者挂号：
 * - 新患者：填写 patientName, idCard, gender, age, phone
 * - 老患者：填写 patientId（从搜索结果中选择）
 * 
 * 业务规则：
 * - 每个患者每天同一科室只能挂一个号
 * - 自动分配排队号
 * - 挂号成功后返回完整挂号信息
 */
export const createRegistration = async (data: RegistrationDTO) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/nurse/registrations`,
    data,
    context: 'nurse.createRegistration',
  });
};

/**
 * 查询挂号详情（新增）
 * 
 * 后端路径：GET /api/nurse/registrations/{id}
 * 响应：RegistrationVO
 * 
 * 包含完整挂号信息：
 * - 患者基本信息
 * - 挂号信息（科室、医生、费用）
 * - 状态信息（排队号、当前状态）
 * - 支付信息（支付方式、支付时间）
 */
export const getRegistrationById = async (id: number) => {
  return requestAdapt(
    {
      url: `${API_BASE}/nurse/registrations/${id}`,
      context: 'nurse.getRegistrationById',
    },
    adaptRegistrationDetail
  );
};

/**
 * 收取挂号费
 * 
 * 后端路径：POST /api/nurse/registrations/{id}/pay
 * 请求体：{ paymentMethod: number }
 * 
 * 注意：此接口返回 ChargeVO，字段与前端一致，无需适配
 */
export const payRegistrationFee = async (id: number, paymentMethod: number) => {
  return request({
    method: 'POST',
    url: `${API_BASE}/nurse/registrations/${id}/pay`,
    data: { paymentMethod },
    context: 'nurse.payRegistrationFee',
  });
};

/**
 * 取消挂号
 * 
 * 后端路径：PUT /api/nurse/registrations/{id}/cancel?reason=xxx
 * 
 * 注意：此接口返回简单结果，无需适配和校验
 */
export const cancelRegistration = async (id: number, reason?: string) => {
  return request({
    method: 'PUT',
    url: `${API_BASE}/nurse/registrations/${id}/cancel`,
    params: reason ? { reason } : undefined,
    context: 'nurse.cancelRegistration',
  });
};

/**
 * 挂号退费（新增）
 * 
 * 后端路径：PUT /api/nurse/registrations/{id}/refund
 * 
 * 业务规则：
 * - 只能退已取消的挂号
 * - 按原支付路径退回
 * - 退费后状态变为"已退费"
 * 
 * 权限：需要 CASHIER 或 ADMIN 角色
 */
export const refundRegistration = async (id: number) => {
  return request({
    method: 'PUT',
    url: `${API_BASE}/nurse/registrations/${id}/refund`,
    context: 'nurse.refundRegistration',
  });
};

/**
 * 查询科室列表
 * 
 * 后端路径：GET /api/common/data/departments
 * 用于挂号表单中的科室选择
 */
export const getDepartments = async () => {
  const data = await request<
    | Array<{
        deptId: number;
        deptName: string;
        deptCode: string;
      }>
    | undefined
  >({
    url: `${API_BASE}/common/data/departments`,
    context: 'nurse.getDepartments',
  });
  return data || [];
};

/**
 * 查询医生列表
 * 
 * 后端路径：GET /api/common/data/doctors?deptId=xxx
 * 用于挂号表单中的医生选择
 */
export const getDoctorsByDepartment = async (deptId: number) => {
  const data = await request<
    | Array<{
        doctorId: number;
        doctorName: string;
        title: string;
        regFee: number;
      }>
    | undefined
  >({
    url: `${API_BASE}/common/data/doctors`,
    params: { deptId },
    context: 'nurse.getDoctorsByDepartment',
  });
  return data || [];
};
