import { z } from 'zod';
import { pageSchema } from '@/shared/api/contract';

export const BackendAuditLogEntitySchema = z.object({
  id: z.number(),
  module: z.string(),
  action: z.string(),
  auditType: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  operatorId: z.number().nullable().optional(),
  operatorUsername: z.string().nullable().optional(),
  traceId: z.string().nullable().optional(),
  requestIp: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  executionTime: z.number().nullable().optional(),
  exceptionMessage: z.string().nullable().optional(),
  createTime: z.string(),
});

export const BackendAuditLogPageSchema = pageSchema(BackendAuditLogEntitySchema);

