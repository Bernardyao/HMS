'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Stethoscope,
  Users,
  ClipboardList,
  Activity,
  Clock,
} from 'lucide-react';

import { WaitingListTable } from '@/features/doctor/components/waiting-list-table';
import {
  useWaitingList,
  useUpdateRegistrationStatus,
} from '@/features/doctor/hooks/use-doctor-queries';
import type { WaitingRegistrationVO } from '@/features/doctor/api/schemas';

// 动态导入诊疗工作台组件，减少首屏加载体积
const DiagnosisWorkbench = dynamic(
  () => import('@/features/doctor/components/diagnosis-workbench').then(m => ({ default: m.DiagnosisWorkbench })),
  {
    loading: () => (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    ),
    ssr: false,
  }
);

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  loading?: boolean;
}

// 统计卡片组件 - 提取到外部避免重复创建
function StatCard({ title, value, icon: Icon, color, loading }: StatCardProps) {
  return (
    <Card className="border-l-4" style={{ borderLeftColor: color }}>
      <CardContent className="p-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          {loading ? (
            <Skeleton className="h-8 w-16 mt-1" />
          ) : (
            <p className="text-2xl font-bold text-slate-800">{value}</p>
          )}
        </div>
        <div
          className="p-3 rounded-full"
          style={{ backgroundColor: `${color}20` }}
        >
          <Icon className="h-5 w-5" style={{ color }} />
        </div>
      </CardContent>
    </Card>
  );
}

// 空状态组件
function EmptyWaitingState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center rounded-lg border border-dashed">
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
        <Stethoscope className="h-6 w-6 text-slate-400" />
      </div>
      <h3 className="text-base font-medium text-slate-900">暂无候诊患者</h3>
      <p className="text-sm text-slate-500 mt-1 max-w-sm">
        当前没有待接诊的患者
      </p>
      <p className="text-xs text-slate-400 mt-4">
        当有患者挂号并分配到您时，将显示在这里
      </p>
    </div>
  );
}

// 操作提示组件
function StartGuideCard() {
  return (
    <Card className="border-blue-200 bg-blue-50/30">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
            <Stethoscope className="h-4 w-4 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-800">
              如何开始接诊？
            </p>
            <p className="text-xs text-slate-500">
              在上方的候诊列表中，点击患者右侧的&quot;接诊&quot;按钮，即可开始诊疗
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DoctorPage() {
  const [activeTab, setActiveTab] = useState('waiting');
  const [selectedReg, setSelectedReg] = useState<WaitingRegistrationVO | null>(null);

  // 数据获取
  const { 
    data: waitingList = [], 
    isLoading: isLoadingWaiting, 
    refetch: refetchWaiting 
  } = useWaitingList(false);

  // Mutations
  const updateStatusMutation = useUpdateRegistrationStatus();

  // 统计数据 - 使用 useMemo 避免每次渲染重新计算
  const stats = useMemo(() => ({
    waiting: waitingList.filter((r) => r.status === 0).length,
    inProgress: waitingList.filter((r) => r.status === 5).length,
    completed: waitingList.filter((r) => r.status === 1).length,
    total: waitingList.length,
  }), [waitingList]);

  // 处理开始就诊 - 使用 useCallback 保持引用稳定
  const handleStartVisit = useCallback((reg: WaitingRegistrationVO) => {
    updateStatusMutation.mutate(
      { id: reg.id, status: 5 },
      {
        onSuccess: () => {
          setSelectedReg(reg);
          setActiveTab('diagnosis');
        },
      }
    );
  }, [updateStatusMutation]);

  // 处理完成就诊
  const handleCompleteVisit = useCallback(() => {
    if (!selectedReg) return;
    
    updateStatusMutation.mutate(
      { id: selectedReg.id, status: 1 },
      {
        onSuccess: () => {
          toast.success('就诊已完成', {
            description: '患者诊疗记录已保存',
          });
          setSelectedReg(null);
          setActiveTab('waiting');
        },
      }
    );
  }, [selectedReg, updateStatusMutation]);

  // 处理查看详情
  const handleViewDetail = useCallback((reg: WaitingRegistrationVO) => {
    setSelectedReg(reg);
    setActiveTab('diagnosis');
  }, []);

  // 处理返回候诊列表
  const handleBackToWaiting = useCallback(() => {
    setSelectedReg(null);
    setActiveTab('waiting');
  }, []);

  const hasWaitingPatients = stats.waiting > 0;
  const showEmptyState = !isLoadingWaiting && !hasWaitingPatients;

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">
            医生工作站
          </h2>
          <p className="text-slate-500 mt-1">患者接诊与诊疗管理中心</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchWaiting()}
            disabled={isLoadingWaiting}
            className="h-9"
          >
            <Activity className={`h-4 w-4 mr-2 ${isLoadingWaiting ? 'animate-spin' : ''}`} />
            刷新
          </Button>
          <Badge variant="outline" className="px-3 py-1">
            <Activity className="mr-1.5 h-3.5 w-3.5" />
            在线
          </Badge>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="候诊患者"
          value={stats.waiting}
          icon={Users}
          color="#F39C12"
          loading={isLoadingWaiting}
        />
        <StatCard
          title="就诊中"
          value={stats.inProgress}
          icon={Stethoscope}
          color="#2E86C1"
          loading={isLoadingWaiting}
        />
        <StatCard
          title="今日已完成"
          value={stats.completed}
          icon={ClipboardList}
          color="#27AE60"
          loading={isLoadingWaiting}
        />
        <StatCard
          title="今日总计"
          value={stats.total}
          icon={Clock}
          color="#7F8C8D"
          loading={isLoadingWaiting}
        />
      </div>

      {/* 主内容区 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 lg:w-auto lg:inline-grid">
          <TabsTrigger value="waiting">
            <Users className="mr-2 h-4 w-4" />
            候诊列表
            {hasWaitingPatients ? (
              <Badge variant="secondary" className="ml-2">
                {stats.waiting}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger 
            value="diagnosis" 
            disabled={!selectedReg}
            title={!selectedReg ? "请先选择一位患者" : undefined}
          >
            <Stethoscope className="mr-2 h-4 w-4" />
            诊疗工作台
          </TabsTrigger>
        </TabsList>

        {/* 候诊列表 */}
        <TabsContent value="waiting" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-[#2E86C1]" />
                今日候诊
              </CardTitle>
            </CardHeader>
            <CardContent>
              {showEmptyState ? (
                <EmptyWaitingState />
              ) : (
                <WaitingListTable
                  data={waitingList}
                  onViewDetail={handleViewDetail}
                  onStartVisit={handleStartVisit}
                  onCompleteVisit={handleCompleteVisit}
                  loading={isLoadingWaiting}
                />
              )}
            </CardContent>
          </Card>
          
          {/* 操作提示 */}
          {hasWaitingPatients ? <StartGuideCard /> : null}
        </TabsContent>

        {/* 诊疗工作台 - 动态加载 */}
        <TabsContent value="diagnosis" className="space-y-4">
          {selectedReg ? (
            <DiagnosisWorkbench
              selectedReg={selectedReg}
              onBack={handleBackToWaiting}
              onComplete={handleCompleteVisit}
            />
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
