'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserTable } from '@/features/admin/components/user-table';
import { UserFormDialog } from '@/features/admin/components/user-form-dialog';
import { 
  useUsers, 
  useCreateUser, 
  useUpdateUser,
  useDeleteUser, 
  useResetUserPassword,
  useToggleUserStatus 
} from '@/features/admin/hooks';
import { 
  SysUser, 
  USER_ROLES, 
  UserQueryParams,
  CreateUserRequest,
  UpdateUserRequest,
} from '@/features/admin/types';
import { Plus, Search, UserCog } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Pagination } from '@/components/ui/pagination';

const ALL_VALUE = '__ALL__';

export default function UsersPage() {
  // 查询参数
  const [params, setParams] = useState<UserQueryParams>({
    page: 0,
    size: 10,
  });

  const { data: userPage, isLoading } = useUsers(params);
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const deleteUserMutation = useDeleteUser();
  const resetPasswordMutation = useResetUserPassword();
  const toggleStatusMutation = useToggleUserStatus();

  // 本地筛选状态
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserQueryParams['role']>(undefined);
  const [statusFilter, setStatusFilter] = useState<UserQueryParams['status']>(undefined);

  // 对话框状态
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SysUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<SysUser | null>(null);
  const [userToResetPassword, setUserToResetPassword] = useState<SysUser | null>(null);

  const users = userPage?.content || [];
  const totalElements = userPage?.totalElements || 0;
  const totalPages = userPage?.totalPages || 0;

  // 应用筛选
  const handleApplyFilters = () => {
    setParams({
      ...params,
      page: 0,
      username: searchTerm || undefined,
      role: roleFilter,
      status: statusFilter,
    });
  };

  // 重置筛选
  const handleResetFilters = () => {
    setSearchTerm('');
    setRoleFilter(undefined);
    setStatusFilter(undefined);
    setParams({ page: 0, size: 10 });
  };

  // 处理创建/编辑用户
  const handleSubmitUser = (data: CreateUserRequest | UpdateUserRequest) => {
    if (editingUser) {
      updateUserMutation.mutate(
        { id: editingUser.id, data: data as UpdateUserRequest },
        { onSuccess: () => setUserFormOpen(false) }
      );
    } else {
      createUserMutation.mutate(data as CreateUserRequest, {
        onSuccess: () => setUserFormOpen(false),
      });
    }
  };

  // 处理删除
  const handleDelete = () => {
    if (userToDelete) {
      deleteUserMutation.mutate(userToDelete.id);
      setUserToDelete(null);
    }
  };

  // 处理重置密码
  const handleResetPassword = () => {
    if (userToResetPassword) {
      resetPasswordMutation.mutate(userToResetPassword.id);
      setUserToResetPassword(null);
    }
  };

  // 处理状态切换
  const handleToggleStatus = (user: SysUser, status: 0 | 1) => {
    toggleStatusMutation.mutate({ id: user.id, status });
  };

  // 打开编辑对话框
  const handleEdit = (user: SysUser) => {
    setEditingUser(user);
    setUserFormOpen(true);
  };

  // 打开创建对话框
  const handleCreate = () => {
    setEditingUser(null);
    setUserFormOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <UserCog className="h-8 w-8 text-primary" />
            用户管理
          </h1>
          <p className="text-muted-foreground mt-1">
            管理系统用户账号，包括创建、编辑、禁用等操作
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          新增用户
        </Button>
      </div>

      {/* 筛选区域 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">筛选条件</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1.5 flex-1 min-w-[200px]">
              <label className="text-xs font-medium text-muted-foreground">搜索</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索用户名、姓名"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                />
              </div>
            </div>
            
            <div className="space-y-1.5 w-[150px]">
              <label className="text-xs font-medium text-muted-foreground">角色</label>
              <Select
                value={roleFilter || ALL_VALUE}
                onValueChange={(v) => setRoleFilter(v === ALL_VALUE ? undefined : v as UserQueryParams['role'])}
              >
                <SelectTrigger>
                  <SelectValue placeholder="全部角色" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>全部角色</SelectItem>
                  {USER_ROLES.map((role) => (
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 w-[130px]">
              <label className="text-xs font-medium text-muted-foreground">状态</label>
              <Select
                value={statusFilter?.toString() || ALL_VALUE}
                onValueChange={(v) => setStatusFilter(v === ALL_VALUE ? undefined : parseInt(v) as 0 | 1)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="全部状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>全部状态</SelectItem>
                  <SelectItem value="1">启用</SelectItem>
                  <SelectItem value="0">禁用</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleApplyFilters}>
              查询
            </Button>
            <Button variant="ghost" onClick={handleResetFilters}>
              重置
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 用户表格 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            用户列表
            <span className="ml-2 text-sm text-muted-foreground">
              (共 {totalElements} 人)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <UserTable
            users={users}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={setUserToDelete}
            onResetPassword={setUserToResetPassword}
            onToggleStatus={handleToggleStatus}
          />

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="mt-4 flex justify-center">
              <Pagination
                currentPage={(params.page || 0) + 1}
                totalPages={totalPages}
                onPageChange={(page) => setParams({ ...params, page: page - 1 })}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 用户表单对话框 */}
      <UserFormDialog
        user={editingUser}
        open={userFormOpen}
        onOpenChange={setUserFormOpen}
        onSubmit={handleSubmitUser}
        isSubmitting={createUserMutation.isPending || updateUserMutation.isPending}
      />

      {/* 删除确认对话框 */}
      <AlertDialog open={!!userToDelete} onOpenChange={() => setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除用户?</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将永久删除用户 <strong>{userToDelete?.username}</strong> ({userToDelete?.realName})。
              删除后该用户将无法登录系统，相关操作记录将保留。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending ? '删除中...' : '删除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 重置密码确认对话框 */}
      <AlertDialog open={!!userToResetPassword} onOpenChange={() => setUserToResetPassword(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认重置密码?</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将为用户 <strong>{userToResetPassword?.username}</strong> 生成新密码。
              重置后请妥善保管新密码并告知用户。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleResetPassword}
              disabled={resetPasswordMutation.isPending}
            >
              {resetPasswordMutation.isPending ? '重置中...' : '确认重置'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
