import { request } from '@/shared/api/request';
import { versionedStorage, STORAGE_KEYS } from '@/shared/lib/storage';
import { UserInfo } from '@/shared/types/auth';
import { createLogger } from '@/shared/lib/logger';

const API_BASE = '/api';
const logger = createLogger('AuthAPI');

/**
 * 登录请求
 * POST /api/auth/login
 */
export interface LoginRequest {
  username: string;
  password: string;
}

interface BackendLoginResponse {
  userId: number;
  realName: string;
  role: string;
  token?: string;
  refreshToken?: string;
}

export type LoginResponse = UserInfo;

export const login = async (data: LoginRequest): Promise<UserInfo> => {
  const result = await request<BackendLoginResponse>({
    method: 'POST',
    url: `${API_BASE}/auth/login`,
    data,
    context: 'auth.login',
  });

  const user: UserInfo = {
    id: result.userId,
    username: data.username,
    name: result.realName || data.username,
    role: result.role as UserInfo['role'],
  };
  versionedStorage.set(STORAGE_KEYS.USER, user);

  return user;
};

/**
 * 验证 Token 有效性
 * GET /api/auth/validate
 */
export interface ValidateTokenResponse {
  valid: boolean;
}

export const validateToken = async (): Promise<ValidateTokenResponse> => {
  try {
    const ok = await request<boolean | undefined>({
      url: `${API_BASE}/auth/validate`,
      context: 'auth.validateToken',
    });
    return { valid: !!ok };
  } catch {
    return { valid: false };
  }
};

/**
 * 登出
 * POST /api/auth/logout
 */
export const logout = async (): Promise<void> => {
  try {
    await request({
      method: 'POST',
      url: `${API_BASE}/auth/logout`,
      context: 'auth.logout',
    });
  } catch (error) {
    // 即使后端调用失败，也要清除本地存储
    logger.warn('后端登出失败', error);
  } finally {
    versionedStorage.remove(STORAGE_KEYS.USER);
  }
};

/**
 * 检查是否已登录
 */
export const isAuthenticated = (): boolean => {
  const user = versionedStorage.get<UserInfo>(STORAGE_KEYS.USER);
  return !!user;
};

/**
 * 获取当前用户信息
 */
export const getCurrentUser = () => {
  return versionedStorage.get<UserInfo>(STORAGE_KEYS.USER);
};
