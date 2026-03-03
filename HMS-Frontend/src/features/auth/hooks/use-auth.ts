'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  login,
  logout,
  validateToken,
  getCurrentUser,
  isAuthenticated,
  type LoginRequest,
  type LoginResponse,
} from '../api/auth-api';

// Query keys
export const authKeys = {
  all: ['auth'] as const,
  user: () => [...authKeys.all, 'user'] as const,
  tokenValidation: () => [...authKeys.all, 'tokenValidation'] as const,
};

/**
 * 使用登录 mutation
 */
export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginRequest) => login(data),
    onSuccess: (data: LoginResponse) => {
      toast.success('登录成功', {
        description: `欢迎回来，${data.name}`,
      });
      // 重新验证 token 状态
      queryClient.invalidateQueries({ queryKey: authKeys.tokenValidation() });
    },
    onError: (error: Error) => {
      toast.error('登录失败', {
        description: error.message,
      });
    },
  });
}

/**
 * 使用登出 mutation
 */
export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      toast.success('已安全退出');
      // 清除所有查询缓存
      queryClient.clear();
      // 跳转到登录页
      window.location.replace('/login');
    },
    onError: () => {
      // 即使出错也清除本地状态
      queryClient.clear();
      window.location.replace('/login');
    },
  });
}

/**
 * 使用 Token 验证 query
 */
export function useTokenValidation() {
  return useQuery({
    queryKey: authKeys.tokenValidation(),
    queryFn: validateToken,
    enabled: isAuthenticated(), // 只在有 token 时验证
    staleTime: 5 * 60 * 1000, // 5 分钟内不重复验证
    retry: false, // 验证失败不重试
  });
}

/**
 * 使用当前用户信息
 */
export function useCurrentUser() {
  const user = getCurrentUser();
  const { data: validation, isLoading } = useTokenValidation();

  return {
    user,
    isAuthenticated: !!user && validation?.valid !== false,
    isLoading,
    validation,
  };
}

/**
 * 使用认证状态检查（用于路由守卫）
 */
export function useAuthGuard(requireAuth: boolean = true) {
  const { isAuthenticated, isLoading, user } = useCurrentUser();

  // 客户端重定向逻辑
  if (typeof window !== 'undefined') {
    if (!isLoading) {
      if (requireAuth && !isAuthenticated) {
        // 需要登录但未登录，跳转到登录页
        window.location.replace('/login');
      } else if (!requireAuth && isAuthenticated) {
        // 不需要登录但已登录，跳转到首页
        const role = user?.role?.toLowerCase();
        if (role) {
          window.location.replace(`/${role}`);
        }
      }
    }
  }

  return {
    isAuthenticated,
    isLoading,
    user,
  };
}
