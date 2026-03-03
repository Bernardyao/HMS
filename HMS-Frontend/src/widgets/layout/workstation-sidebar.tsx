'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/lib/utils';
import {
  LayoutDashboard,
  Users,
  CalendarPlus,
  Activity,
  Stethoscope,
  ClipboardList,
  Pill,
  CreditCard,
  Settings,
  Shield,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

interface MenuItem {
  href: string;
  icon: LucideIcon;
  label: string;
  description: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'CASHIER';

interface UserInfo {
  name: string;
  role: UserRole;
}

// 角色配置
const ROLE_CONFIG: Record<UserRole, { title: string; subtitle: string; color: string }> = {
  ADMIN: { title: 'HMS 管理后台', subtitle: '管理员工作站', color: '#8E44AD' },
  DOCTOR: { title: 'HMS 医生站', subtitle: '医生工作站', color: '#2E86C1' },
  NURSE: { title: 'HMS 护士站', subtitle: '护士工作站', color: '#2E86C1' },
  PHARMACIST: { title: 'HMS 药房', subtitle: '药师工作站', color: '#27AE60' },
  CASHIER: { title: 'HMS 收费处', subtitle: '收费工作站', color: '#F39C12' },
};

// 各角色菜单

const ROLE_MENUS: Record<UserRole, MenuGroup[]> = {
  ADMIN: [
    {
      title: '系统管理',
      items: [
        {
          href: '/admin',
          icon: LayoutDashboard,
          label: '仪表盘',
          description: '系统概览与统计',
        },
        {
          href: '/admin/audit-logs',
          icon: Shield,
          label: '审计日志',
          description: '查看系统操作记录',
        },
        {
          href: '/admin/users',
          icon: Users,
          label: '用户管理',
          description: '管理医护人员账号',
        },
        {
          href: '/admin/reports',
          icon: TrendingUp,
          label: '数据统计',
          description: '查看运营数据报表',
        },
        {
          href: '/admin/settings',
          icon: Settings,
          label: '系统设置',
          description: '配置系统参数',
        },
      ],
    },
  ],
  DOCTOR: [
    {
      title: '医生工作站',
      items: [
        {
          href: '/doctor',
          icon: Stethoscope,
          label: '今日候诊',
          description: '查看待接诊患者',
        },
        {
          href: '/doctor/records',
          icon: ClipboardList,
          label: '病历管理',
          description: '查看患者病历记录',
        },
      ],
    },
  ],
  NURSE: [
    {
      title: '护士工作站',
      items: [
        {
          href: '/nurse',
          icon: LayoutDashboard,
          label: '今日挂号',
          description: '查看今日挂号记录',
        },
        {
          href: '/nurse/registration/new',
          icon: CalendarPlus,
          label: '现场挂号',
          description: '为患者办理挂号',
        },
        {
          href: '/nurse/patient/search',
          icon: Users,
          label: '患者查询',
          description: '搜索患者档案',
        },
      ],
    },
  ],
  PHARMACIST: [
    {
      title: '药师工作站',
      items: [
        {
          href: '/pharmacist',
          icon: Pill,
          label: '处方审核',
          description: '审核医生处方',
        },
        {
          href: '/pharmacist/dispense',
          icon: ClipboardList,
          label: '药品发放',
          description: '处理待发药品',
        },
      ],
    },
  ],
  CASHIER: [
    {
      title: '收费工作站',
      items: [
        {
          href: '/cashier',
          icon: CreditCard,
          label: '收费管理',
          description: '处理患者缴费',
        },
        {
          href: '/cashier/records',
          icon: ClipboardList,
          label: '收费记录',
          description: '查看收费明细',
        },
      ],
    },
  ],
};

type SidebarProps = React.HTMLAttributes<HTMLDivElement>

export function WorkstationSidebar({ className }: SidebarProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // 从 localStorage 读取用户信息
    const loadUser = () => {
      try {
        // 尝试新版格式
        const stored = localStorage.getItem('hms_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.v === 1 && parsed.data) {
            setUser(parsed.data);
            return;
          }
        }
        
        // 兼容旧格式
        const legacyStored = localStorage.getItem('user');
        if (legacyStored && legacyStored !== 'undefined') {
          const userData = JSON.parse(legacyStored);
          setUser(userData);
          return;
        }
      } catch {
        // 静默处理错误
      }
    };
    
    // 使用 Promise.resolve 延迟 setState 避免级联渲染
    Promise.resolve().then(() => {
      setIsClient(true);
      loadUser();
    });
    
    // 监听存储变化
    const handleStorage = () => loadUser();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // 默认显示护士菜单（服务端渲染时）
  const role: UserRole = user?.role || 'NURSE';
  const config = ROLE_CONFIG[role];
  const menus = ROLE_MENUS[role];

  // 服务端渲染时显示占位
  if (!isClient) {
    return (
      <div className={cn("w-64 border-r min-h-screen bg-white flex flex-col", className)}>
        <div className="p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center">
              <Activity className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-400">HMS</h1>
              <p className="text-xs text-slate-300">加载中...</p>
            </div>
          </div>
        </div>
        <div className="flex-1 py-6 px-3">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("w-64 border-r min-h-screen bg-white flex flex-col", className)}>
      {/* Logo 区域 */}
      <div className="p-6 border-b">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
            style={{ background: `linear-gradient(135deg, ${config.color}, ${config.color}dd)` }}
          >
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">{config.title}</h1>
            <p className="text-xs text-slate-700">{config.subtitle}</p>
          </div>
        </div>
      </div>

      {/* 导航菜单 */}
      <div className="flex-1 py-6 px-3">
        <div className="space-y-6">
          {menus.map((group, i) => (
            <div key={i} className="space-y-1">
              <h3 className="px-3 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                {group.title}
              </h3>
              <nav className="space-y-1">
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 group",
                        isActive 
                          ? "bg-blue-50 text-[#1F6FA5] shadow-sm" 
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      )}
                    >
                      <div className={cn(
                        "p-2 rounded-lg transition-colors",
                        isActive 
                          ? "bg-[#1F6FA5] text-white" 
                          : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:shadow-sm"
                      )}>
                        <item.icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p className={cn(
                          "font-medium",
                          isActive ? "text-[#1F6FA5]" : "text-slate-700"
                        )}>
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-600">
                          {item.description}
                        </p>
                      </div>
                      {isActive && (
                        <div className="w-1.5 h-1.5 rounded-full bg-[#1F6FA5]" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      {/* 底部信息 */}
      <div className="p-4 border-t">
        <div className="bg-slate-50 rounded-lg p-4">
          <p className="text-xs text-slate-700 text-center">
            HMS 医疗信息系统 v1.0
          </p>
        </div>
      </div>
    </div>
  );
}
