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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { NurseRegistrationVO } from '../types';
import { Loader2, CreditCard, User, Stethoscope, DollarSign, Wallet, Building2, Smartphone } from 'lucide-react';

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  registration: NurseRegistrationVO | null;
  onConfirm: (method: number) => Promise<void>;
}

const paymentMethods = [
  { value: '1', label: '现金', icon: DollarSign, color: 'text-green-600' },
  { value: '2', label: '银行卡', icon: Building2, color: 'text-blue-600' },
  { value: '3', label: '微信支付', icon: Smartphone, color: 'text-emerald-600' },
  { value: '4', label: '支付宝', icon: Wallet, color: 'text-sky-600' },
  { value: '5', label: '医保卡', icon: CreditCard, color: 'text-orange-600' },
];

export function PaymentDialog({
  open,
  onOpenChange,
  registration,
  onConfirm,
}: PaymentDialogProps) {
  const [method, setMethod] = useState<string>('3');
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await onConfirm(parseInt(method));
      onOpenChange(false);
    } finally {
      setIsLoading(false);
    }
  };

  if (!registration) return null;

  const selectedMethod = paymentMethods.find(m => m.value === method);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-blue-100">
              <CreditCard className="h-5 w-5 text-[#2E86C1]" />
            </div>
            <DialogTitle className="text-xl">收取挂号费</DialogTitle>
          </div>
          <DialogDescription>
            请核对患者信息并选择支付方式完成收费
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 患者信息卡片 */}
          <Card className="bg-slate-50 border-slate-200">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-[#2E86C1]" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{registration.patientName}</p>
                  <p className="text-sm text-slate-500">
                    {registration.genderDesc} · {registration.age}岁
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-slate-900">{registration.deptName}</p>
                  <p className="text-sm text-slate-500">{registration.doctorName}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 金额显示 */}
          <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border border-orange-100">
            <span className="text-slate-600 font-medium">应收金额</span>
            <span className="text-3xl font-bold text-orange-600">
              ¥{registration.registrationFee.toFixed(2)}
            </span>
          </div>

          {/* 支付方式 */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">支付方式</label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className="h-12">
                <SelectValue>
                  {selectedMethod && (
                    <div className="flex items-center gap-2">
                      <selectedMethod.icon className={`h-5 w-5 ${selectedMethod.color}`} />
                      <span>{selectedMethod.label}</span>
                    </div>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {paymentMethods.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    <div className="flex items-center gap-2">
                      <m.icon className={`h-4 w-4 ${m.color}`} />
                      <span>{m.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)} 
            disabled={isLoading}
            className="flex-1"
          >
            取消
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={isLoading}
            className="flex-1 bg-[#2E86C1] hover:bg-blue-700 h-11"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <DollarSign className="mr-2 h-4 w-4" />
                确认收费
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
