'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo } from 'react';
import { parseError } from '@/shared/api/error-codes';
import { isRetryableApiError } from '@/shared/api/errors';

// 创建 QueryClient 的工厂函数，确保配置一致性
export function createQueryClient() {
  return new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 2 * 60 * 1000, // 2 minutes
            gcTime: 10 * 60 * 1000,   // 10 minutes
            refetchOnWindowFocus: false,
            // 智能重试策略
            retry: (failureCount, error) => {
              const { shouldReauth } = parseError(error);
              
              // 需要重新登录的错误不重试
              if (shouldReauth) {
                return false;
              }
              
              // 只重试可重试的错误，最多3次
              return isRetryableApiError(error) && failureCount < 3;
            },
            // 重试延迟：指数退避
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
          },
          mutations: {
            // Mutation 重试策略
            retry: (failureCount, error) => {
              const { shouldReauth } = parseError(error);
              
              if (shouldReauth) {
                return false;
              }
              
              // Mutation 只重试 1 次
              return isRetryableApiError(error) && failureCount < 1;
            },
            retryDelay: 1000,
          },
        },
      });
}

export default function Providers({ children }: { children: React.ReactNode }) {
  // 使用 useMemo 确保 QueryClient 实例在组件生命周期内只创建一次
  // 避免因组件重新渲染而创建多个实例
  const queryClient = useMemo(() => createQueryClient(), []);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
