/**
 * 日志工具
 * - 开发环境：输出所有日志
 * - 生产环境：只输出 warn 和 error
 */

const isDev = process.env.NODE_ENV === 'development';

function sanitizeArg(arg: unknown) {
  if (arg instanceof Error) {
    return `${arg.name}: ${arg.message}`;
  }
  if (arg === null || arg === undefined) {
    return arg;
  }
  const type = typeof arg;
  if (type === 'string' || type === 'number' || type === 'boolean') {
    return arg;
  }
  if (Array.isArray(arg)) {
    return `[Array(${arg.length})]`;
  }
  if (type === 'object') {
    return '[Object]';
  }
  return String(arg);
}

/**
 * 创建带命名空间的日志记录器
 */
export function createLogger(namespace: string) {
  const prefix = `[${namespace}]`;

  return {
    /**
     * 调试日志（仅开发环境）
     */
    debug: (...args: unknown[]) => {
      if (isDev) {
        console.debug(prefix, ...args);
      }
    },

    /**
     * 普通日志（仅开发环境）
     */
    log: (...args: unknown[]) => {
      if (isDev) {
        console.log(prefix, ...args);
      }
    },

    /**
     * 信息日志（仅开发环境）
     */
    info: (...args: unknown[]) => {
      if (isDev) {
        console.info(prefix, ...args);
      }
    },

    /**
     * 警告日志（所有环境）
     */
    warn: (...args: unknown[]) => {
      console.warn(prefix, ...(isDev ? args : args.map(sanitizeArg)));
    },

    /**
     * 错误日志（所有环境）
     */
    error: (...args: unknown[]) => {
      console.error(prefix, ...(isDev ? args : args.map(sanitizeArg)));
    },
  };
}

/**
 * 全局日志记录器
 */
export const logger = createLogger('HMS');
