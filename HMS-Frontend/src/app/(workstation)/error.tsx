'use client';

import { useEffect } from 'react';

/**
 * 工作站级别的错误边界
 * 
 * 捕获工作站模块内的渲染错误，保留导航栏，允许用户切换页面。
 */
export default function WorkstationError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('工作站模块错误:', error);
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4 p-8 max-w-md">
        <div className="text-5xl">🔧</div>
        <h2 className="text-lg font-semibold text-slate-900">
          页面加载出错
        </h2>
        <p className="text-slate-500 text-sm">
          当前页面遇到了问题，您可以尝试重试或返回上一页。
        </p>
        {error.digest && (
          <p className="text-xs text-slate-400">
            错误参考号: {error.digest}
          </p>
        )}
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 border border-slate-300 text-slate-700 rounded-sm hover:bg-slate-50 transition-colors text-sm"
          >
            返回
          </button>
          <button
            onClick={reset}
            className="px-4 py-2 bg-[#2E86C1] text-white rounded-sm hover:bg-blue-700 transition-colors text-sm"
          >
            重试
          </button>
        </div>
      </div>
    </div>
  );
}
