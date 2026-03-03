'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut } from 'lucide-react';
import { versionedStorage, STORAGE_KEYS } from '@/shared/lib/storage';
import { useLogout } from '@/features/auth';

interface UserInfo {
  name: string;
  role: string;
}

const DEFAULT_USER: UserInfo = { name: '医护人员', role: 'STAFF' };

// 用户数据校验函数
function isValidUserInfo(data: unknown): data is UserInfo {
  return (
    typeof data === 'object' &&
    data !== null &&
    'name' in data &&
    typeof (data as Record<string, unknown>).name === 'string' &&
    'role' in data &&
    typeof (data as Record<string, unknown>).role === 'string'
  );
}

export function WorkstationHeader() {
  const [user, setUser] = useState<UserInfo>(DEFAULT_USER);
  // 使用 useSyncExternalStore 模式避免 hydration 不匹配
  const [isClient, setIsClient] = useState(false);
  const logoutMutation = useLogout();

  // Client-side initialization - 使用微任务避免同步 setState
  useEffect(() => {
    const loadUser = () => {
      const userData = versionedStorage.get<UserInfo>(STORAGE_KEYS.USER);
      if (userData && isValidUserInfo(userData)) {
        setUser(userData);
      } else {
        // 尝试兼容旧格式
        try {
          const legacyStored = localStorage.getItem('user');
          if (legacyStored && legacyStored !== 'undefined') {
            const parsed = JSON.parse(legacyStored);
            if (isValidUserInfo(parsed)) {
              setUser(parsed);
              // 迁移到新格式
              versionedStorage.set(STORAGE_KEYS.USER, parsed);
              localStorage.removeItem('user');
            }
          }
        } catch {
          // 静默处理错误
        }
      }
    };
    
    // 使用 Promise.resolve 延迟到下一个微任务
    Promise.resolve().then(() => {
      setIsClient(true);
      loadUser();
    });
    
    // Listen for storage changes
    const handleStorage = () => loadUser();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  // Format date consistently to avoid hydration mismatch
  const formatDate = (date: Date) => {
    return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
  };

  // Prevent hydration mismatch by rendering placeholder during SSR
  if (!isClient) {
    return (
      <header className="flex h-14 items-center gap-4 border-b bg-white px-6">
        <div className="flex-1">
          <h1 className="text-sm font-medium text-slate-500">
            {formatDate(new Date())} ｜ 值班中
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-700">加载中...</span>
          <Button
            variant="ghost"
            className="relative h-8 w-8 rounded-full"
            aria-label="用户菜单"
          >
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-blue-100 text-blue-600">?</AvatarFallback>
            </Avatar>
          </Button>
        </div>
      </header>
    );
  }

  return (
    <header className="flex h-14 items-center gap-4 border-b bg-white px-6">
      <div className="flex-1">
        <h1 className="text-sm font-medium text-slate-500">
          {formatDate(new Date())} ｜ 值班中
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-slate-700">
          {user.name}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="relative h-8 w-8 rounded-full"
              aria-label={`${user.name} 的用户菜单`}
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src="/avatars/01.png" alt={user.name} />
                <AvatarFallback className="bg-blue-100 text-blue-600">
                  {user.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user.name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user.role}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="mr-2 h-4 w-4" />
              <span>退出登录</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
