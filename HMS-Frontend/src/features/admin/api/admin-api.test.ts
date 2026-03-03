import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createUser,
  deleteUser,
  generateMockAuditLogs,
  getDashboardStats,
  getAllUsers,
  getAuditLogsByTraceId,
  getAuditLogsByOperator,
  getUserById,
  getUsers,
  resetUserPassword,
  searchAuditLogs,
  toggleUserStatus,
  updateUser,
} from './admin-api';

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>;
};

describe('admin-api', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('searchAuditLogs 应映射 module 参数并适配返回字段', async () => {
    const createTime = '2026-02-11T10:00:00';
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: {
        content: [
          {
            id: 1,
            module: '认证管理',
            action: '用户登录',
            auditType: 'SENSITIVE_OPERATION',
            operatorId: 1,
            operatorUsername: 'admin',
            requestIp: '127.0.0.1',
            traceId: 'trace-1',
            executionTime: 12,
            status: 'SUCCESS',
            exceptionMessage: null,
            createTime,
          },
        ],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 20,
      },
    });

    const result = await searchAuditLogs({
      module: 'AUTH',
      actionType: 'SENSITIVE_OPERATION',
      operatorId: 1,
      startTime: '2026-02-11T00:00:00',
      endTime: '2026-02-11T23:59:59',
      traceId: 'trace-1',
      page: 0,
      size: 20,
    } as any);

    const call = apiClientMock.request.mock.calls[0][0] as any;
    expect(call.url).toBe('/api/audit-logs/search');
    expect(call.params.module).toBe('认证管理');
    expect(call.params.auditType).toBe('SENSITIVE_OPERATION');
    expect(call.params.operatorId).toBe(1);
    expect(call.params.traceId).toBe('trace-1');

    expect(result.totalElements).toBe(1);
    expect(result.content[0].success).toBe(true);
    expect(result.content[0].operation).toBe('用户登录');
  });

  it('searchAuditLogs 在无筛选条件时应包含默认分页', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    });

    const result = await searchAuditLogs({} as any);
    const call = apiClientMock.request.mock.calls[0][0] as any;
    expect(call.params.page).toBe(0);
    expect(call.params.size).toBe(20);
    expect(result.totalElements).toBe(0);
  });

  it('searchAuditLogs 应保留未识别的 module 值', async () => {
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
    });

    await searchAuditLogs({ module: 'CUSTOM', page: 0, size: 20 } as any);
    const call = apiClientMock.request.mock.calls[0][0] as any;
    expect(call.params.module).toBe('CUSTOM');
  });

  it('getDashboardStats/getUsers 应走统一 request', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: { todayRegistrations: 1 } })
      .mockResolvedValueOnce({
        code: 200,
        data: { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 },
      });

    await expect(getDashboardStats()).resolves.toEqual({ todayRegistrations: 1 });
    await expect(getUsers({ username: 'u', role: 'ADMIN', status: 1, page: 1, size: 10 } as any)).resolves.toEqual(
      expect.objectContaining({ totalElements: 0 })
    );
  });

  it('create/update/delete/reset/toggle/getUserById/getAllUsers 应覆盖 method/url/params', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 200, data: { id: 1 } })
      .mockResolvedValueOnce({ code: 200, data: { id: 1, username: 'u2' } })
      .mockResolvedValueOnce({ code: 200, data: undefined })
      .mockResolvedValueOnce({ code: 200, data: { newPassword: 'p' } })
      .mockResolvedValueOnce({ code: 200, data: { id: 1, status: 1 } })
      .mockResolvedValueOnce({ code: 200, data: { id: 1 } })
      .mockResolvedValueOnce({ code: 200, data: undefined });

    await expect(createUser({ username: 'u' } as any)).resolves.toEqual({ id: 1 });
    await expect(updateUser(1, { username: 'u2' } as any)).resolves.toEqual({ id: 1, username: 'u2' });
    await expect(deleteUser(1)).resolves.toBeUndefined();
    await expect(resetUserPassword(1)).resolves.toBe('p');
    await expect(toggleUserStatus(1, 1)).resolves.toEqual({ id: 1, status: 1 });
    await expect(getUserById(1)).resolves.toEqual({ id: 1 });
    await expect(getAllUsers()).resolves.toEqual([]);
  });

  it('审计日志详情接口应适配默认字段', async () => {
    const createTime = '2026-02-11T10:00:00';
    apiClientMock.request.mockResolvedValueOnce({
      code: 200,
      data: [
        {
          id: 1,
          module: '系统管理',
          action: '操作',
          auditType: null,
          operatorId: null,
          operatorUsername: null,
          traceId: null,
          requestIp: null,
          status: null,
          executionTime: null,
          exceptionMessage: null,
          createTime,
        },
      ],
    });

    const logs = await getAuditLogsByTraceId('trace-x');
    expect(logs[0].operatorId).toBe(0);
    expect(logs[0].operatorUsername).toBe('');
    expect(logs[0].success).toBe(false);
  });

  it('generateMockAuditLogs 应生成数据', () => {
    expect(generateMockAuditLogs(3)).toHaveLength(3);
    expect(generateMockAuditLogs().length).toBeGreaterThan(0);
  });

  it('错误码与 message 缺失时应抛出默认错误', async () => {
    apiClientMock.request
      .mockResolvedValueOnce({ code: 500 })
      .mockResolvedValueOnce({ code: 404, message: 'not found' })
      .mockResolvedValueOnce({ code: 500, message: 'bad' });

    await expect(getDashboardStats()).rejects.toThrow('请求失败');
    await expect(getUserById(1)).rejects.toThrow('not found');
    await expect(getAuditLogsByOperator(1)).rejects.toThrow('bad');
  });
});
