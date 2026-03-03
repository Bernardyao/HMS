/**
 * API 错误码定义
 * 前后端共享的错误码体系
 */

export enum ApiErrorCode {
  // 认证相关 (AUTH)
  TOKEN_EXPIRED = 'AUTH_001',
  TOKEN_INVALID = 'AUTH_002',
  PERMISSION_DENIED = 'AUTH_003',
  LOGIN_FAILED = 'AUTH_004',
  
  // 业务错误 (BUSINESS)
  PATIENT_NOT_FOUND = 'BIZ_001',
  DOCTOR_NOT_FOUND = 'BIZ_002',
  REGISTRATION_NOT_FOUND = 'BIZ_003',
  PRESCRIPTION_NOT_FOUND = 'BIZ_004',
  MEDICAL_RECORD_NOT_FOUND = 'BIZ_005',
  
  // 状态错误 (STATUS)
  INVALID_STATUS_TRANSITION = 'STATUS_001',
  REGISTRATION_ALREADY_CANCELLED = 'STATUS_002',
  REGISTRATION_ALREADY_COMPLETED = 'STATUS_003',
  
  // 数据验证 (VALIDATION)
  INVALID_PARAMETER = 'VAL_001',
  MISSING_REQUIRED_FIELD = 'VAL_002',
  INVALID_FORMAT = 'VAL_003',
  
  // 系统错误 (SYSTEM)
  INTERNAL_ERROR = 'SYS_001',
  SERVICE_UNAVAILABLE = 'SYS_002',
  DATABASE_ERROR = 'SYS_003',
}

/**
 * 错误码对应的中文提示
 */
export const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  [ApiErrorCode.TOKEN_EXPIRED]: '登录已过期，请重新登录',
  [ApiErrorCode.TOKEN_INVALID]: '登录状态无效，请重新登录',
  [ApiErrorCode.PERMISSION_DENIED]: '您没有权限执行此操作',
  [ApiErrorCode.LOGIN_FAILED]: '用户名或密码错误',
  
  [ApiErrorCode.PATIENT_NOT_FOUND]: '患者不存在',
  [ApiErrorCode.DOCTOR_NOT_FOUND]: '医生不存在',
  [ApiErrorCode.REGISTRATION_NOT_FOUND]: '挂号记录不存在',
  [ApiErrorCode.PRESCRIPTION_NOT_FOUND]: '处方不存在',
  [ApiErrorCode.MEDICAL_RECORD_NOT_FOUND]: '病历不存在',
  
  [ApiErrorCode.INVALID_STATUS_TRANSITION]: '无效的状态变更',
  [ApiErrorCode.REGISTRATION_ALREADY_CANCELLED]: '该挂号已取消',
  [ApiErrorCode.REGISTRATION_ALREADY_COMPLETED]: '该挂号已完成',
  
  [ApiErrorCode.INVALID_PARAMETER]: '参数错误',
  [ApiErrorCode.MISSING_REQUIRED_FIELD]: '缺少必填字段',
  [ApiErrorCode.INVALID_FORMAT]: '数据格式错误',
  
  [ApiErrorCode.INTERNAL_ERROR]: '系统内部错误',
  [ApiErrorCode.SERVICE_UNAVAILABLE]: '服务暂时不可用',
  [ApiErrorCode.DATABASE_ERROR]: '数据库错误',
};

/**
 * 是否需要重新登录的错误码
 */
export const REAUTH_ERROR_CODES = [
  ApiErrorCode.TOKEN_EXPIRED,
  ApiErrorCode.TOKEN_INVALID,
];

/**
 * 是否应该重试的错误码
 */
export const RETRYABLE_ERROR_CODES = [
  ApiErrorCode.SERVICE_UNAVAILABLE,
  ApiErrorCode.DATABASE_ERROR,
  ApiErrorCode.INTERNAL_ERROR,
];

/**
 * 解析错误信息
 */
export function parseError(error: unknown): { 
  message: string; 
  code?: ApiErrorCode;
  shouldReauth: boolean;
  shouldRetry: boolean;
} {
  const defaultResult = {
    message: '操作失败，请稍后重试',
    shouldReauth: false,
    shouldRetry: true,
  };

  if (error && typeof error === 'object') {
    const anyError = error as {
      message?: unknown;
      response?: { status?: unknown };
      status?: unknown;
    };
    const status =
      (typeof anyError.response?.status === 'number' ? anyError.response?.status : undefined) ??
      (typeof anyError.status === 'number' ? anyError.status : undefined);

    if (status === 401 || status === 403) {
      return {
        message: '登录已过期，请重新登录',
        shouldReauth: true,
        shouldRetry: false,
      };
    }

    if (typeof anyError.message === 'string') {
      const message = anyError.message;
    
      const codeMatch = message.match(/^\[(\w+_\d+)\]/);
      if (codeMatch) {
        const code = codeMatch[1] as ApiErrorCode;
        return {
          message: ERROR_MESSAGES[code] || message.replace(/^\[\w+_\d+\]\s*/, ''),
          code,
          shouldReauth: REAUTH_ERROR_CODES.includes(code),
          shouldRetry: RETRYABLE_ERROR_CODES.includes(code),
        };
      }
    
      if (message.includes('401') || message.includes('403')) {
        return {
          message: '登录已过期，请重新登录',
          shouldReauth: true,
          shouldRetry: false,
        };
      }
    
      return {
        message,
        shouldReauth: false,
        shouldRetry: true,
      };
    }
  }

  return defaultResult;
}
