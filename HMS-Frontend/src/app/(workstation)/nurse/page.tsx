'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Search, RefreshCw, Users, CreditCard, Clock, CalendarDays } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RegistrationsTable } from '@/features/nurse/components/registrations-table';
import { getTodayRegistrations, payRegistrationFee, cancelRegistration } from '@/features/nurse/api/registrations';
import { NurseRegistrationVO } from '@/features/nurse/types';
import useDebounce from '@/shared/hooks/use-debounce';

// 动态导入对话框组件，减少首屏加载体积
const PaymentDialog = dynamic(
  () => import('@/features/nurse/components/payment-dialog').then(m => ({ default: m.PaymentDialog })),
  { 
    loading: () => <div className="h-20" />,
    ssr: false 
  }
);

const CancelDialog = dynamic(
  () => import('@/features/nurse/components/cancel-dialog').then(m => ({ default: m.CancelDialog })),
  { 
    loading: () => <div className="h-20" />,
    ssr: false 
  }
);

const RegistrationFormDialog = dynamic(
  () => import('@/features/nurse/components/registration-form-dialog').then(m => ({ default: m.RegistrationFormDialog })),
  { 
    loading: () => <div className="h-20" />,
    ssr: false 
  }
);

const RegistrationDetailDialog = dynamic(
  () => import('@/features/nurse/components/registration-detail-dialog').then(m => ({ default: m.RegistrationDetailDialog })),
  { 
    loading: () => <div className="h-20" />,
    ssr: false 
  }
);

const RefundDialog = dynamic(
  () => import('@/features/nurse/components/refund-dialog').then(m => ({ default: m.RefundDialog })),
  { 
    loading: () => <div className="h-20" />,
    ssr: false 
  }
);

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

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

export default function NursePage() {
  const queryClient = useQueryClient();
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 300);
  
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [registrationFormOpen, setRegistrationFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [selectedReg, setSelectedReg] = useState<NurseRegistrationVO | null>(null);
  const [selectedRegId, setSelectedRegId] = useState<number | null>(null);

  const { data: registrations = [], isLoading, refetch } = useQuery({
    queryKey: ['today-registrations', debouncedKeyword],
    queryFn: () => getTodayRegistrations({ keyword: debouncedKeyword || undefined }),
  });

  // 统计数据 - 使用 useMemo 避免每次渲染重新计算
  // 注：后端无payStatus字段，用status判断：0=待就诊(待收费), 4=已缴挂号费
  const stats = useMemo(() => ({
    total: registrations.length,
    pending: registrations.filter(r => r.status === 0).length,        // 待就诊 = 待收费
    unpaid: registrations.filter(r => r.status === 0).length,         // 待收费
    done: registrations.filter(r => r.status === 1).length,           // 已就诊
  }), [registrations]);

  const payMutation = useMutation({
    mutationFn: ({ id, method }: { id: number; method: number }) => 
      payRegistrationFee(id, method),
    onSuccess: () => {
      toast.success('收费成功', { description: '挂号费已收取' });
      queryClient.invalidateQueries({ queryKey: ['today-registrations'] });
    },
    onError: (err: unknown) => {
      const error = err as ApiError;
      toast.error(error.response?.data?.message || '收费失败');
    },
  });

  const handlePay = (reg: NurseRegistrationVO) => {
    setSelectedReg(reg);
    setPaymentOpen(true);
  };

  const handlePayConfirm = async (method: number) => {
    if (selectedReg) {
      await payMutation.mutateAsync({ id: selectedReg.id, method });
    }
  };

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => 
      cancelRegistration(id, reason),
    onSuccess: () => {
      toast.success('退号成功', { description: '挂号记录已取消' });
      queryClient.invalidateQueries({ queryKey: ['today-registrations'] });
    },
    onError: (err: unknown) => {
      const error = err as ApiError;
      toast.error(error.response?.data?.message || '退号失败');
    },
  });

  const handleCancel = (reg: NurseRegistrationVO) => {
    setSelectedReg(reg);
    setCancelOpen(true);
  };

  const handleCancelConfirm = async (reason: string) => {
    if (selectedReg) {
      await cancelMutation.mutateAsync({ id: selectedReg.id, reason });
    }
  };

  // 查看详情
  const handleViewDetail = (reg: NurseRegistrationVO) => {
    setSelectedRegId(reg.id);
    setDetailOpen(true);
  };

  // 退费
  const handleRefund = (reg: NurseRegistrationVO) => {
    setSelectedReg(reg);
    setRefundOpen(true);
  };

  // 创建挂号
  const handleCreateRegistration = () => {
    setRegistrationFormOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">今日挂号</h2>
          <p className="text-slate-500 mt-1">管理今日门诊挂号记录与收费</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => refetch()} 
            disabled={isLoading}
            className="h-9"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
          <Button 
            className="bg-[#1F6FA5] hover:bg-[#15537f] h-9"
            onClick={handleCreateRegistration}
          >
            <Plus className="mr-2 h-4 w-4" />
            现场挂号
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="今日挂号总数" 
          value={stats.total} 
          icon={CalendarDays} 
          color="#2E86C1"
          loading={isLoading}
        />
        <StatCard 
          title="待就诊" 
          value={stats.pending} 
          icon={Clock} 
          color="#F39C12"
          loading={isLoading}
        />
        <StatCard 
          title="待收费" 
          value={stats.unpaid} 
          icon={CreditCard} 
          color="#E74C3C"
          loading={isLoading}
        />
        <StatCard 
          title="已就诊" 
          value={stats.done} 
          icon={Users} 
          color="#27AE60"
          loading={isLoading}
        />
      </div>

      {/* 搜索栏 */}
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="搜索患者姓名、挂号单号..."
                className="pl-10 h-10"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && refetch()}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                onClick={() => refetch()}
                disabled={isLoading}
                className="h-10"
              >
                <Search className="mr-2 h-4 w-4" />
                搜索
              </Button>
              {keyword && (
                <Button 
                  variant="ghost" 
                  onClick={() => setKeyword('')}
                  className="h-10"
                >
                  清除
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 数据表格 */}
      <Card className="shadow-sm overflow-hidden">
        <RegistrationsTable 
          data={registrations} 
          onPay={handlePay} 
          onCancel={handleCancel}
          onViewDetail={handleViewDetail}
          onRefund={handleRefund}
          loading={isLoading}
        />
      </Card>

      {/* 弹窗 */}
      <PaymentDialog 
        open={paymentOpen} 
        onOpenChange={setPaymentOpen} 
        registration={selectedReg}
        onConfirm={handlePayConfirm}
      />

      <CancelDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onConfirm={handleCancelConfirm}
        isLoading={cancelMutation.isPending}
      />

      <RegistrationFormDialog
        open={registrationFormOpen}
        onOpenChange={setRegistrationFormOpen}
      />

      <RegistrationDetailDialog
        registrationId={selectedRegId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />

      <RefundDialog
        registrationId={selectedReg?.id || null}
        regNo={selectedReg?.regNo}
        patientName={selectedReg?.patientName}
        regFee={selectedReg?.registrationFee}
        open={refundOpen}
        onOpenChange={setRefundOpen}
      />
    </div>
  );
}
