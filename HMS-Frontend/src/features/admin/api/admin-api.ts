/**
 * 管理员功能 API
 * 所有接口需要 ADMIN 角色权限
 */

import { request, requestContract } from '@/shared/api/request';
import {
  DashboardStatsVO,
  AuditLogQueryParams,
  AuditLogPageResult,
  AuditLog,
  UserQueryParams,
  UserPageResult,
  SysUser,
  CreateUserRequest,
  UpdateUserRequest,
  ResetPasswordResponse,
} from '../types';
import { BackendAuditLogEntitySchema, BackendAuditLogPageSchema } from './schemas';

type BackendAuditLogEntity = {
  id: number;
  module: string;
  action: string;
  auditType?: string | null;
  description?: string | null;
  operatorId?: number | null;
  operatorUsername?: string | null;
  traceId?: string | null;
  requestIp?: string | null;
  status?: 'SUCCESS' | 'FAILURE' | string | null;
  executionTime?: number | null;
  exceptionMessage?: string | null;
  createTime: string;
};

const MODULE_CODE_TO_LABEL: Record<string, string> = {
  AUTH: '认证管理',
  REGISTRATION: '挂号管理',
  CHARGE: '收费管理',
  PRESCRIPTION: '处方管理',
  MEDICAL_RECORD: '病历管理',
  INVENTORY: '库存管理',
  SYSTEM: '系统管理',
};

function normalizeModuleForBackend(module?: string) {
  if (!module) return undefined;
  return MODULE_CODE_TO_LABEL[module] ?? module;
}

function adaptAuditLogEntity(entity: BackendAuditLogEntity): AuditLog {
  return {
    id: entity.id,
    module: entity.module,
    operation: entity.action,
    operatorId: entity.operatorId ?? 0,
    operatorUsername: entity.operatorUsername ?? '',
    actionType: (entity.auditType ?? '') as AuditLog['actionType'],
    ipAddress: entity.requestIp ?? '',
    traceId: entity.traceId ?? '',
    executionTime: entity.executionTime ?? 0,
    requestData: undefined,
    responseData: undefined,
    success: entity.status === 'SUCCESS',
    errorMessage: entity.exceptionMessage ?? undefined,
    createTime: entity.createTime,
  };
}

// ==================== 仪表盘 ====================

/**
 * 获取仪表盘统计数据
 * 聚合各工作站当日数据
 */
export const getDashboardStats = async (): Promise<DashboardStatsVO> => {
  return request({
    url: '/api/admin/dashboard',
    context: 'admin.getDashboardStats',
  });
};

// ==================== 审计日志 ====================

/**
 * 查询审计日志（综合查询）
 * GET /api/audit-logs/search
 */
export const searchAuditLogs = async (params: AuditLogQueryParams): Promise<AuditLogPageResult> => {
  const moduleName = normalizeModuleForBackend(params.module);
  const page = await requestContract(
    {
      url: '/api/audit-logs/search',
      params: {
        module: moduleName,
        auditType: params.actionType,
        operatorId: params.operatorId,
        startTime: params.startTime,
        endTime: params.endTime,
        traceId: params.traceId,
        page: params.page ?? 0,
        size: params.size ?? 20,
      },
      context: 'admin.searchAuditLogs',
    },
    BackendAuditLogPageSchema
  );
  return {
    content: (page.content || []).map(adaptAuditLogEntity),
    totalElements: page.totalElements ?? 0,
    totalPages: page.totalPages ?? 0,
    number: page.number ?? 0,
    size: page.size ?? 20,
  };
};

/**
 * 根据 TraceId 查询审计日志
 * GET /api/audit-logs/trace/{traceId}
 */
export const getAuditLogsByTraceId = async (traceId: string): Promise<AuditLog[]> => {
  const logs = await requestContract(
    {
      url: `/api/audit-logs/trace/${traceId}`,
      context: 'admin.getAuditLogsByTraceId',
    },
    BackendAuditLogEntitySchema.array()
  );
  return logs.map(adaptAuditLogEntity);
};

/**
 * 根据操作人查询审计日志
 * GET /api/audit-logs/operator/{operatorId}
 */
export const getAuditLogsByOperator = async (operatorId: number): Promise<AuditLog[]> => {
  const logs = await requestContract(
    {
      url: `/api/audit-logs/operator/${operatorId}`,
      context: 'admin.getAuditLogsByOperator',
    },
    BackendAuditLogEntitySchema.array()
  );
  return logs.map(adaptAuditLogEntity);
};

