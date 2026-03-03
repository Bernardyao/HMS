import { describe, it, expect } from 'vitest'
import { ApiError, isApiError, isRetryableApiError, normalizeApiError } from './errors'

describe('shared/api/errors', () => {
  it('ApiError 应携带 kind 与 isRetryable', () => {
    const err = new ApiError({ kind: 'BACKEND', message: 'x', isRetryable: true })
    expect(err.kind).toBe('BACKEND')
    expect(err.isRetryable).toBe(true)
    expect(isApiError(err)).toBe(true)
    expect(isApiError({})).toBe(false)
  })

  it('isRetryableApiError 对未知对象按 status 判断', () => {
    expect(isRetryableApiError({ response: { status: 500 } })).toBe(true)
    expect(isRetryableApiError({ response: { status: 429 } })).toBe(true)
    expect(isRetryableApiError({ response: { status: 400 } })).toBe(false)
    expect(isRetryableApiError({ code: 'ECONNABORTED' })).toBe(true)
    expect(isRetryableApiError({})).toBe(false)
  })

  it('normalizeApiError 能识别 timeout/abort/http/network', () => {
    const timeout = normalizeApiError({ code: 'ECONNABORTED', message: 'timeout' }, { url: '/u', method: 'GET' })
    expect(timeout.kind).toBe('TIMEOUT')
    expect(timeout.isRetryable).toBe(true)

    const abort = normalizeApiError({ code: 'ERR_CANCELED', message: 'canceled' })
    expect(abort.kind).toBe('ABORT')

    const http = normalizeApiError({ response: { status: 503 }, message: 'x' })
    expect(http.kind).toBe('HTTP')
    expect(http.isRetryable).toBe(true)

    const http400 = normalizeApiError({ response: { status: 400 }, message: 'bad' })
    expect(http400.kind).toBe('HTTP')
    expect(http400.isRetryable).toBe(false)

    const network = normalizeApiError({ isAxiosError: true, message: 'net' })
    expect(network.kind).toBe('NETWORK')
    expect(network.isRetryable).toBe(true)

    const unknown = normalizeApiError(123 as any)
    expect(unknown.kind).toBe('UNKNOWN')
    expect(unknown.message).toBe('请求失败')
  })
})
