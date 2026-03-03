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
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

import { Loader2, CreditCard } from 'lucide-react';
import type { PendingChargeVO } from '../api/schemas';

interface PaymentDialogProps {
  bill: PendingChargeVO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (payMethod: number) => void;
  isLoading?: boolean;
}

const paymentMethods = [
  { value: 1, label: '现金', icon: '💵' },
  { value: 2, label: '医保', icon: '🏥' },
  { value: 3, label: '银行卡', icon: '💳' },
  { value: 4, label: '微信支付', icon: '📱' },
  { value: 5, label: '支付宝', icon: '💰' },
];

export function PaymentDialog({
  bill,
  open,
  onOpenChange,
  onConfirm,
  isLoading,
}: PaymentDialogProps) {
  const [selectedMethod, setSelectedMethod] = useState<string>('4');

  if (!bill) return null;

  const handleConfirm = () => {
    onConfirm(parseInt(selectedMethod, 10));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-[#F39C12]" />
            收费确认
          </DialogTitle>
          <DialogDescription>请选择支付方式并确认收费</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 账单信息 */}
          <div className="bg-slate-50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">账单号</span>
              <span className="font-medium">{bill.billNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">患者</span>
              <span className="font-medium">
                {bill.patientName} ({bill.gender === 1 ? '男' : '女'}, {bill.age}岁)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">项目数</span>
              <span className="font-medium">{bill.items.length} 项</span>
            </div>
            {bill.discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-sm text-slate-500">优惠金额</span>
                <span className="font-medium text-red-500">
                  -¥{bill.discountAmount.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t">
              <span className="text-sm font-medium">应付金额</span>
              <span className="text-xl font-bold text-[#27AE60]">
                ¥{bill.payableAmount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* 支付方式 */}
          <div>
            <h4 className="text-sm font-medium mb-3">选择支付方式</h4>
            <RadioGroup
              value={selectedMethod}
              onValueChange={setSelectedMethod}
              className="grid grid-cols-2 gap-2"
            >
              {paymentMethods.map((method) => (
                <div key={method.value}>
                  <RadioGroupItem
                    value={method.value.toString()}
                    id={`method-${method.value}`}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={`method-${method.value}`}
                    className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-transparent p-4 hover:bg-slate-50 peer-data-[state=checked]:border-[#F39C12] peer-data-[state=checked]:bg-orange-50 cursor-pointer transition-all"
                  >
                    <span className="text-2xl mb-1">{method.icon}</span>
                    <span className="text-sm font-medium">{method.label}</span>
                  </label>
                </div>
              ))}
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-[#F39C12] hover:bg-[#F39C12]/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-4 w-4" />
                确认收费 ¥{bill.payableAmount.toFixed(2)}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
