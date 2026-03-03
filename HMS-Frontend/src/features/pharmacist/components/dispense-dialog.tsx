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
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Pill, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import type { PendingPrescriptionVO, PrescriptionItemVO } from '../api/schemas';

interface DispenseDialogProps {
  prescription: PendingPrescriptionVO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (items: { itemId: number; actualQuantity: number; batchNo?: string }[]) => void;
  isLoading?: boolean;
}

export function DispenseDialog({
  prescription,
  open,
  onOpenChange,
  onConfirm,
  isLoading,
}: DispenseDialogProps) {
  const [dispenseItems, setDispenseItems] = useState<Map<number, { quantity: number; batchNo: string }>>(new Map());

  if (!prescription) return null;

  const handleQuantityChange = (itemId: number, value: string) => {
    const quantity = parseInt(value) || 0;
    setDispenseItems((prev) => {
      const next = new Map(prev);
      const existing = next.get(itemId) || { quantity: 0, batchNo: '' };
      next.set(itemId, { ...existing, quantity });
      return next;
    });
  };

  const handleBatchNoChange = (itemId: number, value: string) => {
    setDispenseItems((prev) => {
      const next = new Map(prev);
      const existing = next.get(itemId) || { quantity: 0, batchNo: '' };
      next.set(itemId, { ...existing, batchNo: value });
      return next;
    });
  };

  const handleConfirm = () => {
    const items = prescription.items
      .map((item) => {
        const dispenseItem = dispenseItems.get(item.id);
        return {
          itemId: item.id,
          actualQuantity: dispenseItem?.quantity || item.quantity,
          batchNo: dispenseItem?.batchNo || undefined,
        };
      })
      .filter((item) => item.actualQuantity > 0);

    onConfirm(items);
  };

  const hasStockIssues = prescription.items.some((item) => item.stock < item.quantity);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-[#2E86C1]" />
            发药确认
          </DialogTitle>
          <DialogDescription>
            请核对处方信息并填写实际发药数量
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 处方基本信息 */}
          <div className="bg-slate-50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">处方号</span>
              <span className="font-medium">{prescription.prescriptionNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">患者</span>
              <span className="font-medium">
                {prescription.patientName} ({prescription.gender === 1 ? '男' : '女'}, {prescription.age}岁)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">诊断</span>
              <span className="font-medium text-right max-w-[60%]">{prescription.diagnosis}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">开方医生</span>
              <span className="font-medium">{prescription.doctorName}</span>
            </div>
          </div>

          {/* 库存警告 */}
          {hasStockIssues && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2 text-red-700">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">部分药品库存不足，请确认实际可发数量</span>
            </div>
          )}

          {/* 药品列表 */}
          <div>
            <h4 className="text-sm font-medium mb-2">药品明细</h4>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>药品名称</TableHead>
                    <TableHead>规格</TableHead>
                    <TableHead>用法用量</TableHead>
                    <TableHead>库存</TableHead>
                    <TableHead>应发数量</TableHead>
                    <TableHead className="w-[100px]">实发数量</TableHead>
                    <TableHead className="w-[120px]">批次号</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prescription.items.map((item) => (
                    <DispenseItemRow
                      key={item.id}
                      item={item}
                      actualQuantity={dispenseItems.get(item.id)?.quantity || item.quantity}
                      batchNo={dispenseItems.get(item.id)?.batchNo || ''}
                      onQuantityChange={(value) => handleQuantityChange(item.id, value)}
                      onBatchNoChange={(value) => handleBatchNoChange(item.id, value)}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 总金额 */}
          <div className="flex justify-between items-center pt-4 border-t">
            <span className="text-slate-500">总金额</span>
            <span className="text-xl font-bold text-[#27AE60]">
              ¥{prescription.totalAmount.toFixed(2)}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-[#2E86C1] hover:bg-[#2E86C1]/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <Pill className="mr-2 h-4 w-4" />
                确认发药
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface DispenseItemRowProps {
  item: PrescriptionItemVO;
  actualQuantity: number;
  batchNo: string;
  onQuantityChange: (value: string) => void;
  onBatchNoChange: (value: string) => void;
}

function DispenseItemRow({
  item,
  actualQuantity,
  batchNo,
  onQuantityChange,
  onBatchNoChange,
}: DispenseItemRowProps) {
  const isLowStock = item.stock < item.quantity;

  return (
    <TableRow className={cn(isLowStock && 'bg-red-50/50')}>
      <TableCell className="font-medium">{item.medicineName}</TableCell>
      <TableCell className="text-sm text-slate-500">{item.specification}</TableCell>
      <TableCell className="text-sm max-w-[150px] truncate" title={item.dosage}>
        {item.dosage}
      </TableCell>
      <TableCell>
        <span className={cn('text-sm', isLowStock && 'text-red-600 font-medium')}>
          {item.stock}
        </span>
        {isLowStock && (
          <Badge variant="destructive" className="ml-2 text-xs">
            不足
          </Badge>
        )}
      </TableCell>
      <TableCell>{item.quantity}</TableCell>
      <TableCell>
        <Input
          type="number"
          min={0}
          max={item.stock}
          value={actualQuantity}
          onChange={(e) => onQuantityChange(e.target.value)}
          className={cn('w-20 h-8', isLowStock && 'border-red-300')}
        />
      </TableCell>
      <TableCell>
        <Input
          type="text"
          placeholder="批次号"
          value={batchNo}
          onChange={(e) => onBatchNoChange(e.target.value)}
          className="w-full h-8 text-sm"
        />
      </TableCell>
    </TableRow>
  );
}
