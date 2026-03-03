import { describe, expect, it } from 'vitest';
import { cn, formatCurrency, formatDate } from './utils';

describe('utils', () => {
  it('cn 应合并 className', () => {
    expect(cn('a', 'b')).toContain('a');
    expect(cn('a', 'b')).toContain('b');
  });

  it('formatCurrency 应输出两位小数', () => {
    expect(formatCurrency(1)).toBe('¥1.00');
  });

  it('formatDate 应输出中文日期', () => {
    const result = formatDate(new Date('2026-02-11T00:00:00.000Z'));
    expect(result).toContain('2026');
    expect(result).toContain('2');
    expect(result).toContain('11');
  });
});

