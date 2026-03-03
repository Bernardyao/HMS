import { z } from 'zod';
import type { Route } from '@playwright/test';

type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };

const apiEnvelopeSchema = z
  .object({
    code: z.number(),
    data: z.unknown().optional(),
    message: z.string().optional(),
  })
  .passthrough();

function json(body: JsonValue) {
  return JSON.stringify(body);
}

export async function fulfillApiJson(
  route: Route,
  status: number,
  body: JsonValue,
  headers?: Record<string, string>
) {
  if (process.env.E2E_MOCK_CONTRACT !== 'off') {
    apiEnvelopeSchema.parse(body);
  }

  await route.fulfill({
    status,
    contentType: 'application/json',
    headers,
    body: json(body),
  });
}
