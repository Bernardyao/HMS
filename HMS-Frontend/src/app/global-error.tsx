'use client';

import { useEffect } from 'react';

/**
 * 全局错误边界
 * 
 * 捕获整个应用未处理的 React 渲染错误，避免白屏。
 * 符合 Next.js App Router 规范。
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 上报错误到监控系统（如 Sentry）
    console.error('全局未捕获错误:', error);
  }, [error]);

  return (
    <html lang="zh-CN">
      <body className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-center space-y-4 p-8 max-w-md">
          <div className="text-6xl">⚠️</div>
          <h2 className="text-xl font-semibold text-slate-900">
            系统遇到了问题
          </h2>
          <p className="text-slate-500 text-sm">
            抱歉，系统发生了未预期的错误。请尝试刷新页面，如果问题持续存在，请联系信息科。
          </p>
          {error.digest && (
            <p className="text-xs text-slate-400">
              错误参考号: {error.digest}
            </p>
          )}
          <button
            onClick={reset}
            className="px-6 py-2 bg-[#2E86C1] text-white rounded-sm hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            重试
          </button>
        </div>
      </body>
    </html>
  );
}
