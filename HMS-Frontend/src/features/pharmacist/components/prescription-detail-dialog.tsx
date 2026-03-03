'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { FileText, User, Stethoscope, Clock } from 'lucide-react';
import type { PendingPrescriptionVO } from '../api/schemas';
import { PrescriptionStatus, PRESCRIPTION_STATUS_LABEL } from '@/shared/types/prescription';

interface PrescriptionDetailDialogProps {
  prescription: PendingPrescriptionVO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusMap: Record<number, { label: string; color: string }> = {
  [PrescriptionStatus.DRAFT]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.DRAFT], color: 'bg-slate-100 text-slate-700' },
  [PrescriptionStatus.ISSUED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.ISSUED], color: 'bg-yellow-100 text-yellow-800' },
  [PrescriptionStatus.REVIEWED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.REVIEWED], color: 'bg-blue-100 text-blue-700' },
  [PrescriptionStatus.PAID]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.PAID], color: 'bg-green-100 text-green-700' },
  [PrescriptionStatus.DISPENSED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.DISPENSED], color: 'bg-gray-100 text-gray-700' },
  [PrescriptionStatus.REFUNDED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.REFUNDED], color: 'bg-red-100 text-red-700' },
};

export function PrescriptionDetailDialog({
  prescription,
  open,
  onOpenChange,
}: PrescriptionDetailDialogProps) {
  if (!prescription) return null;

  const status = statusMap[prescription.status] || { label: '未知', color: 'bg-gray-100' };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#2E86C1]" />
            处方详情
          </DialogTitle>
          <DialogDescription>处方号: {prescription.prescriptionNo}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 状态标签 */}
          <div className="flex items-center gap-4">
            <Badge className={status.color}>{status.label}</Badge>
            <span className="text-sm text-slate-500 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {new Date(prescription.createdAt).toLocaleString('zh-CN')}
            </span>
          </div>

          {/* 患者信息 */}
          <div className="bg-slate-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
              <User className="h-4 w-4 text-slate-500" />
              患者信息
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">姓名:</span>
                <span className="ml-2 font-medium">{prescription.patientName}</span>
              </div>
              <div>
                <span className="text-slate-500">性别:</span>
                <span className="ml-2">{prescription.gender === 1 ? '男' : '女'}</span>
              </div>
              <div>
                <span className="text-slate-500">年龄:</span>
                <span className="ml-2">{prescription.age} 岁</span>
              </div>
              <div>
                <span className="text-slate-500">患者ID:</span>
                <span className="ml-2">{prescription.patientId}</span>
              </div>
            </div>
          </div>

          {/* 诊疗信息 */}
          <div className="bg-slate-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-slate-500" />
              诊疗信息
            </h4>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-slate-500">诊断:</span>
                <span className="ml-2 font-medium">{prescription.diagnosis}</span>
              </div>
              <div>
                <span className="text-slate-500">开方医生:</span>
                <span className="ml-2">{prescription.doctorName}</span>
              </div>
              <div>
                <span className="text-slate-500">科室:</span>
                <span className="ml-2">{prescription.deptName}</span>
              </div>
            </div>
          </div>

          {/* 药品明细 */}
          <div>
            <h4 className="text-sm font-medium mb-3">药品明细</h4>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>序号</TableHead>
                    <TableHead>药品名称</TableHead>
                    <TableHead>规格</TableHead>
                    <TableHead>用法用量</TableHead>
                    <TableHead className="text-right">单价</TableHead>
                    <TableHead className="text-right">数量</TableHead>
                    <TableHead className="text-right">小计</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prescription.items.map((item, index) => (
                    <TableRow key={item.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-medium">{item.medicineName}</TableCell>
                      <TableCell className="text-sm text-slate-500">
                        {item.specification}
                      </TableCell>
                      <TableCell className="text-sm max-w-[150px] truncate" title={item.dosage}>
                        {item.dosage}
                      </TableCell>
                      <TableCell className="text-right">
                        ¥{item.unitPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.quantity} {item.unit}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ¥{item.totalPrice.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 费用汇总 */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">药品总数</span>
              <span>{prescription.items.length} 种</span>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-slate-500">总金额</span>
              <span className="text-2xl font-bold text-[#27AE60]">
                ¥{prescription.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
