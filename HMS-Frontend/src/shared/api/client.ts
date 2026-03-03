import axios from 'axios';
import { handleUnauthorized } from '@/shared/api/auth-session';

const normalizedBaseURL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(
  /\/api\/?$/,
  ''
);

const apiClient = axios.create({
  baseURL: normalizedBaseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: normalizedBaseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<void> | null = null;

// 响应拦截器：统一处理错误
apiClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const status = error.response?.status;
    const backendMessage = error.response?.data?.message;
    if (typeof backendMessage === 'string' && backendMessage.trim()) {
      error.message = backendMessage;
    }
    if (status === 401) {
      const originalConfig = error.config as (typeof error.config & { _retry?: boolean }) | undefined;
      const url = String(originalConfig?.url ?? '');
      const isAuthEndpoint =
        url.includes('/api/auth/login') ||
        url.includes('/api/auth/refresh') ||
        url.includes('/api/auth/logout') ||
        url.includes('/api/auth/validate');

      if (originalConfig && !originalConfig._retry && !isAuthEndpoint) {
        originalConfig._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = refreshClient
              .post('/api/auth/refresh', {})
              .then(() => undefined)
              .finally(() => {
                refreshPromise = null;
              });
          }
          await refreshPromise;
          return apiClient.request(originalConfig);
        } catch {
          handleUnauthorized();
        }
      } else {
        handleUnauthorized();
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
