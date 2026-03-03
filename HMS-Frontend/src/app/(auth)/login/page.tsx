'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Loader2, Activity } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { versionedStorage, STORAGE_KEYS } from '@/shared/lib/storage';
import { UserInfo } from '@/shared/types/auth';
import { login } from '@/features/auth/api/auth-api';

const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名/工号'),
  password: z.string().min(1, '请输入密码'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const userData: UserInfo = await login(data);
        toast.success('欢迎回来', { description: '登录成功，正在进入工作站...' });
        
        // 根据角色跳转
        setTimeout(() => {
          const role = userData.role;
          if (role === 'ADMIN') router.push('/admin');
          else if (role === 'DOCTOR') router.push('/doctor');
          else if (role === 'NURSE') router.push('/nurse');
          else if (role === 'CASHIER') router.push('/cashier');
          else if (role === 'PHARMACIST') router.push('/pharmacist');
          else router.push('/');
        }, 800);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || '连接服务器失败', { 
        description: '请检查网络或联系管理员' 
      });
      // 登录失败时清除存储
      versionedStorage.remove(STORAGE_KEYS.USER);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div suppressHydrationWarning className="w-full h-screen lg:grid lg:grid-cols-2">
      {/* 左侧：品牌展示区 - 创意升级 */}
      <div className="hidden lg:flex flex-col justify-between bg-[#2E86C1] p-12 text-white bg-[radial-gradient(circle_at_top_left,_#3498db,_#2E86C1)]">
        <div className="flex items-center gap-2 text-xl font-bold tracking-tighter italic">
          <Activity className="h-7 w-7 text-blue-100" />
          <span>HMS.</span>
        </div>
        
        <div className="space-y-8 max-w-lg">
          <div className="space-y-4">
            <h1 className="text-5xl font-extrabold tracking-tight leading-[1.1]">
              连接每一次<br/>
              <span className="text-blue-100">脉动</span>
            </h1>
            <div className="h-1 w-20 bg-blue-300 rounded-full" />
          </div>
          
          <p className="text-xl font-light leading-relaxed text-blue-50">
            让技术隐于幕后，<br/>
            将时间归还给关怀。
          </p>

          <div className="grid grid-cols-1 gap-4 pt-4">
            {[
              { title: "瞬时协同", desc: "打破科室壁垒，生命接力不再等待" },
              { title: "精准闭环", desc: "每一份处方，都承载着千金之诺" },
              { title: "智慧分流", desc: "让每一个焦虑，都能尽早得到宽慰" }
            ].map((item, i) => (
              <div key={i} className="flex gap-3 items-start group">
                <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-blue-300 group-hover:scale-150 transition-transform" />
                <div>
                  <h3 className="font-semibold text-blue-50">{item.title}</h3>
                  <p className="text-sm text-blue-50">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-blue-100 uppercase tracking-widest">
          <span>Reliable</span>
          <span className="h-1 w-1 rounded-full bg-blue-300/40" />
          <span>Precise</span>
          <span className="h-1 w-1 rounded-full bg-blue-300/40" />
          <span>Human-Centered</span>
        </div>
      </div>

      {/* 右侧：登录表单区 */}
      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              账号登录
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              请输入您的医疗工号和密码以继续
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-slate-700 font-medium">工号 / 用户名</Label>
              <Input
                id="username"
                data-testid="username-input"
                {...register('username')}
                placeholder="例如: nurse001 / doctor001 / admin"
                className="h-11 rounded-sm border-slate-300 focus:ring-2 focus:ring-[#2E86C1] focus:border-[#2E86C1]"
                disabled={isLoading}
              />
              {errors.username && (
                <p className="text-sm text-red-500 flex items-center gap-1 mt-1">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-slate-700 font-medium">密码</Label>
                <a href="#" className="text-sm font-medium text-[#1F6FA5] hover:text-[#15537f]">
                  忘记密码?
                </a>
              </div>
              <Input
                id="password"
                data-testid="password-input"
                type="password"
                {...register('password')}
                className="h-11 rounded-sm border-slate-300 focus:ring-2 focus:ring-[#2E86C1] focus:border-[#2E86C1]"
                disabled={isLoading}
              />
              {errors.password && (
                <p className="text-sm text-red-500 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button 
              data-testid="login-button"
              className="w-full h-11 bg-[#1F6FA5] hover:bg-[#15537f] text-white rounded-sm font-medium text-base transition-colors" 
              type="submit" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  验证身份中...
                </>
              ) : '安全登录'}
            </Button>
          </form>

          <div className="px-8 text-center text-sm text-slate-500 space-y-2">
            <p>
              遇到技术问题? 请联系{" "}
              <a href="#" className="underline underline-offset-4 text-[#1F6FA5] hover:text-[#15537f]">
                信息科支持中心
              </a>
            </p>
            {process.env.NODE_ENV === 'development' && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-600 mb-2">开发测试账号</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">护士:</span>{" "}
                  <span className="font-mono text-slate-800">nurse001</span>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">医生:</span>{" "}
                  <span className="font-mono text-slate-800">doctor001</span>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">管理员:</span>{" "}
                  <span className="font-mono text-slate-800">admin</span>
                </div>
                <div className="bg-slate-50 p-2 rounded">
                  <span className="text-slate-600">密码:</span>{" "}
                  <span className="font-mono text-slate-800">请通过环境变量配置</span>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