// ==================== 用户管理 ====================

/**
 * 获取用户列表（分页）
 * GET /api/admin/users
 */
export const getUsers = async (params?: UserQueryParams): Promise<UserPageResult> => {
  return request({
    url: '/api/admin/users',
    params: {
      username: params?.username,
      role: params?.role,
      status: params?.status,
      page: params?.page ?? 0,
      size: params?.size ?? 20,
    },
    context: 'admin.getUsers',
  });
};

/**
 * 获取所有用户（不分页）
 * GET /api/admin/users/all
 */
export const getAllUsers = async (): Promise<SysUser[]> => {
  const data = await request<SysUser[] | undefined>({
    url: '/api/admin/users/all',
    context: 'admin.getAllUsers',
  });
  return data || [];
};

/**
 * 根据ID获取用户详情
 * GET /api/admin/users/{id}
 */
export const getUserById = async (id: number): Promise<SysUser> => {
  return request({
    url: `/api/admin/users/${id}`,
    context: 'admin.getUserById',
  });
};

/**
 * 创建用户
 * POST /api/admin/users
 */
export const createUser = async (data: CreateUserRequest): Promise<SysUser> => {
  return request({
    method: 'POST',
    url: '/api/admin/users',
    data,
    context: 'admin.createUser',
  });
};

/**
 * 更新用户
 * PUT /api/admin/users/{id}
 */
export const updateUser = async (id: number, data: UpdateUserRequest): Promise<SysUser> => {
  return request({
    method: 'PUT',
    url: `/api/admin/users/${id}`,
    data,
    context: 'admin.updateUser',
  });
};

/**
 * 删除用户
 * DELETE /api/admin/users/{id}
 */
export const deleteUser = async (id: number): Promise<void> => {
  await request({
    method: 'DELETE',
    url: `/api/admin/users/${id}`,
    context: 'admin.deleteUser',
  });
};

/**
 * 重置用户密码
 * POST /api/admin/users/{id}/reset-password
 */
export const resetUserPassword = async (id: number): Promise<string> => {
  const data = await request<ResetPasswordResponse>({
    method: 'POST',
    url: `/api/admin/users/${id}/reset-password`,
    context: 'admin.resetUserPassword',
  });
  return data.newPassword;
};

/**
 * 切换用户状态
 * PUT /api/admin/users/{id}/status
 */
export const toggleUserStatus = async (id: number, status: 0 | 1): Promise<SysUser> => {
  return request({
    method: 'PUT',
    url: `/api/admin/users/${id}/status`,
    params: { status },
    context: 'admin.toggleUserStatus',
  });
};

// ==================== 模拟数据生成（开发调试使用）====================

export const generateMockAuditLogs = (count: number = 20): AuditLog[] => {
  const modules = ['AUTH', 'REGISTRATION', 'CHARGE', 'PRESCRIPTION', 'MEDICAL_RECORD', 'INVENTORY', 'SYSTEM'];
  const actionTypes: Array<'SENSITIVE_OPERATION' | 'BUSINESS' | 'DATA_ACCESS' | 'SYSTEM'> = [
    'SENSITIVE_OPERATION', 'BUSINESS', 'DATA_ACCESS', 'SYSTEM'
  ];
  const operators = [
    { id: 1, username: 'admin' },
    { id: 2, username: 'doctor01' },
    { id: 3, username: 'nurse01' },
    { id: 4, username: 'pharmacist01' },
    { id: 5, username: 'cashier01' },
  ];
  
  return Array.from({ length: count }, (_, i) => {
    const operator = operators[Math.floor(Math.random() * operators.length)];
    const moduleName = modules[Math.floor(Math.random() * modules.length)];
    const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)];
    const date = new Date();
    date.setMinutes(date.getMinutes() - i * 30);
    
    return {
      id: i + 1,
      module: moduleName,
      operation: `${moduleName}_${['CREATE', 'UPDATE', 'DELETE', 'QUERY'][Math.floor(Math.random() * 4)]}`,
      operatorId: operator.id,
      operatorUsername: operator.username,
      actionType,
      ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
      traceId: `trace-${Date.now()}-${i}`,
      executionTime: Math.floor(Math.random() * 1000),
      success: Math.random() > 0.1,
      createTime: date.toISOString(),
    };
  });
};
