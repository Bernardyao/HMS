/**
 * 管理员功能类型定义
 */

import { DepartmentBasicVO, DoctorBasicVO } from '@/shared/api/basic-data';
import { ApiResponse } from '@/shared/types/auth';

// 导出报表类型
export * from './report';

// ==================== 仪表盘 ====================

export interface DashboardStats {
  todayRegistrations: number;
  todayVisits: number;
  todayCharges: number;
  todayPrescriptions: number;
  onlineUsers: number;
  totalUsers: number;
  weekRegistrations: TrendData[];
  weekCharges: TrendData[];
}

export interface TrendData {
  date: string;
  value: number;
}

export interface DashboardStatsVO {
  todayRegistrations: number;
  todayVisits: number;
  todayCharges: number;
  todayPrescriptions: number;
  onlineUsers: number;
  totalUsers: number;
  weekRegistrations: { date: string; value: number }[];
  weekCharges: { date: string; value: number }[];
}

// ==================== 审计日志 ====================

export type AuditActionType = 'SENSITIVE_OPERATION' | 'BUSINESS' | 'DATA_ACCESS' | 'SYSTEM';

export interface AuditLog {
  id: number;
  module: string;
  operation: string;
  operatorId: number;
  operatorUsername: string;
  actionType: AuditActionType;
  ipAddress: string;
  traceId: string;
  executionTime: number;
  requestData?: string;
  responseData?: string;
  success: boolean;
  errorMessage?: string;
  createTime: string;
}

export interface AuditLogQueryParams {
  module?: string;
  actionType?: AuditActionType;
  operatorId?: number;
  startTime?: string;
  endTime?: string;
  traceId?: string;
  page?: number;
  size?: number;
}

export interface AuditLogPageResult {
  content: AuditLog[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// ==================== 用户管理 ====================

export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'CASHIER';
export type UserStatus = 0 | 1;

export interface SysUser {
  id: number;
  username: string;
  realName: string;
  role: UserRole;
  departmentId?: number;
  departmentName?: string;
  status: UserStatus;
  createdAt: string;
  updatedAt?: string;
  lastLoginTime?: string;
}

export interface UserPageResult {
  content: SysUser[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface UserQueryParams {
  username?: string;
  role?: UserRole;
  status?: UserStatus;
  page?: number;
  size?: number;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  realName: string;
  role: UserRole;
  departmentId?: number;
}

export interface UpdateUserRequest {
  realName?: string;
  role?: UserRole;
  departmentId?: number;
  status?: UserStatus;
}

export interface ResetPasswordResponse {
  userId: number;
  newPassword: string;
}

// ==================== 科室管理 ====================

export interface Department extends DepartmentBasicVO {
  description?: string;
  status: number;
  createTime?: string;
}

// ==================== 医生管理 ====================

export interface Doctor extends DoctorBasicVO {
  phone?: string;
  email?: string;
  createTime?: string;
}

// ==================== API 响应类型 ====================

export type DashboardStatsResponse = ApiResponse<DashboardStatsVO>;
export type AuditLogPageResponse = ApiResponse<AuditLogPageResult>;
export type AuditLogListResponse = ApiResponse<AuditLog[]>;
export type UserPageResponse = ApiResponse<UserPageResult>;
export type UserListResponse = ApiResponse<SysUser[]>;
export type UserResponse = ApiResponse<SysUser>;
export type ResetPasswordApiResponse = ApiResponse<ResetPasswordResponse>;

// ==================== 常量 ====================

export const AUDIT_MODULES = [
  { value: 'AUTH', label: '认证管理' },
  { value: 'REGISTRATION', label: '挂号管理' },
  { value: 'CHARGE', label: '收费管理' },
  { value: 'PRESCRIPTION', label: '处方管理' },
  { value: 'MEDICAL_RECORD', label: '病历管理' },
  { value: 'INVENTORY', label: '库存管理' },
  { value: 'SYSTEM', label: '系统管理' },
] as const;

export const AUDIT_ACTION_TYPES = [
  { value: 'SENSITIVE_OPERATION', label: '敏感操作', color: 'destructive' as const },
  { value: 'BUSINESS', label: '业务操作', color: 'default' as const },
  { value: 'DATA_ACCESS', label: '数据访问', color: 'secondary' as const },
  { value: 'SYSTEM', label: '系统操作', color: 'outline' as const },
] as const;

export const USER_ROLES = [
  { value: 'ADMIN', label: '超级管理员', color: 'destructive' as const },
  { value: 'DOCTOR', label: '医生', color: 'default' as const },
  { value: 'NURSE', label: '护士', color: 'secondary' as const },
  { value: 'PHARMACIST', label: '药师', color: 'outline' as const },
  { value: 'CASHIER', label: '收费员', color: 'default' as const },
] as const;

export const USER_STATUS_OPTIONS = [
  { value: 1, label: '启用', color: 'bg-emerald-100 text-emerald-800' as const },
  { value: 0, label: '禁用', color: 'bg-red-100 text-red-800' as const },
] as const;
