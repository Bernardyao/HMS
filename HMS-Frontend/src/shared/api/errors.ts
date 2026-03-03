export type ApiErrorKind =
  | 'BACKEND'
  | 'HTTP'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'ABORT'
  | 'INVALID_RESPONSE'
  | 'CONTRACT'
  | 'UNKNOWN'

export type ApiErrorDetails = {
  kind: ApiErrorKind
  message: string
  url?: string
  method?: string
  status?: number
  backendCode?: number
  isRetryable?: boolean
  cause?: unknown
}

export class ApiError extends Error {
  kind: ApiErrorKind
  url?: string
  method?: string
  status?: number
  backendCode?: number
  isRetryable: boolean
  cause?: unknown

  constructor(details: ApiErrorDetails) {
    super(details.message)
    this.name = 'ApiError'
    this.kind = details.kind
    this.url = details.url
    this.method = details.method
    this.status = details.status
    this.backendCode = details.backendCode
    this.isRetryable = Boolean(details.isRetryable)
    this.cause = details.cause
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

export function isApiError(error: unknown): error is ApiError {
  if (!isRecord(error)) return false
  return error.name === 'ApiError'
}

export function isRetryableApiError(error: unknown): boolean {
  if (isApiError(error)) return error.isRetryable

  const err = isRecord(error) ? error : null
  const response = err && isRecord(err.response) ? err.response : null
  const status =
    (response && typeof response.status === 'number' ? response.status : undefined) ??
    (err && typeof err.status === 'number' ? err.status : undefined)
  if (typeof status === 'number') return status >= 500 || status === 429

  const code = err && typeof err.code === 'string' ? err.code : undefined
  if (code === 'ECONNABORTED') return true

  return false
}

function inferRetryableFromStatus(status?: number) {
  if (!status) return false
  if (status === 429) return true
  return status >= 500
}

export function normalizeApiError(input: unknown, context?: { url?: string; method?: string }): ApiError {
  if (isApiError(input)) return input

  const err = isRecord(input) ? input : {}
  const response = isRecord(err.response) ? err.response : undefined
  const status = typeof response?.status === 'number' ? response.status : undefined
  const code = typeof err.code === 'string' ? err.code : undefined
  const message = typeof err.message === 'string' && err.message.trim() ? err.message : '请求失败'

  if (code === 'ERR_CANCELED') {
    return new ApiError({
      kind: 'ABORT',
      message,
      url: context?.url,
      method: context?.method,
      isRetryable: false,
      cause: input,
    })
  }

  if (code === 'ECONNABORTED') {
    return new ApiError({
      kind: 'TIMEOUT',
      message,
      url: context?.url,
      method: context?.method,
      isRetryable: true,
      cause: input,
    })
  }

  if (typeof status === 'number') {
    return new ApiError({
      kind: 'HTTP',
      message,
      url: context?.url,
      method: context?.method,
      status,
      isRetryable: inferRetryableFromStatus(status),
      cause: input,
    })
  }

  if (Boolean(err.isAxiosError)) {
    return new ApiError({
      kind: 'NETWORK',
      message,
      url: context?.url,
      method: context?.method,
      isRetryable: true,
      cause: input,
    })
  }

  return new ApiError({
    kind: 'UNKNOWN',
    message,
    url: context?.url,
    method: context?.method,
    isRetryable: false,
    cause: input,
  })
}
