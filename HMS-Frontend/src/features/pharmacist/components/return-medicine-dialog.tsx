'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { AlertTriangle, RotateCcw, Package } from 'lucide-react';
import { formatCurrency } from '@/shared/lib/utils';
import type { PendingPrescriptionVO } from '../api/schemas';

interface ReturnMedicineDialogProps {
  prescription: PendingPrescriptionVO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (reason: string) => void;
  isLoading?: boolean;
}

export function ReturnMedicineDialog({
  prescription,
  open,
  onOpenChange,
  onSubmit,
  isLoading,
}: ReturnMedicineDialogProps) {
  const [reason, setReason] = useState('');

  if (!prescription) return null;

  const handleSubmit = () => {
    if (!reason.trim()) {
      return;
    }
    onSubmit(reason);
    setReason('');
  };

  const handleClose = () => {
    setReason('');
    onOpenChange(false);
  };

  // 计算总金额
  const totalAmount = prescription.items?.reduce((sum: number, item) => 
    sum + (item.unitPrice || 0) * item.quantity, 0) || 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-600">
            <RotateCcw className="h-5 w-5" />
            退药处理
          </DialogTitle>
          <DialogDescription>
            处方号: {prescription.prescriptionNo}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 警告提示 */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium">退药注意事项：</p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>已拆封或使用的药品无法退还</li>
                <li>退药后库存将自动回滚</li>
                <li>需要患者出示原收费单据</li>
              </ul>
            </div>
          </div>

          {/* 处方信息 */}
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">患者姓名</p>
                  <p className="font-medium">{prescription.patientName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">开方医生</p>
                  <p className="font-medium">{prescription.doctorName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">处方状态</p>
                  <Badge variant="secondary">{prescription.statusDesc}</Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">创建时间</p>
                  <p className="font-medium">{prescription.createdAt}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 药品列表 */}
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium flex items-center gap-2 text-gray-700 mb-3">
                <Package className="h-4 w-4" />
                药品明细
              </h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>药品名称</TableHead>
                    <TableHead>规格</TableHead>
                    <TableHead className="text-right">数量</TableHead>
                    <TableHead className="text-right">单价</TableHead>
                    <TableHead className="text-right">金额</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prescription.items?.map((item, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{item.medicineName}</TableCell>
                      <TableCell className="text-gray-500">{item.specification}</TableCell>
                      <TableCell className="text-right">{item.quantity}{item.unit}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.unitPrice || 0)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency((item.unitPrice || 0) * item.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Separator className="my-4" />

              <div className="flex justify-between items-center">
                <span className="text-gray-500">处方总金额</span>
                <span className="text-xl font-bold text-blue-600">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* 退药原因 */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              退药原因 <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder="请输入退药原因（必填）"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
            <p className="text-xs text-gray-500">
              请详细说明退药原因，以便进行审核
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            取消
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !reason.trim()}
            variant="destructive"
          >
            {isLoading ? '处理中...' : '确认退药'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
