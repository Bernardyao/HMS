import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCurrentUser, isAuthenticated, login, logout, validateToken } from './auth-api';

const mockStorageSet = vi.fn();
const mockStorageGet = vi.fn();
const mockStorageRemove = vi.fn();

vi.mock('@/shared/lib/storage', () => ({
  versionedStorage: {
    set: (...args: unknown[]) => mockStorageSet(...args),
    get: (...args: unknown[]) => mockStorageGet(...args),
    remove: (...args: unknown[]) => mockStorageRemove(...args),
  },
  STORAGE_KEYS: {
    TOKEN: 'hms_token',
    USER: 'hms_user',
  },
}));

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('auth-api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('login 应写入用户信息并返回用户', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: {
        userId: 1,
        realName: '管理员',
        role: 'ADMIN',
      },
    });

    const user = await login({ username: 'admin', password: 'p' });

    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/api/auth/login',
        data: { username: 'admin', password: 'p' },
      })
    );
    expect(mockStorageSet).toHaveBeenCalledWith('hms_user', {
      id: 1,
      username: 'admin',
      name: '管理员',
      role: 'ADMIN',
    });
    expect(user).toEqual({
      id: 1,
      username: 'admin',
      name: '管理员',
      role: 'ADMIN',
    });
  });

  it('login 在非 200 时抛出错误', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 401, message: '登录失败' });
    await expect(login({ username: 'x', password: 'y' })).rejects.toThrow('登录失败');
  });

  it('validateToken 应调用后端接口并返回 valid', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: true });

    const res = await validateToken();

    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/api/auth/validate',
      })
    );
    expect(res).toEqual({ valid: true });
  });

  it('validateToken 在后端非 200 或异常时返回 valid=false', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 500 });
    await expect(validateToken()).resolves.toEqual({ valid: false });

    apiClientMock.request.mockRejectedValueOnce(new Error('network'));
    await expect(validateToken()).resolves.toEqual({ valid: false });
  });

  it('logout 无论后端是否失败都应清理本地存储', async () => {
    apiClientMock.request.mockRejectedValueOnce(new Error('network'));

    await logout();

    expect(apiClientMock.request).toHaveBeenCalled();
    expect(mockStorageRemove).toHaveBeenCalledWith('hms_user');
  });

  it('logout 在无用户时也应清理本地存储', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: null });

    await logout();

    expect(apiClientMock.request).toHaveBeenCalled();
    expect(mockStorageRemove).toHaveBeenCalledWith('hms_user');
  });

  it('isAuthenticated 与 getCurrentUser 基于存储返回', () => {
    mockStorageGet.mockReturnValueOnce({ id: 1 });
    expect(isAuthenticated()).toBe(true);

    mockStorageGet.mockReturnValueOnce({ id: 1 });
    expect(getCurrentUser()).toEqual({ id: 1 });
  });
});
