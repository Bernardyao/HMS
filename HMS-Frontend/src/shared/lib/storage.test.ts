import { beforeEach, describe, expect, it, vi } from 'vitest';
import { migrateLegacyStorage, STORAGE_KEYS, versionedStorage } from './storage';

describe('storage', () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();

    const ls = window.localStorage as unknown as {
      getItem: ReturnType<typeof vi.fn>;
      setItem: ReturnType<typeof vi.fn>;
      removeItem: ReturnType<typeof vi.fn>;
      clear: ReturnType<typeof vi.fn>;
    };

    ls.getItem.mockImplementation((key: string) => store.get(key) ?? null);
    ls.setItem.mockImplementation((key: string, value: string) => {
      store.set(key, value);
    });
    ls.removeItem.mockImplementation((key: string) => {
      store.delete(key);
    });
    ls.clear.mockImplementation(() => {
      store.clear();
    });
  });

  it('versionedStorage.set/get 应读写版本化结构', () => {
    versionedStorage.set(STORAGE_KEYS.TOKEN, 't1');
    expect(versionedStorage.get<string>(STORAGE_KEYS.TOKEN)).toBe('t1');
  });

  it('versionedStorage.get 遇到旧格式字符串应清理并返回 null', () => {
    window.localStorage.setItem(STORAGE_KEYS.TOKEN, 'legacy');
    expect(versionedStorage.get<string>(STORAGE_KEYS.TOKEN)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.TOKEN)).toBeNull();
  });

  it('versionedStorage.get 遇到无法解析的 JSON 应清理并返回 null', () => {
    window.localStorage.setItem(STORAGE_KEYS.TOKEN, '{');
    expect(versionedStorage.get<string>(STORAGE_KEYS.TOKEN)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.TOKEN)).toBeNull();
  });

  it('versionedStorage.set 在版本一致时不应触发 clear', () => {
    window.localStorage.setItem('hms_storage_version', '1');
    const clearSpy = vi.spyOn(window.localStorage, 'clear');
    versionedStorage.set(STORAGE_KEYS.TOKEN, 't2');
    expect(clearSpy).not.toHaveBeenCalled();
  });

  it('migrateLegacyStorage 应迁移旧 key 到新 key', () => {
    window.localStorage.setItem('legacy_user', JSON.stringify({ id: 1, name: 'a' }));

    const user = migrateLegacyStorage(
      STORAGE_KEYS.USER,
      'legacy_user',
      (data: unknown): data is { id: number; name: string } =>
        typeof data === 'object' &&
        data !== null &&
        'id' in data &&
        typeof (data as any).id === 'number'
    );

    expect(user).toEqual({ id: 1, name: 'a' });
    expect(window.localStorage.getItem('legacy_user')).toBeNull();
    expect(versionedStorage.get<{ id: number; name: string }>(STORAGE_KEYS.USER)).toEqual({ id: 1, name: 'a' });
  });

  it('migrateLegacyStorage 在旧数据不可解析时应返回 null', () => {
    window.localStorage.setItem('legacy_user', '{');
    const res = migrateLegacyStorage(STORAGE_KEYS.USER, 'legacy_user', (_): _ is { id: number } => true);
    expect(res).toBeNull();
  });
});
