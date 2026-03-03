'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { parseError } from '@/shared/api/error-codes';
import { handleUnauthorized } from '@/shared/api/auth-session';
import {
  getPendingBills,
  getBillDetail,
  payBill,
  refundBill,
  getCashierStats,
  getChargeList,
  getDailySettlement,
  createCharge,
  createRegistrationCharge,
} from '../api/cashier-api';
import { cashierKeys } from './query-keys';
import type { PaymentRequestDTO, RefundRequestDTO, CreateChargeDTO } from '../api/schemas';

// 统一的错误处理函数
function handleMutationError(error: unknown) {
  const { message, shouldReauth } = parseError(error);
  toast.error(message);

  if (shouldReauth) {
    handleUnauthorized();
  }
}

/**
 * 使用待收费账单列表
 */
export function usePendingBills() {
  return useQuery({
    queryKey: cashierKeys.pendingBills(),
    queryFn: getPendingBills,
    staleTime: 30 * 1000,
  });
}

/**
 * 使用账单详情
 */
export function useBillDetail(id: number | null) {
  return useQuery({
    queryKey: cashierKeys.billDetail(id ?? 0),
    queryFn: () => getBillDetail(id!),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

/**
 * 使用收费统计
 */
export function useCashierStats(date?: string) {
  return useQuery({
    queryKey: cashierKeys.todayStats(),
    queryFn: () => getCashierStats(date),
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * 使用收费列表（分页）
 */
export function useChargeList(
  page: number = 1,
  size: number = 20,
  params?: {
    status?: number;
    chargeNo?: string;
    patientId?: number;
    startDate?: string;
    endDate?: string;
  }
) {
  return useQuery({
    queryKey: cashierKeys.chargeList(page, size, params),
    queryFn: () => getChargeList(Math.max(0, page - 1), size, params),
    staleTime: 30 * 1000,
  });
}

/**
 * 使用日结报表
 */
export function useDailySettlement(date?: string) {
  return useQuery({
    queryKey: cashierKeys.dailySettlement(date),
    queryFn: () => getDailySettlement(date),
    staleTime: 5 * 60 * 1000, // 5分钟，日结数据不频繁变化
  });
}

/**
 * 使用创建收费 Mutation
 */
export function useCreateCharge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateChargeDTO) => createCharge(data),

    onSuccess: () => {
      toast.success('收费创建成功');

      // 刷新收费列表和统计
      queryClient.invalidateQueries({
        queryKey: cashierKeys.charges(),
      });
      queryClient.invalidateQueries({
        queryKey: cashierKeys.stats(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用挂号收费 Mutation
 */
export function useCreateRegistrationCharge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateChargeDTO & { registrationId: number }) =>
      createRegistrationCharge(data.registrationId),

    onSuccess: () => {
      toast.success('挂号费收取成功');

      // 刷新收费列表和统计
      queryClient.invalidateQueries({
        queryKey: cashierKeys.charges(),
      });
      queryClient.invalidateQueries({
        queryKey: cashierKeys.stats(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用支付账单 Mutation
 */
export function usePayBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: PaymentRequestDTO }) =>
      payBill(id, data),

    onSuccess: (result) => {
      toast.success(`支付成功，收据号: ${result.receiptNo}`);

      // 刷新待收费列表和统计
      queryClient.invalidateQueries({
        queryKey: cashierKeys.bills(),
      });
      queryClient.invalidateQueries({
        queryKey: cashierKeys.stats(),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用退费 Mutation
 */
export function useRefundBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: RefundRequestDTO }) =>
      refundBill(id, data),

    onSuccess: () => {
      toast.success('退费成功');

      // 刷新待收费列表和统计
      queryClient.invalidateQueries({
        queryKey: cashierKeys.bills(),
      });
      queryClient.invalidateQueries({
        queryKey: cashierKeys.stats(),
      });
    },

    onError: handleMutationError,
  });
}
