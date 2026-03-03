'use client';

import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { toast } from 'sonner';
import { parseError } from '@/shared/api/error-codes';
import { handleUnauthorized } from '@/shared/api/auth-session';
import {
  getPendingPrescriptions,
  getPendingReviewList,
  getPrescriptionDetail,
  reviewPrescription,
  auditPrescription,
  dispenseMedicine,
  returnMedicine,
  getMedicineInventory,
  getMedicineStats,
  updateMedicineStock,
  getTodayStatistics,
} from '../api/pharmacist-api';
import { pharmacistKeys } from './query-keys';

// 统一的错误处理函数
function handleMutationError(error: unknown) {
  const { message, shouldReauth } = parseError(error);
  toast.error(message);

  if (shouldReauth) {
    handleUnauthorized();
  }
}

/**
 * 待发药列表 Query Options
 */
export const pendingPrescriptionsOptions = (status?: number) =>
  queryOptions({
    queryKey: pharmacistKeys.pendingPrescriptions(status),
    queryFn: () => getPendingPrescriptions(status),
    staleTime: 30 * 1000, // 30秒
    gcTime: 5 * 60 * 1000, // 5分钟
  });

/**
 * 使用待发药列表
 */
export function usePendingPrescriptions(status?: number) {
  return useQuery(pendingPrescriptionsOptions(status));
}

/**
 * 待审核列表 Query Options（新增）
 */
export const pendingReviewOptions = () =>
  queryOptions({
    queryKey: pharmacistKeys.pendingReview(),
    queryFn: getPendingReviewList,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

/**
 * 使用待审核列表（新增）
 */
export function usePendingReviewList() {
  return useQuery(pendingReviewOptions());
}

/**
 * 使用处方详情
 */
export function usePrescriptionDetail(id: number | null) {
  return useQuery({
    queryKey: pharmacistKeys.prescriptionDetail(id ?? 0),
    queryFn: () => getPrescriptionDetail(id!),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * 使用药品库存列表
 */
export function useMedicineInventory(keyword?: string, lowStockOnly?: boolean) {
  return useQuery({
    queryKey: pharmacistKeys.inventory(keyword, lowStockOnly),
    queryFn: () => getMedicineInventory(keyword, lowStockOnly),
    staleTime: 60 * 1000,
  });
}

/**
 * 使用药品库存统计
 */
export function useMedicineStats() {
  return useQuery({
    queryKey: pharmacistKeys.medicineStats(),
    queryFn: getMedicineStats,
    staleTime: 2 * 60 * 1000, // 2分钟
  });
}

/**
 * 使用今日发药统计（新增）
 */
export function useTodayStatistics() {
  return useQuery({
    queryKey: pharmacistKeys.todayStatistics(),
    queryFn: getTodayStatistics,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * 使用审核处方 Mutation（新增）
 * 使用后端正确的 /review 路径
 */
export function useReviewPrescription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      approved,
      reviewDoctorId,
      remark,
    }: {
      id: number;
      approved: boolean;
      reviewDoctorId?: number;
      remark?: string;
    }) => reviewPrescription(id, approved, reviewDoctorId, remark),

    onSuccess: (_, variables) => {
      toast.success(variables.approved ? '处方审核通过' : '处方已驳回');

      // 刷新待发药列表和待审核列表
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.prescriptions(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用审核处方 Mutation（已废弃）
 * @deprecated 请使用 useReviewPrescription 替代
 */
export function useAuditPrescription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      approved,
      remarks,
    }: {
      id: number;
      approved: boolean;
      remarks?: string;
    }) => auditPrescription(id, approved, remarks),

    onSuccess: (_, variables) => {
      toast.success(variables.approved ? '处方审核通过' : '处方已驳回');

      // 刷新待发药列表
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.prescriptions(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用发药 Mutation
 */
export function useDispenseMedicine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: { id: number }) => dispenseMedicine(id),

    onSuccess: () => {
      toast.success('发药成功');

      // 刷新待发药列表和库存
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.prescriptions(),
      });
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.medicines(),
      });
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.medicineStats(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用退药 Mutation（新增）
 */
export function useReturnMedicine() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      returnMedicine(id, reason),

    onSuccess: () => {
      toast.success('退药成功');

      // 刷新相关数据
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.prescriptions(),
      });
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.medicines(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用更新库存 Mutation
 */
export function useUpdateMedicineStock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      quantity,
      reason,
    }: {
      id: number;
      quantity: number;
      reason?: string;
    }) => updateMedicineStock(id, quantity, reason),

    onSuccess: () => {
      toast.success('库存更新成功');

      // 刷新库存和统计
      queryClient.invalidateQueries({
        queryKey: pharmacistKeys.medicines(),
      });
    },

    onError: handleMutationError,
  });
}
