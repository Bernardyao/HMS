'use client';

import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SysUser, USER_ROLES, USER_STATUS_OPTIONS } from '../types';
import { Edit, MoreHorizontal, Trash2, Key } from 'lucide-react';

interface UserTableProps {
  users: SysUser[];
  isLoading?: boolean;
  onEdit?: (user: SysUser) => void;
  onDelete?: (user: SysUser) => void;
  onToggleStatus?: (user: SysUser, status: 0 | 1) => void;
  onResetPassword?: (user: SysUser) => void;
}

const getRoleBadge = (role: string) => {
  const config = USER_ROLES.find(r => r.value === role);
  if (!config) return <Badge variant="outline">{role}</Badge>;
  
  const variantMap: Record<string, 'default' | 'destructive' | 'secondary' | 'outline'> = {
    'default': 'default',
    'destructive': 'destructive',
    'secondary': 'secondary',
    'outline': 'outline',
  };
  
  return (
    <Badge variant={variantMap[config.color] || 'default'}>
      {config.label}
    </Badge>
  );
};

const getStatusBadge = (status: 0 | 1) => {
  const config = USER_STATUS_OPTIONS.find(s => s.value === status);
  if (!config) return null;
  
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  );
};

export function UserTable({
  users,
  isLoading,
  onEdit,
  onDelete,
  onToggleStatus,
  onResetPassword,
}: UserTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-muted-foreground">
        暂无用户数据
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">ID</TableHead>
            <TableHead>用户名</TableHead>
            <TableHead>姓名</TableHead>
            <TableHead className="w-[100px]">角色</TableHead>
            <TableHead>科室</TableHead>
            <TableHead className="w-[90px]">状态</TableHead>
            <TableHead>创建时间</TableHead>
            <TableHead className="w-[100px]">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-mono text-xs">
                #{user.id}
              </TableCell>
              <TableCell>
                <span className="text-sm font-medium">{user.username}</span>
              </TableCell>
              <TableCell>
                <span className="text-sm">{user.realName || '-'}</span>
              </TableCell>
              <TableCell>
                {getRoleBadge(user.role)}
              </TableCell>
              <TableCell>
                <span className="text-sm text-muted-foreground">
                  {user.departmentName || '-'}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {getStatusBadge(user.status)}
                  <Switch
                    checked={user.status === 1}
                    onCheckedChange={(checked) => 
                      onToggleStatus?.(user, checked ? 1 : 0)
                    }
                  />
                </div>
              </TableCell>
              <TableCell>
                <span className="text-xs text-muted-foreground">
                  {user.createdAt 
                    ? format(new Date(user.createdAt), 'yyyy-MM-dd', { locale: zhCN })
                    : '-'}
                </span>
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit?.(user)}>
                      <Edit className="mr-2 h-4 w-4" />
                      编辑
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onResetPassword?.(user)}>
                      <Key className="mr-2 h-4 w-4" />
                      重置密码
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => onDelete?.(user)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      删除
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
