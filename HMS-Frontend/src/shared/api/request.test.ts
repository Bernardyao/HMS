import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { z } from 'zod'
import { request, requestAdapt, requestContract, requestContractAdapt } from './request'
import { ApiError } from './errors'

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>
}

function setNodeEnv(value: string | undefined) {
  Object.defineProperty(process.env, 'NODE_ENV', { value, configurable: true, writable: true, enumerable: true })
}

describe('shared/api/request', () => {
  const originalNodeEnv = process.env.NODE_ENV

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    setNodeEnv(originalNodeEnv)
    vi.restoreAllMocks()
  })

  it('request: 解包后端 envelope 并返回 data', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { ok: true } })
    await expect(request<{ ok: boolean }>({ url: '/api/x' })).resolves.toEqual({ ok: true })
    expect(apiClientMock.request).toHaveBeenCalledWith(expect.objectContaining({ timeout: 10_000 }))
  })

  it('request: code 非 200 时抛出 message', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 400, message: 'bad' })
    await expect(request({ url: '/api/x' })).rejects.toThrow('bad')
  })

  it('request: 支持覆盖 timeoutMs 与 signal', async () => {
    const ac = new AbortController()
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { ok: true } })
    await request({ url: '/api/x', timeoutMs: 123, signal: ac.signal })
    expect(apiClientMock.request).toHaveBeenCalledWith(
      expect.objectContaining({ timeout: 123, signal: ac.signal })
    )
  })

  it('request: 发生 axios timeout 时应归一化为 ApiError(TIMEOUT)', async () => {
    apiClientMock.request.mockRejectedValueOnce({ code: 'ECONNABORTED', message: 'timeout', isAxiosError: true })
    await expect(request({ url: '/api/x' })).rejects.toMatchObject({ name: 'ApiError', kind: 'TIMEOUT', isRetryable: true })
  })

  it('request: 非 envelope 响应直接返回', async () => {
    apiClientMock.request.mockResolvedValueOnce({ hello: 'world' })
    await expect(request<{ hello: string }>({ url: '/api/x' })).resolves.toEqual({ hello: 'world' })
  })

  it('requestAdapt: 使用 adapter 转换数据', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: 1 } })
    const out = await requestAdapt({ url: '/api/x' }, (data) => Number((data as any).n) + 1)
    expect(out).toBe(2)
  })

  it('requestAdapt: data 缺失时抛出 INVALID_RESPONSE', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200 })
    await expect(requestAdapt({ url: '/api/x' }, (d) => d as any)).rejects.toBeInstanceOf(ApiError)

    apiClientMock.request.mockResolvedValueOnce({ code: 200 })
    await expect(requestAdapt({ url: '/api/x' }, (d) => d as any)).rejects.toMatchObject({ kind: 'INVALID_RESPONSE' })
  })

  it('requestContract: 在 development 下契约不匹配会抛错', async () => {
    setNodeEnv('development')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: '1' } })
    const schema = z.object({ n: z.number() })
    await expect(requestContract({ url: '/api/x' }, schema)).rejects.toThrow('API 响应不符合契约')
  })

  it('requestContract: 在非 development 下契约不匹配会降级返回原始数据', async () => {
    setNodeEnv('test')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: '1' } })
    const schema = z.object({ n: z.number() })
    await expect(requestContract({ url: '/api/x' }, schema)).resolves.toEqual({ n: '1' })
  })

  it('requestContractAdapt: 先适配后契约校验', async () => {
    setNodeEnv('development')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: '2' } })
    const schema = z.object({ n: z.number() })
    const out = await requestContractAdapt(
      { url: '/api/x' },
      schema,
      (data) => ({ n: Number((data as any).n) })
    )
    expect(out).toEqual({ n: 2 })
  })

  it('requestContractAdapt: 适配结果为 null 时抛出 INVALID_RESPONSE', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: 1 } })
    const schema = z.object({ n: z.number() })
    await expect(requestContractAdapt({ url: '/api/x' }, schema, () => null as any)).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'INVALID_RESPONSE',
    })
  })

  it('requestContractAdapt: development 下契约不匹配应抛出 CONTRACT', async () => {
    setNodeEnv('development')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: 'x' } })
    const schema = z.object({ n: z.number() })
    await expect(requestContractAdapt({ url: '/api/x' }, schema, (d) => d as any)).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'CONTRACT',
    })
  })
})
