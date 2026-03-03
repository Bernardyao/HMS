// 登录相关类型定义

export interface LoginRequest {
  username: string;
  password: string;
}

export interface UserInfo {
  id: number;
  username: string;
  name: string;
  role: 'ADMIN' | 'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'CASHIER';
  departmentId?: number;
  departmentName?: string;
}

export interface LoginResponseData {
  token: string;
  user: UserInfo;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export type LoginApiResponse = ApiResponse<LoginResponseData>;

// API 错误类型
export interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}
