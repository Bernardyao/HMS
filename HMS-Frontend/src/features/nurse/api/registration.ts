
import type { RegistrationDTO } from '../types';
import { adaptRegistrationVO } from '@/shared/api/adapters';
import { fetchWithAdapt } from '@/shared/api/validation';

const API_BASE = '/api';

/**
 * 创建挂号
 * 
 * 后端路径：POST /api/nurse/registrations
 * 请求体：RegistrationDTO
 * 响应：RegistrationVO
 */
export const createRegistration = async (data: RegistrationDTO) => {
  return fetchWithAdapt(
    `${API_BASE}/nurse/registrations`,
    adaptRegistrationVO,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
};

/**
 * 根据ID查询挂号记录
 * 
 * 后端路径：GET /api/nurse/registrations/{id}
 * 响应：RegistrationVO
 */
export const getRegistrationById = async (id: number) => {
  return fetchWithAdapt(
    `${API_BASE}/nurse/registrations/${id}`,
    adaptRegistrationVO,
    {}
  );
};
