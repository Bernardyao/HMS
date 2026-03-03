import { versionedStorage, STORAGE_KEYS } from '@/shared/lib/storage';

export function clearAuthSession() {
  versionedStorage.remove(STORAGE_KEYS.USER);
}

export function redirectToLogin() {
  if (typeof window === 'undefined') return;
  if (process.env.NODE_ENV === 'test') return;
  if (window.location.pathname === '/login') return;
  try {
    window.location.replace('/login');
  } catch {
    return;
  }
}

export function handleUnauthorized() {
  clearAuthSession();
  redirectToLogin();
}
