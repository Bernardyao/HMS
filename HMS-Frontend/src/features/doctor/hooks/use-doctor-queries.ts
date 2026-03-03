'use client';

import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query';
import { toast } from 'sonner';
import { parseError } from '@/shared/api/error-codes';
import { handleUnauthorized } from '@/shared/api/auth-session';
import {
  getWaitingList,
  updateRegistrationStatus,
  getPatientDetail,
  createPrescription,
  getMedicines,
  createMedicalRecord,
  getMedicalRecordByRegistration,
  submitMedicalRecord,
} from '../api/doctor-api';
import { doctorKeys } from './query-keys';
import type { PrescriptionItemDTO } from '../api/schemas';

// 统一的错误处理函数
function handleMutationError(error: unknown) {
  const { message, shouldReauth } = parseError(error);
  toast.error(message);
  
  if (shouldReauth) {
    handleUnauthorized();
  }
}

/**
 * 候诊列表 Query Options
 */
export const waitingListOptions = (showAll: boolean = false) =>
  queryOptions({
    queryKey: doctorKeys.waitingListWithFilter(showAll),
    queryFn: () => getWaitingList(showAll),
    staleTime: 30 * 1000, // 30秒
    gcTime: 5 * 60 * 1000, // 5分钟
  });

/**
 * 使用候诊列表
 */
export function useWaitingList(showAll: boolean = false) {
  return useQuery(waitingListOptions(showAll));
}

/**
 * 使用患者详情
 */
export function usePatientDetail(patientId: number | null) {
  return useQuery({
    queryKey: doctorKeys.patientDetail(patientId ?? 0),
    queryFn: () => getPatientDetail(patientId!),
    enabled: !!patientId,
    staleTime: 60 * 1000,
  });
}

/**
 * 使用药品列表
 */
export function useMedicines(keyword?: string) {
  return useQuery({
    queryKey: doctorKeys.medicinesWithKeyword(keyword ?? ''),
    queryFn: () => getMedicines(keyword),
    enabled: !!keyword && keyword.length >= 2,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * 使用更新就诊状态 Mutation
 */
export function useUpdateRegistrationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) =>
      updateRegistrationStatus(id, status),

    onSuccess: (_, variables) => {
      const statusText = 
        variables.status === 1 ? '接诊' : 
        variables.status === 5 ? '开始就诊' : 
        '状态更新';
      toast.success(`${statusText}成功`);

      // 刷新候诊列表
      queryClient.invalidateQueries({
        queryKey: doctorKeys.waitingList(),
      });
      
      // 同时刷新统计数据
      queryClient.invalidateQueries({
        queryKey: doctorKeys.all,
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用创建处方 Mutation
 */
export function useCreatePrescription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      registrationId: number;
      diagnosis: string;
      items: PrescriptionItemDTO[];
    }) => createPrescription(data),

    onSuccess: (_, variables) => {
      toast.success('处方创建成功');
      
      // 刷新该挂号单的处方数据
      queryClient.invalidateQueries({
        queryKey: doctorKeys.prescriptionByRegistration(variables.registrationId),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用创建病历 Mutation
 */
export function useCreateMedicalRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      registrationId: number;
      patientId: number;
      chiefComplaint: string;
      presentIllness: string;
      pastHistory: string;
      physicalExam: string;
      diagnosis: string;
      treatment: string;
    }) => createMedicalRecord(data),

    onSuccess: (_, variables) => {
      toast.success('病历保存成功');
      
      // 刷新该挂号单的病历数据
      queryClient.invalidateQueries({
        queryKey: doctorKeys.medicalRecordByRegistration(variables.registrationId),
      });
    },

    onError: handleMutationError,
  });
}

/**
 * 使用根据挂号单查询病历
 */
export function useMedicalRecordByRegistration(registrationId: number | null) {
  return useQuery({
    queryKey: doctorKeys.medicalRecordByRegistration(registrationId ?? 0),
    queryFn: () => getMedicalRecordByRegistration(registrationId!),
    enabled: !!registrationId,
    staleTime: 60 * 1000,
  });
}

/**
 * 使用提交病历 Mutation
 */
export function useSubmitMedicalRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => submitMedicalRecord(id),

    onSuccess: () => {
      toast.success('病历提交成功');
      
      // 刷新病历数据
      queryClient.invalidateQueries({
        queryKey: doctorKeys.medicalRecord(),
      });
    },

    onError: handleMutationError,
  });
}
