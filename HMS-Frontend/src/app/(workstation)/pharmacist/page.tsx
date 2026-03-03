'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Pill, Package, ClipboardCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import {
  usePendingPrescriptions,
  usePendingReviewList,
  useMedicineStats,
  useTodayStatistics,
  useAuditPrescription,
  useDispenseMedicine,
  useReturnMedicine,
  pharmacistKeys,
} from '@/features/pharmacist/hooks';
import { useQueryClient } from '@tanstack/react-query';
import {
  PendingPrescriptionsTable,
  PrescriptionDetailDialog,
  DispenseDialog,
  ReturnMedicineDialog,
} from '@/features/pharmacist/components';
import type { PendingPrescriptionVO } from '@/features/pharmacist/api';
import { PrescriptionStatus } from '@/shared/types/prescription';

export default function PharmacistPage() {
  const [selectedPrescription, setSelectedPrescription] = useState<PendingPrescriptionVO | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [dispenseOpen, setDispenseOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
  const [auditAction, setAuditAction] = useState<{ approved: boolean; remarks: string } | null>(null);

  // Queries
  const { data: pendingPrescriptions = [], isLoading: isLoadingPending } = usePendingPrescriptions(PrescriptionStatus.PAID);
  const { data: dispensedPrescriptions = [], isLoading: isLoadingDispensed } = usePendingPrescriptions(PrescriptionStatus.DISPENSED);
  const { data: pendingReviewList = [], isLoading: isLoadingReview } = usePendingReviewList();
  const { data: stats, isLoading: isLoadingStats } = useMedicineStats();
  const { data: todayStats, isLoading: isLoadingTodayStats } = useTodayStatistics();
  const queryClient = useQueryClient();

  // Mutations
  const auditMutation = useAuditPrescription();
  const dispenseMutation = useDispenseMedicine();
  const returnMutation = useReturnMedicine();

  // 处理查看详情
  const handleView = (prescription: PendingPrescriptionVO) => {
    setSelectedPrescription(prescription);
    setDetailOpen(true);
  };

  // 处理审核
  const handleAudit = (prescription: PendingPrescriptionVO, approved: boolean) => {
    setSelectedPrescription(prescription);
    setAuditAction({ approved, remarks: '' });
    setAuditDialogOpen(true);
  };

  const confirmAudit = () => {
    if (!selectedPrescription || !auditAction) return;

    auditMutation.mutate(
      {
        id: selectedPrescription.id,
        approved: auditAction.approved,
        remarks: auditAction.remarks,
      },
      {
        onSuccess: () => {
          setAuditDialogOpen(false);
          setSelectedPrescription(null);
          setAuditAction(null);
        },
      }
    );
  };

  // 处理发药
  const handleDispense = (prescription: PendingPrescriptionVO) => {
    setSelectedPrescription(prescription);
    setDispenseOpen(true);
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const confirmDispense = (_items: { itemId: number; actualQuantity: number; batchNo?: string }[]) => {
    if (!selectedPrescription) return;

    dispenseMutation.mutate(
      {
        id: selectedPrescription.id,
      },
      {
        onSuccess: () => {
          setDispenseOpen(false);
          setSelectedPrescription(null);
        },
      }
    );
  };

  // 处理退药
  const handleReturn = (prescription: PendingPrescriptionVO) => {
    setSelectedPrescription(prescription);
    setReturnOpen(true);
  };

  const confirmReturn = (reason: string) => {
    if (!selectedPrescription) return;

    returnMutation.mutate(
      {
        id: selectedPrescription.id,
        reason,
      },
      {
        onSuccess: () => {
          setReturnOpen(false);
          setSelectedPrescription(null);
        },
      }
    );
  };

  const pendingCount = pendingPrescriptions.length;
  const auditCount = pendingReviewList.length;
  const dispensedCount = dispensedPrescriptions.length;

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">药师工作站</h2>
          <p className="text-slate-500">药品管理与发药中心</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            toast.info('刷新数据');
            queryClient.invalidateQueries({ queryKey: pharmacistKeys.all });
          }}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          刷新
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">待发药</CardTitle>
            <Pill className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingPending ? '--' : pendingCount}
            </div>
            <p className="text-xs text-slate-500">笔</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">今日发药</CardTitle>
            <Package className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingTodayStats ? '--' : (todayStats as { dispensedCount?: number })?.dispensedCount || 0}
            </div>
            <p className="text-xs text-slate-500">笔</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">处方审核</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoadingReview ? '--' : auditCount}</div>
            <p className="text-xs text-slate-500">待审核</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">库存预警</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoadingStats ? '--' : stats?.lowStockCount || 0}
            </div>
            <p className="text-xs text-slate-500">药品</p>
          </CardContent>
        </Card>
      </div>

      {/* 主要内容区 */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            待发药
            {pendingCount > 0 && (
              <Badge variant="destructive" className="ml-2 text-xs">
                {pendingCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="audit">
            待审核
            {auditCount > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {auditCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="dispensed">
            已发药
            {dispensedCount > 0 && (
              <Badge variant="outline" className="ml-2 text-xs">
                {dispensedCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history">发药记录</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <PendingPrescriptionsTable
            prescriptions={pendingPrescriptions}
            isLoading={isLoadingPending}
            onView={handleView}
            onAudit={handleAudit}
            onDispense={handleDispense}
            onReturn={handleReturn}
          />
        </TabsContent>

        <TabsContent value="audit">
          <PendingPrescriptionsTable
            prescriptions={pendingReviewList}
            isLoading={isLoadingReview}
            onView={handleView}
            onAudit={handleAudit}
            onDispense={handleDispense}
          />
        </TabsContent>

        <TabsContent value="dispensed">
          <PendingPrescriptionsTable
            prescriptions={dispensedPrescriptions}
            isLoading={isLoadingDispensed}
            onView={handleView}
            onAudit={handleAudit}
            onDispense={handleDispense}
            onReturn={handleReturn}
          />
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="p-8">
              <div className="text-center text-slate-500">
                <ClipboardCheck className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                <p>发药记录功能开发中</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 详情对话框 */}
      <PrescriptionDetailDialog
        prescription={selectedPrescription}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />

      {/* 发药对话框 */}
      <DispenseDialog
        prescription={selectedPrescription}
        open={dispenseOpen}
        onOpenChange={setDispenseOpen}
        onConfirm={confirmDispense}
        isLoading={dispenseMutation.isPending}
      />

      {/* 退药对话框 */}
      <ReturnMedicineDialog
        prescription={selectedPrescription}
        open={returnOpen}
        onOpenChange={setReturnOpen}
        onSubmit={confirmReturn}
        isLoading={returnMutation.isPending}
      />

      {/* 审核确认对话框 - 简化版 */}
      {auditDialogOpen && selectedPrescription && auditAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>
                {auditAction.approved ? '确认审核通过' : '确认驳回处方'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-slate-600">
                处方号: {selectedPrescription.prescriptionNo}
              </p>
              <p className="text-sm text-slate-600">
                患者: {selectedPrescription.patientName}
              </p>
              <textarea
                className="w-full p-2 border rounded-md text-sm"
                placeholder="备注（可选）"
                value={auditAction.remarks}
                onChange={(e) =>
                  setAuditAction({ ...auditAction, remarks: e.target.value })
                }
                rows={3}
              />
            </CardContent>
            <CardContent className="flex justify-end gap-2 pt-0">
              <Button variant="outline" onClick={() => setAuditDialogOpen(false)}>
                取消
              </Button>
              <Button
                onClick={confirmAudit}
                disabled={auditMutation.isPending}
                variant={auditAction.approved ? 'default' : 'destructive'}
              >
                {auditMutation.isPending ? '处理中...' : '确认'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
