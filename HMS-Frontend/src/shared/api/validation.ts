import { z } from 'zod';
import { createLogger } from '@/shared/lib/logger';
import { request, type RequestMethod } from '@/shared/api/request';

const logger = createLogger('API');

function headersToRecord(headers?: HeadersInit): Record<string, string> {
  if (!headers) return {};
  if (headers instanceof Headers) {
    const record: Record<string, string> = {};
    headers.forEach((value, key) => {
      record[key] = value;
    });
    return record;
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return headers as Record<string, string>;
}

function bodyToData(body: RequestInit['body']): unknown {
  if (!body) return undefined;
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
  return body;
}

/**
 * 带运行时校验的 fetch
 * - 开发环境：校验失败抛错，方便发现数据问题
 * - 生产环境：校验失败记录日志，返回原始数据（容错）
 */
export async function fetchWithValidation<T>(
  url: string,
  schema: z.ZodSchema<T>,
  options?: RequestInit
): Promise<T> {
  const data = await request<unknown>({
    method: (options?.method?.toUpperCase() as RequestMethod | undefined) || 'GET',
    url,
    data: bodyToData(options?.body),
    headers: headersToRecord(options?.headers),
    context: url,
  });

  if (data === undefined || data === null) {
    logger.error(`[API响应异常] ${url}: 缺少 data 字段`);
    throw new Error('API 响应格式异常');
  }

  const result = schema.safeParse(data);
  
  if (result.success) {
    return result.data;
  }

  // 记录错误详情
  if (process.env.NODE_ENV === 'development') {
    logger.error(`[API契约违反] ${url}:`, result.error.format());
  } else {
    logger.error(`[API契约违反] ${url}: issues=${result.error.issues.length}`);
  }
  logger.debug(`[API契约违反] 原始数据:`, data);

  // 开发环境严格模式：直接抛错
  if (process.env.NODE_ENV === 'development') {
    throw new Error(`API 响应不符合契约: ${url}\n${JSON.stringify(result.error.format(), null, 2)}`);
  }

  // 生产环境容错：返回原始数据，让页面能渲染
  logger.warn(`[API契约违反] 生产环境降级处理，返回原始数据: ${url}`);
  return data as T;
}

/**
 * 简版适配：只适配字段，不校验（用于 GET 请求）
 * - 自动处理 token 和 baseUrl
 * - 自动适配字段映射
 * - 无运行时校验开销
 */
export async function fetchWithAdapt<T>(
  url: string,
  adapter: (data: unknown) => T,
  options?: RequestInit
): Promise<T> {
  const data = await request<unknown>({
    method: (options?.method?.toUpperCase() as RequestMethod | undefined) || 'GET',
    url,
    data: bodyToData(options?.body),
    headers: headersToRecord(options?.headers),
    context: url,
  });

  if (data === undefined || data === null) {
    logger.error(`[API响应异常] ${url}: 缺少 data 字段`);
    throw new Error('API 响应格式异常');
  }

  // 只适配，不校验
  const adaptedData = adapter(data);
  return adaptedData;
}

/**
 * 数组数据的校验（支持字段映射适配）
 */
export async function fetchWithValidationAndAdapt<T>(
  url: string,
  schema: z.ZodSchema<T>,
  adapter: (data: unknown) => T,
  options?: RequestInit
): Promise<T> {
  const data = await request<unknown>({
    method: (options?.method?.toUpperCase() as RequestMethod | undefined) || 'GET',
    url,
    data: bodyToData(options?.body),
    headers: headersToRecord(options?.headers),
    context: url,
  });

  if (data === undefined || data === null) {
    logger.error(`[API响应异常] ${url}: 缺少 data 字段`);
    throw new Error('API 响应格式异常');
  }

  // 先进行字段适配
  const adaptedData = adapter(data);
  
  // 再校验
  const result = schema.safeParse(adaptedData);
  
  if (result.success) {
    return result.data;
  }

  // 记录错误
  logger.error(`[API契约违反] ${url}:`, result.error.format());

  if (process.env.NODE_ENV === 'development') {
    throw new Error(`API 响应不符合契约: ${url}`);
  }

  // 生产环境返回适配后的数据
  logger.warn(`[API契约违反] 生产环境降级处理: ${url}`);
  return adaptedData;
}
