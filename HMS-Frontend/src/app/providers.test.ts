import { describe, it, expect } from 'vitest'
import { ApiError } from '@/shared/api/errors'
import { createQueryClient } from './providers'

describe('app/providers', () => {
  it('queries.retry 应对 TIMEOUT 重试且最多 3 次', () => {
    const qc = createQueryClient()
    const defaults = (qc as any).getDefaultOptions?.() ?? (qc as any).defaultOptions
    const retry = defaults.queries.retry as (failureCount: number, error: unknown) => boolean

    const err = new ApiError({ kind: 'TIMEOUT', message: 't', isRetryable: true })
    expect(retry(0, err)).toBe(true)
    expect(retry(2, err)).toBe(true)
    expect(retry(3, err)).toBe(false)
  })

  it('queries.retry 对 ABORT/401 不重试', () => {
    const qc = createQueryClient()
    const defaults = (qc as any).getDefaultOptions?.() ?? (qc as any).defaultOptions
    const retry = defaults.queries.retry as (failureCount: number, error: unknown) => boolean

    const abort = new ApiError({ kind: 'ABORT', message: 'canceled', isRetryable: false })
    expect(retry(0, abort)).toBe(false)

    const unauthorized = new ApiError({ kind: 'HTTP', message: '401', status: 401, isRetryable: false })
    expect(retry(0, unauthorized)).toBe(false)
  })

  it('mutations.retry 只重试 1 次', () => {
    const qc = createQueryClient()
    const defaults = (qc as any).getDefaultOptions?.() ?? (qc as any).defaultOptions
    const retry = defaults.mutations.retry as (failureCount: number, error: unknown) => boolean

    const err = new ApiError({ kind: 'NETWORK', message: 'net', isRetryable: true })
    expect(retry(0, err)).toBe(true)
    expect(retry(1, err)).toBe(false)
  })
})

