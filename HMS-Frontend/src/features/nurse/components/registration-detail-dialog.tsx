'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ClipboardList, User, CreditCard, Calendar, Clock } from 'lucide-react';
import { useRegistrationDetail } from '../hooks';
import { PaymentDialog } from './payment-dialog';
import { useState } from 'react';

interface RegistrationDetailDialogProps {
  registrationId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusMap: Record<number, { label: string; color: string }> = {
  0: { label: '待就诊', color: 'bg-yellow-100 text-yellow-800' },
  1: { label: '已就诊', color: 'bg-green-100 text-green-800' },
  2: { label: '已取消', color: 'bg-gray-100 text-gray-800' },
  3: { label: '已退费', color: 'bg-red-100 text-red-800' },
  4: { label: '已缴挂号费', color: 'bg-blue-100 text-blue-800' },
  5: { label: '就诊中', color: 'bg-purple-100 text-purple-800' },
};

const paymentMethodMap: Record<number, string> = {
  1: '现金',
  2: '银行卡',
  3: '微信',
  4: '支付宝',
  5: '医保',
};

export function RegistrationDetailDialog({
  registrationId,
  open,
  onOpenChange,
}: RegistrationDetailDialogProps) {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const { data: registration, isLoading } = useRegistrationDetail(registrationId);

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <div className="flex items-center justify-center h-40">
            <div className="text-gray-500">加载中...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!registration) {
    return null;
  }

  const status = statusMap[registration.status] || { label: '未知', color: 'bg-gray-100' };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5" />
              挂号详情
            </DialogTitle>
            <DialogDescription>
              挂号单号: {registration.regNo}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* 状态标签 */}
            <div className="flex justify-center">
              <Badge className={status.color} variant="secondary">
                {status.label}
              </Badge>
            </div>

            {/* 患者信息 */}
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2 text-gray-700">
                <User className="h-4 w-4" />
                患者信息
              </h4>
              <div className="bg-gray-50 p-3 rounded-md space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">姓名</span>
                  <span className="font-medium">{registration.patientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">性别</span>
                  <span>{registration.genderDesc}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">年龄</span>
                  <span>{registration.age}岁</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">手机号</span>
                  <span>{registration.phone || '-'}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* 挂号信息 */}
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2 text-gray-700">
                <Calendar className="h-4 w-4" />
                挂号信息
              </h4>
              <div className="bg-gray-50 p-3 rounded-md space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">科室</span>
                  <span>{registration.deptName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">医生</span>
                  <span>{registration.doctorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">就诊类型</span>
                  <span>{registration.visitTypeDesc}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">排队号</span>
                  <span className="font-medium text-blue-600">{registration.queueNo}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* 支付信息 */}
            <div className="space-y-3">
              <h4 className="font-medium flex items-center gap-2 text-gray-700">
                <CreditCard className="h-4 w-4" />
                支付信息
              </h4>
              <div className="bg-gray-50 p-3 rounded-md space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">挂号费</span>
                  <span className="font-medium text-orange-600">¥{registration.regFee}</span>
                </div>
                {registration.paymentMethod && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-500">支付方式</span>
                      <span>{paymentMethodMap[registration.paymentMethod]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">支付时间</span>
                      <span>{registration.payTime || '-'}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 时间信息 */}
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              <span>创建时间: {registration.createTime}</span>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
            {/* 根据状态显示不同操作 */}
            {registration.status === 0 && (
              <Button onClick={() => setPaymentOpen(true)}>
                收取挂号费
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 收费弹窗 */}
      <PaymentDialog
        registration={registration}
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        onConfirm={async () => {
          // 收费成功后刷新详情
          setPaymentOpen(false);
        }}
      />
    </>
  );
}
