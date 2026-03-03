import { createLogger } from '@/shared/lib/logger';
import { request } from '@/shared/api/request';

const logger = createLogger('BasicData');

export interface DepartmentBasicVO {
  id: number;
  code: string;
  name: string;
}

export interface DoctorBasicVO {
  id: number;
  doctorNo: string;
  name: string;
  gender: number;
  genderText: string;
  title: string;
  specialty: string;
  status: number;
  statusText: string;
  departmentId: number;
  departmentName: string;
  registrationFee: number;
}

/**
 * 获取所有启用的科室列表
 */
export const getDepartments = async (): Promise<DepartmentBasicVO[]> => {
  try {
    const data = await request<DepartmentBasicVO[] | undefined>({
      url: '/api/common/data/departments',
      context: 'getDepartments',
    });
    return data || [];
  } catch (error) {
    logger.error('Error fetching departments:', error);
    throw error;
  }
};

/**
 * 根据科室ID获取医生列表
 */
export const getDoctorsByDepartment = async (deptId: number): Promise<DoctorBasicVO[]> => {
  try {
    const data = await request<DoctorBasicVO[] | undefined>({
      url: '/api/common/data/doctors',
      params: { deptId },
      context: 'getDoctorsByDepartment',
    });
    return data || [];
  } catch (error) {
    logger.error('Error fetching doctors:', error);
    throw error;
  }
};
