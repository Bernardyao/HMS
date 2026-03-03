'use client';

import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { toast } from 'sonner';
import { parseError } from '@/shared/api/error-codes';
import { handleUnauthorized } from '@/shared/api/auth-session';
import {
  getTodayRegistrations,
  getRegistrationById,
  createRegistration,
  payRegistrationFee,
  cancelRegistration,
  refundRegistration,
  searchPatients,
  getDepartments,
  getDoctorsByDepartment,
} from '../api/registrations';
import { nurseKeys } from './query-keys';
import type { NurseWorkstationDTO, RegistrationDTO } from '../types';

// 统一的错误处理函数
function handleMutationError(error: unknown) {
  const { message, shouldReauth } = parseError(error);
  toast.error(message);

  if (shouldReauth) {
    handleUnauthorized();
  }
}

/**
 * 今日挂号列表 Query Options
 */
export const todayRegistrationsOptions = (filters?: NurseWorkstationDTO) =>
  queryOptions({
    queryKey: nurseKeys.todayRegistrations(filters),
    queryFn: () => getTodayRegistrations(filters),
    staleTime: 30 * 1000, // 30秒
    gcTime: 5 * 60 * 1000, // 5分钟
  });

/**
 * 使用今日挂号列表
 */
export function useTodayRegistrations(filters?: NurseWorkstationDTO) {
  return useQuery(todayRegistrationsOptions(filters));
}

/**
 * 使用挂号详情
 */
export function useRegistrationDetail(id: number | null) {
  return useQuery({
    queryKey: nurseKeys.registrationDetail(id ?? 0),
    queryFn: () => getRegistrationById(id!),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * 使用患者搜索
 */
export function usePatientSearch(keyword: string) {
  return useQuery({
    queryKey: nurseKeys.patientSearch(keyword),
    queryFn: () => searchPatients(keyword),
    enabled: keyword.length >= 2, // 至少2个字符才搜索
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * 使用科室列表
 */
export function useDepartments() {
  return useQuery({
    queryKey: nurseKeys.departments(),
    queryFn: getDepartments,
    staleTime: 10 * 60 * 1000, // 10分钟，科室数据变化少
  });
}

/**
 * 使用医生列表
 */
export function useDoctorsByDepartment(deptId?: number) {
  return useQuery({
    queryKey: nurseKeys.doctors(deptId),
    queryFn: () => getDoctorsByDepartment(deptId!),
    enabled: !!deptId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * 使用创建挂号 Mutation（新增）
 */
export function useCreateRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RegistrationDTO) => createRegistration(data),

    onSuccess: (data: unknown) => {
      const queueNo = data && typeof data === 'object' && 'queueNo' in data 
        ? String((data as Record<string, unknown>).queueNo) 
        : 'N/A';
      toast.success('挂号成功', {
        description: `排队号: ${queueNo}`,
      });

      // 刷新今日挂号列表
      queryClient.invalidateQueries({
        queryKey: nurseKeys.registrations(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用收取挂号费 Mutation
 */
export function usePayRegistrationFee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, paymentMethod }: { id: number; paymentMethod: number }) =>
      payRegistrationFee(id, paymentMethod),

    onSuccess: () => {
      toast.success('收费成功');

      // 刷新今日挂号列表
      queryClient.invalidateQueries({
        queryKey: nurseKeys.registrations(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用取消挂号 Mutation
 */
export function useCancelRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      cancelRegistration(id, reason),

    onSuccess: () => {
      toast.success('挂号已取消');

      // 刷新今日挂号列表
      queryClient.invalidateQueries({
        queryKey: nurseKeys.registrations(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用挂号退费 Mutation（新增）
 * 
 * 注意：此功能通常需要 CASHIER 权限
 */
export function useRefundRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => refundRegistration(id),

    onSuccess: () => {
      toast.success('退费成功');

      // 刷新今日挂号列表和详情
      queryClient.invalidateQueries({
        queryKey: nurseKeys.registrations(),
      });
    },

    onError: handleMutationError,
  });
}
