import { createLogger } from './logger';

const logger = createLogger('Storage');

/**
 * 带版本控制的 localStorage 管理工具
 * 解决数据结构变更时的兼容性问题
 */

const STORAGE_VERSION = 1;
const VERSION_KEY = 'hms_storage_version';

interface StorageItem<T> {
  v: number;
  data: T;
  timestamp: number;
}

/**
 * 检查存储版本，必要时清除过期数据
 */
function checkVersion(): void {
  if (typeof window === 'undefined') return;
  
  const currentVersion = localStorage.getItem(VERSION_KEY);
  if (currentVersion !== String(STORAGE_VERSION)) {
    // 版本升级时清除旧数据
    localStorage.clear();
    localStorage.setItem(VERSION_KEY, String(STORAGE_VERSION));
    logger.info('存储版本已更新，已清除旧数据');
  }
}

/**
 * 带版本控制的存储
 */
export const versionedStorage = {
  /**
   * 存储数据
   */
  set<T>(key: string, data: T): void {
    if (typeof window === 'undefined') return;
    
    checkVersion();
    const item: StorageItem<T> = {
      v: STORAGE_VERSION,
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(key, JSON.stringify(item));
  },

  /**
   * 获取数据
   * @returns 数据或 null（如果不存在或版本不匹配）
   */
  get<T>(key: string): T | null {
    if (typeof window === 'undefined') return null;
    
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;

      // 尝试解析为版本控制格式
      const parsed: StorageItem<T> = JSON.parse(stored);
      
      // 如果解析成功但不是对象（可能是旧格式的纯字符串被错误解析）
      // 或者没有版本号字段，说明是旧格式
      if (typeof parsed !== 'object' || parsed === null || !('v' in parsed)) {
        logger.debug(`${key} 是旧格式数据，需要重新存储`);
        // 旧格式数据，清除它
        localStorage.removeItem(key);
        return null;
      }
      
      // 版本校验
      if (parsed.v !== STORAGE_VERSION) {
        logger.debug(`${key} 版本不匹配 (存储: ${parsed.v}, 期望: ${STORAGE_VERSION})`);
        localStorage.removeItem(key);
        return null;
      }

      return parsed.data;
    } catch {
      // JSON 解析失败，可能是旧格式的纯字符串
      logger.debug(`${key} 解析失败，可能是旧格式`);
      localStorage.removeItem(key);
      return null;
    }
  },

  /**
   * 移除数据
   */
  remove(key: string): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(key);
  },

  /**
   * 清空所有数据
   */
  clear(): void {
    if (typeof window === 'undefined') return;
    localStorage.clear();
  },
};

/**
 * 兼容旧版存储的迁移工具
 * 用于从旧格式迁移到新格式
 */
export function migrateLegacyStorage<T>(
  key: string,
  legacyKey: string,
  validator: (data: unknown) => data is T
): T | null {
  if (typeof window === 'undefined') return null;

  // 先尝试读取新格式
  const newData = versionedStorage.get<T>(key);
  if (newData !== null) return newData;

  // 尝试读取旧格式
  const legacy = localStorage.getItem(legacyKey);
  if (!legacy) return null;

  try {
    const parsed = JSON.parse(legacy);
    if (validator(parsed)) {
      // 迁移到新格式
      versionedStorage.set(key, parsed);
      localStorage.removeItem(legacyKey);
      return parsed;
    }
  } catch (e) {
    logger.error(`迁移 ${legacyKey} 失败`, e);
  }

  return null;
}

// 常用存储键名
export const STORAGE_KEYS = {
  TOKEN: 'hms_token',
  USER: 'hms_user',
} as const;
