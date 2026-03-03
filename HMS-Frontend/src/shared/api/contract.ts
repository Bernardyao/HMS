import { z } from 'zod';
import { createLogger } from '@/shared/lib/logger';

const logger = createLogger('Contract');

export function parseContract<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  context: string
): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  if (process.env.NODE_ENV === 'development') {
    logger.error(`[API契约违反] ${context}:`, result.error.format());
    throw new Error(`API 响应不符合契约: ${context}`);
  }

  logger.error(`[API契约违反] ${context}: issues=${result.error.issues.length}`);
  return data as T;
}

export function pageSchema<Item extends z.ZodTypeAny>(item: Item) {
  return z.object({
    content: z.array(item),
    totalElements: z.number(),
    totalPages: z.number(),
    number: z.number(),
    size: z.number(),
  });
}

