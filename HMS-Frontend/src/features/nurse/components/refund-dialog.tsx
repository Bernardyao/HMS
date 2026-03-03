'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertTriangle, Receipt } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useRefundRegistration } from '../hooks';

interface RefundDialogProps {
  registrationId: number | null;
  regNo?: string;
  patientName?: string;
  regFee?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RefundDialog({
  registrationId,
  regNo,
  patientName,
  regFee,
  open,
  onOpenChange,
}: RefundDialogProps) {
  const [reason, setReason] = useState('');
  const refundMutation = useRefundRegistration();

  const handleRefund = async () => {
    if (!registrationId) return;
    
    await refundMutation.mutateAsync(registrationId);
    setReason('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <Receipt className="h-5 w-5" />
            挂号退费
          </DialogTitle>
          <DialogDescription>
            确认要对该挂号记录进行退费吗？
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 警告提示 */}
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>注意</AlertTitle>
            <AlertDescription>
              退费操作不可逆，退款将按原支付路径退回。
            </AlertDescription>
          </Alert>

          {/* 挂号信息 */}
          <div className="bg-gray-50 p-3 rounded-md space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-500">挂号单号</span>
              <span className="font-medium">{regNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">患者姓名</span>
              <span>{patientName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">退费金额</span>
              <span className="font-medium text-red-600">¥{regFee}</span>
            </div>
          </div>

          {/* 退费原因 */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              退费原因 <span className="text-gray-400">(选填)</span>
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="请输入退费原因，例如：患者要求、挂错科室等"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            variant="destructive"
            onClick={handleRefund}
            disabled={refundMutation.isPending}
          >
            {refundMutation.isPending ? '处理中...' : '确认退费'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
