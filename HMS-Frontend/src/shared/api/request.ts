import { z } from 'zod';
import apiClient from '@/shared/api/client';
import { parseContract } from '@/shared/api/contract';
import { ApiError, normalizeApiError } from '@/shared/api/errors';

type BackendEnvelope<T> = {
  code: number;
  data?: T;
  message?: string;
};

function isBackendEnvelope(value: unknown): value is BackendEnvelope<unknown> {
  if (!value || typeof value !== 'object') return false;
  return 'code' in value;
}

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RequestOptions = {
  method?: RequestMethod;
  url: string;
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  context?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
};

export async function request<T>(options: RequestOptions): Promise<T> {
  const method = options.method ?? 'GET'
  const timeout = options.timeoutMs ?? 10_000

  let response: unknown
  try {
    response = await apiClient.request({
      method,
      url: options.url,
      params: options.params,
      data: options.data,
      headers: options.headers,
      timeout,
      signal: options.signal,
    })
  } catch (error) {
    throw normalizeApiError(error, { url: options.url, method })
  }

  if (isBackendEnvelope(response)) {
    if (response.code !== 200 && response.code !== undefined) {
      throw new ApiError({
        kind: 'BACKEND',
        message: response.message || '请求失败',
        url: options.url,
        method,
        backendCode: response.code,
        isRetryable: response.code >= 500,
      })
    }
    return response.data as T;
  }

  return response as T;
}

export async function requestAdapt<T>(
  options: RequestOptions,
  adapter: (data: unknown) => T
): Promise<T> {
  const data = await request<unknown>(options);
  if (data === undefined || data === null) {
    throw new ApiError({
      kind: 'INVALID_RESPONSE',
      message: 'API 响应格式异常',
      url: options.url,
      method: options.method ?? 'GET',
      isRetryable: false,
    })
  }
  return adapter(data);
}

export async function requestContract<T>(
  options: RequestOptions,
  schema: z.ZodSchema<T>
): Promise<T> {
  const data = await request<unknown>(options);
  if (data === undefined || data === null) {
    throw new ApiError({
      kind: 'INVALID_RESPONSE',
      message: 'API 响应格式异常',
      url: options.url,
      method: options.method ?? 'GET',
      isRetryable: false,
    })
  }
  try {
    return parseContract(schema, data, options.context || options.url)
  } catch (error) {
    throw new ApiError({
      kind: 'CONTRACT',
      message: error instanceof Error ? error.message : 'API 响应不符合契约',
      url: options.url,
      method: options.method ?? 'GET',
      isRetryable: false,
      cause: error,
    })
  }
}

export async function requestContractAdapt<T>(
  options: RequestOptions,
  schema: z.ZodSchema<T>,
  adapter: (data: unknown) => T
): Promise<T> {
  const adapted = await requestAdapt(options, adapter);
  if (adapted === undefined || adapted === null) {
    throw new ApiError({
      kind: 'INVALID_RESPONSE',
      message: 'API 响应格式异常',
      url: options.url,
      method: options.method ?? 'GET',
      isRetryable: false,
    })
  }
  try {
    return parseContract(schema, adapted, options.context || options.url)
  } catch (error) {
    throw new ApiError({
      kind: 'CONTRACT',
      message: error instanceof Error ? error.message : 'API 响应不符合契约',
      url: options.url,
      method: options.method ?? 'GET',
      isRetryable: false,
      cause: error,
    })
  }
}
