import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import useDebounce from './use-debounce';

describe('useDebounce Hook', () => {
  it('应该在指定延迟后返回防抖值', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: 'initial', delay: 100 } }
    );

    expect(result.current).toBe('initial');

    rerender({ value: 'changed', delay: 100 });
    expect(result.current).toBe('initial'); // 延迟前应保持原值

    // 等待防抖延迟
    await waitFor(() => {
      expect(result.current).toBe('changed');
    }, { timeout: 200 });
  });

  it('应该在多次快速变化时只取最后一次的值', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      { initialProps: { value: '', delay: 100 } }
    );

    // 快速多次修改值
    rerender({ value: 'a', delay: 100 });
    rerender({ value: 'ab', delay: 100 });
    rerender({ value: 'abc', delay: 100 });

    // 等待防抖延迟
    await waitFor(() => {
      expect(result.current).toBe('abc');
    }, { timeout: 200 });
  });

  it('应该使用默认延迟值300ms', async () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value),
      { initialProps: { value: 'test' } }
    );

    rerender({ value: 'updated' });
    
    // 等待默认防抖延迟（300ms）+ 缓冲时间
    await waitFor(() => {
      expect(result.current).toBe('updated');
    }, { timeout: 1000 });
  });
});
