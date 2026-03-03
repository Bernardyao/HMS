'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatsCard } from '@/features/admin/components/stats-card';
import { useDashboardStats } from '@/features/admin/hooks';
import {
  Users,
  Stethoscope,
  CreditCard,
  Pill,
  Activity,
  CalendarDays,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { formatCurrency } from '@/shared/lib/currency';

// 模拟趋势数据（实际应从API获取）
const mockTrendData = [
  { date: '周一', value: 45 },
  { date: '周二', value: 52 },
  { date: '周三', value: 48 },
  { date: '周四', value: 61 },
  { date: '周五', value: 55 },
  { date: '周六', value: 42 },
  { date: '周日', value: 38 },
];

export default function AdminDashboardPage() {
  const { data: stats, isLoading } = useDashboardStats();

  // 使用API数据或默认值
  const dashboardData = stats || {
    todayRegistrations: 0,
    todayVisits: 0,
    todayCharges: 0,
    todayPrescriptions: 0,
    onlineUsers: 0,
    totalUsers: 0,
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">系统管理仪表盘</h1>
        <p className="text-muted-foreground mt-1">
          欢迎使用医院信息管理系统，以下是今日系统运行概况
        </p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="今日挂号"
          value={isLoading ? '-' : dashboardData.todayRegistrations}
          description="较昨日 +12%"
          icon={Users}
          trend={{ value: 12, isPositive: true }}
          iconClassName="bg-blue-100 text-blue-700"
        />
        <StatsCard
          title="今日就诊"
          value={isLoading ? '-' : dashboardData.todayVisits}
          description="较昨日 +5%"
          icon={Stethoscope}
          trend={{ value: 5, isPositive: true }}
          iconClassName="bg-emerald-100 text-emerald-700"
        />
        <StatsCard
          title="今日收费"
          value={isLoading ? '-' : formatCurrency(dashboardData.todayCharges)}
          description="较昨日 +18%"
          icon={CreditCard}
          trend={{ value: 18, isPositive: true }}
          iconClassName="bg-amber-100 text-amber-700"
        />
        <StatsCard
          title="今日发药"
          value={isLoading ? '-' : dashboardData.todayPrescriptions}
          description="较昨日 -3%"
          icon={Pill}
          trend={{ value: 3, isPositive: false }}
          iconClassName="bg-purple-100 text-purple-700"
        />
      </div>

      {/* 详细数据 */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="system">系统状态</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* 周趋势 */}
            <Card className="col-span-2">
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  本周挂号趋势
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[200px] flex items-end gap-2">
                  {mockTrendData.map((item, index) => (
                    <div key={index} className="flex-1 flex flex-col items-center gap-2">
                      <div
                        className="w-full bg-primary/20 rounded-t-sm transition-all hover:bg-primary/30"
                        style={{ height: `${(item.value / 70) * 100}%` }}
                      />
                      <span className="text-xs text-muted-foreground">{item.date}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* 系统状态 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" />
                  系统状态
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">在线用户</span>
                  <span className="text-lg font-semibold">
                    {isLoading ? '-' : dashboardData.onlineUsers}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">系统总用户</span>
                  <span className="text-lg font-semibold">
                    {isLoading ? '-' : dashboardData.totalUsers}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">系统运行时间</span>
                  <span className="text-sm">15天 8小时</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">数据库连接</span>
                  <span className="text-sm text-emerald-600">正常</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">API服务</span>
                  <span className="text-sm text-emerald-600">正常</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 快捷入口 */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <a href="/admin/users">
              <Card className="cursor-pointer hover:bg-muted/50 transition-colors h-full">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="rounded-md bg-blue-100 p-3">
                      <UserCheck className="h-6 w-6 text-blue-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">用户管理</p>
                      <p className="text-xs text-muted-foreground">管理系统用户账号</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </a>
            <a href="/admin/audit-logs">
              <Card className="cursor-pointer hover:bg-muted/50 transition-colors h-full">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="rounded-md bg-amber-100 p-3">
                      <Activity className="h-6 w-6 text-amber-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">审计日志</p>
                      <p className="text-xs text-muted-foreground">查看系统操作记录</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </a>
            <Card className="cursor-not-allowed opacity-60">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="rounded-md bg-purple-100 p-3">
                    <Pill className="h-6 w-6 text-purple-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">药品管理</p>
                    <p className="text-xs text-muted-foreground">管理药品基础数据（开发中）</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="cursor-not-allowed opacity-60">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="rounded-md bg-emerald-100 p-3">
                    <TrendingUp className="h-6 w-6 text-emerald-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">数据统计</p>
                    <p className="text-xs text-muted-foreground">查看运营数据报表（开发中）</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="system">
          <Card>
            <CardHeader>
              <CardTitle>系统信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">系统版本</p>
                  <p className="text-lg font-medium">HMS v1.0</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">前端版本</p>
                  <p className="text-lg font-medium">Next.js 16.1.6</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">后端版本</p>
                  <p className="text-lg font-medium">Spring Boot 3.x</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">数据库</p>
                  <p className="text-lg font-medium">MySQL 8.0</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
