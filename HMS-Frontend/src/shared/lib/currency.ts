/**
 * 货币格式化工具
 */

/**
 * 将数字格式化为货币字符串
 * @param value 数值
 * @param currency 货币代码，默认 CNY
 * @returns 格式化后的货币字符串
 */
export function formatCurrency(value: number, currency: string = 'CNY'): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * 将数字格式化为人民币字符串（不带货币符号）
 * @param value 数值
 * @returns 格式化后的金额字符串
 */
export function formatAmount(value: number): string {
  return new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * 解析货币字符串为数字
 * @param value 货币字符串
 * @returns 数值
 */
export function parseCurrency(value: string): number {
  const cleaned = value.replace(/[^\d.-]/g, '');
  return parseFloat(cleaned) || 0;
}
