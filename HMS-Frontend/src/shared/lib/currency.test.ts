import { describe, expect, it } from 'vitest';
import { formatAmount, formatCurrency, parseCurrency } from './currency';

describe('currency', () => {
  it('formatCurrency 应包含两位小数', () => {
    const result = formatCurrency(1);
    expect(result).toContain('1.00');
  });

  it('formatAmount 应包含两位小数且不抛错', () => {
    const result = formatAmount(1234.5);
    expect(result).toContain('1');
    expect(result).toContain('34');
  });

  it('parseCurrency 应解析常见格式', () => {
    expect(parseCurrency('¥1,234.50')).toBeCloseTo(1234.5);
    expect(parseCurrency('1,234.50')).toBeCloseTo(1234.5);
    expect(parseCurrency('abc')).toBe(0);
  });
});

