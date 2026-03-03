/**
 * 管理员功能 React Query Hooks
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getDashboardStats,
  searchAuditLogs,
  getAuditLogsByTraceId,
  getUsers,
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  resetUserPassword,
  toggleUserStatus,
} from '../api/admin-api';
import {
  AuditLogQueryParams,
  UserQueryParams,
  UpdateUserRequest,
} from '../types';

// ==================== Query Keys ====================

export const adminQueryKeys = {
  dashboard: ['admin', 'dashboard'] as const,
  auditLogs: (params: AuditLogQueryParams) => ['admin', 'auditLogs', params] as const,
  auditLogsByTraceId: (traceId: string) => ['admin', 'auditLogs', 'trace', traceId] as const,
  users: (params?: UserQueryParams) => ['admin', 'users', params] as const,
  allUsers: ['admin', 'users', 'all'] as const,
  userDetail: (id: number) => ['admin', 'users', id] as const,
};

// ==================== 仪表盘 Hooks ====================

/**
 * 获取仪表盘统计数据
 */
export const useDashboardStats = () => {
  return useQuery({
    queryKey: adminQueryKeys.dashboard,
    queryFn: getDashboardStats,
    refetchInterval: 5 * 60 * 1000, // 每5分钟自动刷新
    staleTime: 2 * 60 * 1000,
  });
};

// ==================== 审计日志 Hooks ====================

/**
 * 审计日志查询 Hook
 * 支持分页和筛选
 */
export const useAuditLogs = () => {
  const [params, setParams] = useState<AuditLogQueryParams>({
    page: 0,
    size: 20,
  });

  const query = useQuery({
    queryKey: adminQueryKeys.auditLogs(params),
    queryFn: () => searchAuditLogs(params),
    placeholderData: (previousData) => previousData,
  });

  return {
    ...query,
    params,
    setParams,
    // 便捷方法
    setPage: (page: number) => setParams((p) => ({ ...p, page })),
    setPageSize: (size: number) => setParams((p) => ({ ...p, size, page: 0 })),
    setFilter: (filter: Partial<AuditLogQueryParams>) => 
      setParams((p) => ({ ...p, ...filter, page: 0 })),
    resetFilters: () => setParams({ page: 0, size: 20 }),
  };
};

/**
 * 根据 TraceId 查询审计日志
 */
export const useAuditLogsByTraceId = (traceId: string | null) => {
  return useQuery({
    queryKey: adminQueryKeys.auditLogsByTraceId(traceId || ''),
    queryFn: () => getAuditLogsByTraceId(traceId!),
    enabled: !!traceId,
  });
};

// ==================== 用户管理 Hooks ====================

/**
 * 用户列表查询 Hook（分页）
 */
export const useUsers = (params?: UserQueryParams) => {
  return useQuery({
    queryKey: adminQueryKeys.users(params),
    queryFn: () => getUsers(params),
  });
};

/**
 * 获取所有用户 Hook（不分页）
 */
export const useAllUsers = () => {
  return useQuery({
    queryKey: adminQueryKeys.allUsers,
    queryFn: getAllUsers,
  });
};

/**
 * 获取用户详情 Hook
 */
export const useUserDetail = (id: number | null) => {
  return useQuery({
    queryKey: adminQueryKeys.userDetail(id || 0),
    queryFn: () => getUserById(id!),
    enabled: !!id,
  });
};

/**
 * 创建用户 Mutation
 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      toast.success('用户创建成功');
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.users() });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.allUsers });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard });
    },
    onError: (error: Error) => {
      toast.error(`创建用户失败: ${error.message}`);
    },
  });
};

/**
 * 更新用户 Mutation
 */
export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserRequest }) => 
      updateUser(id, data),
    onSuccess: (_, variables) => {
      toast.success('用户更新成功');
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.users() });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.allUsers });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.userDetail(variables.id) });
    },
    onError: (error: Error) => {
      toast.error(`更新用户失败: ${error.message}`);
    },
  });
};

/**
 * 删除用户 Mutation
 */
export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      toast.success('用户删除成功');
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.users() });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.allUsers });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard });
    },
    onError: (error: Error) => {
      toast.error(`删除用户失败: ${error.message}`);
    },
  });
};

/**
 * 重置用户密码 Mutation
 */
export const useResetUserPassword = () => {
  return useMutation({
    mutationFn: resetUserPassword,
    onSuccess: (newPassword) => {
      toast.success('密码重置成功', {
        description: `新密码: ${newPassword}`,
        duration: 10000,
      });
    },
    onError: (error: Error) => {
      toast.error(`重置密码失败: ${error.message}`);
    },
  });
};

/**
 * 切换用户状态 Mutation
 */
export const useToggleUserStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: 0 | 1 }) => 
      toggleUserStatus(id, status),
    onSuccess: (_, variables) => {
      toast.success(variables.status === 1 ? '用户已启用' : '用户已禁用');
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.users() });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.allUsers });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.userDetail(variables.id) });
    },
    onError: (error: Error) => {
      toast.error(`修改用户状态失败: ${error.message}`);
    },
  });
};
