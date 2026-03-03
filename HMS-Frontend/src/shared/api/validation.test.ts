import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { z } from 'zod'
import { fetchWithAdapt, fetchWithValidation, fetchWithValidationAndAdapt } from './validation'

const apiClientMock = (globalThis as any).__apiClientMock as {
  request: ReturnType<typeof vi.fn>
}

function setNodeEnv(value: string | undefined) {
  Object.defineProperty(process.env, 'NODE_ENV', { value, configurable: true, writable: true, enumerable: true })
}

describe('shared/api/validation', () => {
  const originalNodeEnv = process.env.NODE_ENV

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    setNodeEnv(originalNodeEnv)
    vi.restoreAllMocks()
  })

  it('fetchWithValidation: 将 Headers/body 转换为 request 参数', async () => {
    const captured: any[] = []
    apiClientMock.request.mockImplementationOnce(async (cfg: unknown) => {
      captured.push(cfg)
      return { code: 200, data: { ok: true } }
    })

    const schema = z.object({ ok: z.boolean() })
    const headers = new Headers({ 'X-Test': '1' })
    await fetchWithValidation('/api/x', schema, {
      method: 'POST',
      headers,
      body: JSON.stringify({ a: 1 }),
    })

    expect(captured[0]).toEqual(
      expect.objectContaining({
        method: 'POST',
        url: '/api/x',
        headers: { 'x-test': '1' },
        data: { a: 1 },
      })
    )
  })

  it('fetchWithValidation: body 非 JSON 时按字符串透传', async () => {
    const captured: any[] = []
    apiClientMock.request.mockImplementationOnce(async (cfg: unknown) => {
      captured.push(cfg)
      return { code: 200, data: { ok: true } }
    })

    const schema = z.object({ ok: z.boolean() })
    await fetchWithValidation('/api/x', schema, {
      method: 'POST',
      headers: [['X-Test', '1']],
      body: 'not-json',
    })

    expect(captured[0]).toEqual(
      expect.objectContaining({
        headers: { 'X-Test': '1' },
        data: 'not-json',
      })
    )
  })

  it('fetchWithValidation: data 缺失时抛出格式异常', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: null })
    const schema = z.object({ ok: z.boolean() })
    await expect(fetchWithValidation('/api/x', schema)).rejects.toThrow('API 响应格式异常')
  })

  it('fetchWithValidation: development 下契约不匹配会抛错', async () => {
    setNodeEnv('development')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { ok: 'yes' } })
    const schema = z.object({ ok: z.boolean() })
    await expect(fetchWithValidation('/api/x', schema)).rejects.toThrow('API 响应不符合契约')
  })

  it('fetchWithValidation: 非 development 下契约不匹配会降级返回原始数据', async () => {
    setNodeEnv('test')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { ok: 'yes' } })
    const schema = z.object({ ok: z.boolean() })
    await expect(fetchWithValidation('/api/x', schema)).resolves.toEqual({ ok: 'yes' })
  })

  it('fetchWithAdapt: 仅适配不校验', async () => {
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: '1' } })
    const out = await fetchWithAdapt('/api/x', (d) => Number((d as any).n))
    expect(out).toBe(1)
  })

  it('fetchWithValidationAndAdapt: 先适配后校验', async () => {
    setNodeEnv('development')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: '2' } })
    const schema = z.object({ n: z.number() })
    const out = await fetchWithValidationAndAdapt('/api/x', schema, (d) => ({ n: Number((d as any).n) }))
    expect(out).toEqual({ n: 2 })
  })

  it('fetchWithValidationAndAdapt: development 下校验失败抛错，非 development 降级', async () => {
    setNodeEnv('development')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: 'x' } })
    const schema = z.object({ n: z.number() })
    await expect(fetchWithValidationAndAdapt('/api/x', schema, (d) => ({ n: (d as any).n }))).rejects.toThrow(
      'API 响应不符合契约'
    )

    setNodeEnv('test')
    apiClientMock.request.mockResolvedValueOnce({ code: 200, data: { n: 'x' } })
    await expect(fetchWithValidationAndAdapt('/api/x', schema, (d) => ({ n: (d as any).n }))).resolves.toEqual({
      n: 'x',
    })
  })
})
