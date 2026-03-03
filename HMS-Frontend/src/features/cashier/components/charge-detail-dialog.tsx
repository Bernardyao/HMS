'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  User, 
  CreditCard, 
  Calendar, 
  Clock, 
  FileText,
  Printer,
  Receipt
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/shared/lib/utils';
import type { ChargeDetailVO, PendingChargeVO } from '../api/schemas';

interface ChargeDetailDialogProps {
  charge: ChargeDetailVO | PendingChargeVO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// 状态映射
const statusMap: Record<number, { label: string; color: string }> = {
  0: { label: '未支付', color: 'bg-yellow-100 text-yellow-800' },
  1: { label: '已支付', color: 'bg-green-100 text-green-800' },
  2: { label: '已退费', color: 'bg-red-100 text-red-800' },
};

// 支付方式映射
const paymentMethodMap: Record<number, string> = {
  1: '现金',
  2: '医保',
  3: '银行卡',
  4: '微信支付',
  5: '支付宝',
};

export function ChargeDetailDialog({
  charge,
  open,
  onOpenChange,
}: ChargeDetailDialogProps) {
  if (!charge) return null;

  const status = statusMap[charge.status] || { label: '未知', color: 'bg-gray-100' };
  
  // 适配两种类型的字段差异
  const chargeNo = 'chargeNo' in charge ? charge.chargeNo : (charge as PendingChargeVO).billNo;
  const createdAt = 'createdAt' in charge ? charge.createdAt : (charge as PendingChargeVO).createdAt;
  const payTime = charge.payTime;
  const phone = 'phone' in charge ? (charge as ChargeDetailVO).phone : undefined;
  const receiptNo = 'receiptNo' in charge ? (charge as ChargeDetailVO).receiptNo : undefined;
  const cashierName = 'cashierName' in charge ? (charge as ChargeDetailVO).cashierName : undefined;

  // 打印收费单
  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            收费单详情
          </DialogTitle>
          <DialogDescription>
            收费单号: {chargeNo}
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
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium flex items-center gap-2 text-gray-700 mb-3">
                <User className="h-4 w-4" />
                患者信息
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">姓名</p>
                  <p className="font-medium">{charge.patientName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">性别</p>
                  <p>{charge.gender === 1 ? '男' : charge.gender === 0 ? '女' : '未知'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">年龄</p>
                  <p>{charge.age}岁</p>
                </div>
                {phone && (
                  <div>
                    <p className="text-sm text-gray-500">联系电话</p>
                    <p>{phone}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 挂号信息 */}
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium flex items-center gap-2 text-gray-700 mb-3">
                <FileText className="h-4 w-4" />
                就诊信息
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">科室</p>
                  <p className="font-medium">{charge.deptName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">医生</p>
                  <p className="font-medium">{charge.doctorName}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 收费项目 */}
          <Card>
            <CardContent className="p-4">
              <h4 className="font-medium flex items-center gap-2 text-gray-700 mb-3">
                <CreditCard className="h-4 w-4" />
                收费项目
              </h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>项目</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead className="text-right">单价</TableHead>
                    <TableHead className="text-right">数量</TableHead>
                    <TableHead className="text-right">金额</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {charge.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>{item.itemName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {item.itemTypeDesc}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(item.totalPrice)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Separator className="my-4" />

              {/* 金额汇总 */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">总金额</span>
                  <span>{formatCurrency(charge.totalAmount)}</span>
                </div>
                {charge.discountAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">优惠金额</span>
                    <span className="text-green-600">-{formatCurrency(charge.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold">
                  <span>应付金额</span>
                  <span className="text-blue-600">{formatCurrency(charge.payableAmount)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 支付信息 */}
          {charge.status === 1 && (
            <Card>
              <CardContent className="p-4">
                <h4 className="font-medium flex items-center gap-2 text-gray-700 mb-3">
                  <CreditCard className="h-4 w-4" />
                  支付信息
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">支付方式</p>
                    <p className="font-medium">
                      {charge.payMethodDesc || paymentMethodMap[charge.payMethod || 0] || '-'}
                    </p>
                  </div>
                  {receiptNo && (
                    <div>
                      <p className="text-sm text-gray-500">收据号</p>
                      <p className="font-medium">{receiptNo}</p>
                    </div>
                  )}
                  {payTime && (
                    <div>
                      <p className="text-sm text-gray-500">支付时间</p>
                      <p className="font-medium">{payTime}</p>
                    </div>
                  )}
                  {cashierName && (
                    <div>
                      <p className="text-sm text-gray-500">收费员</p>
                      <p className="font-medium">{cashierName}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 时间信息 */}
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>创建: {formatDate(createdAt)}</span>
            </div>
            {payTime && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>支付: {payTime}</span>
              </div>
            )}
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              关闭
            </Button>
            {charge.status === 1 && (
              <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                打印
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
