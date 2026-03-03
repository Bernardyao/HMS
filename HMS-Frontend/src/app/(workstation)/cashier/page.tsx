'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DollarSign, CreditCard, Receipt, TrendingUp, RefreshCw, Plus, Calendar } from 'lucide-react';
import { toast } from 'sonner';

import {
  usePendingBills,
  useCashierStats,
  usePayBill,
  useRefundBill,
  useCreateCharge,
} from '@/features/cashier/hooks';
import { useQueryClient } from '@tanstack/react-query';
import { 
  PendingBillsTable, 
  PaymentDialog, 
  ChargeDetailDialog,
  CreateChargeDialog,
} from '@/features/cashier/components';
import type { PendingChargeVO } from '@/features/cashier/api';
import Link from 'next/link';

export default function CashierPage() {
  const [selectedBill, setSelectedBill] = useState<PendingChargeVO | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  // Queries
  const { data: pendingBills = [], isLoading: isLoadingBills } = usePendingBills();
  const { data: stats, isLoading: isLoadingStats } = useCashierStats();
  const queryClient = useQueryClient();

  // Mutations
  const payMutation = usePayBill();
  const refundMutation = useRefundBill();
  const createChargeMutation = useCreateCharge();

  // 处理支付
  const handlePay = (bill: PendingChargeVO) => {
    setSelectedBill(bill);
    setPaymentOpen(true);
  };

  const confirmPay = (payMethod: number) => {
    if (!selectedBill) return;

    payMutation.mutate(
      {
        id: selectedBill.id,
        data: {
          billId: selectedBill.id,
          payMethod,
          amount: selectedBill.payableAmount,
        },
      },
      {
        onSuccess: () => {
          setPaymentOpen(false);
          setSelectedBill(null);
        },
      }
    );
  };

  // 处理退费
  const handleRefund = (bill: PendingChargeVO) => {
    setSelectedBill(bill);
    setRefundReason('');
    setRefundDialogOpen(true);
  };

  const confirmRefund = () => {
    if (!selectedBill || !refundReason.trim()) return;

    refundMutation.mutate(
      {
        id: selectedBill.id,
        data: {
          refundReason,
        },
      },
      {
        onSuccess: () => {
          setRefundDialogOpen(false);
          setSelectedBill(null);
          setRefundReason('');
        },
      }
    );
  };

  // 处理查看详情
  const handleView = (bill: PendingChargeVO) => {
    setSelectedBill(bill);
    setDetailOpen(true);
  };

  // 处理创建收费单
  const handleCreateCharge = (data: import('@/features/cashier/api').CreateChargeDTO) => {
    createChargeMutation.mutate(data, {
      onSuccess: () => {
        setCreateOpen(false);
        toast.success('收费单创建成功');
      },
    });
  };

  // 统计数据 - 使用 useMemo 避免每次渲染重新计算
  const pendingCount = useMemo(
    () => pendingBills.filter((b) => b.status === 0).length,
    [pendingBills]
  );
  const paidCount = useMemo(
    () => pendingBills.filter((b) => b.status === 1).length,
    [pendingBills]
  );

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">收费员工作站</h2>
          <p className="text-slate-500">收费与退费管理中心</p>
        </div>
        <div className="flex gap-2">
          <Link href="/cashier/settlement">
            <Button variant="outline" size="sm">
              <Calendar className="mr-2 h-4 w-4" />
              日结算
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            创建收费单
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info('刷新数据');
              // 使用 React Query 的 invalidateQueries 替代页面刷新
              queryClient.invalidateQueries({ queryKey: ['pendingBills'] });
              queryClient.invalidateQueries({ queryKey: ['cashierStats'] });
            }}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            刷新
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">待收费</CardTitle>
            <DollarSign className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingStats ? '--' : pendingCount}
            </div>
            <p className="text-xs text-slate-500">笔</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">今日收费</CardTitle>
            <CreditCard className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingStats ? '--' : stats?.todayIncome?.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-slate-500">元</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">退费金额</CardTitle>
            <Receipt className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {isLoadingStats ? '--' : stats?.todayRefund?.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-slate-500">元</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">交易笔数</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingStats ? '--' : stats?.transactionCount || 0}
            </div>
            <p className="text-xs text-slate-500">今日</p>
          </CardContent>
        </Card>
      </div>

      {/* 主要内容区 */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            待收费
            {pendingCount > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-orange-100 text-orange-700 rounded-full">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="paid">
            已收费
            {paidCount > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                {paidCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="history">交易记录</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <PendingBillsTable
            bills={pendingBills.filter((b) => b.status === 0)}
            isLoading={isLoadingBills}
            onView={handleView}
            onPay={handlePay}
            onRefund={handleRefund}
          />
        </TabsContent>

        <TabsContent value="paid">
          <PendingBillsTable
            bills={pendingBills.filter((b) => b.status === 1)}
            isLoading={isLoadingBills}
            onView={handleView}
            onPay={handlePay}
            onRefund={handleRefund}
          />
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="p-8">
              <div className="text-center text-slate-500">
                <TrendingUp className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                <p>交易记录功能开发中</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 支付对话框 */}
      <PaymentDialog
        bill={selectedBill}
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        onConfirm={confirmPay}
        isLoading={payMutation.isPending}
      />

      {/* 详情对话框 */}
      <ChargeDetailDialog
        charge={selectedBill}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />

      {/* 创建收费单对话框 */}
      <CreateChargeDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreateCharge}
        isLoading={createChargeMutation.isPending}
      />

      {/* 退费对话框 */}
      {refundDialogOpen && selectedBill && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle className="text-red-600">确认退费</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">账单号</span>
                  <span className="font-medium">{selectedBill.billNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">患者</span>
                  <span className="font-medium">{selectedBill.patientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">退费金额</span>
                  <span className="font-bold text-red-600">
                    ¥{selectedBill.payableAmount.toFixed(2)}
                  </span>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">退费原因</label>
                <textarea
                  className="w-full p-2 border rounded-md text-sm mt-1"
                  placeholder="请输入退费原因"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  rows={3}
                />
              </div>
            </CardContent>
            <CardContent className="flex justify-end gap-2 pt-0">
              <Button variant="outline" onClick={() => setRefundDialogOpen(false)}>
                取消
              </Button>
              <Button
                onClick={confirmRefund}
                disabled={refundMutation.isPending || !refundReason.trim()}
                variant="destructive"
              >
                {refundMutation.isPending ? '处理中...' : '确认退费'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
