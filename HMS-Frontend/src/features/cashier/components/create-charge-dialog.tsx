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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Plus, Trash2, Receipt, Search } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/shared/lib/utils';
import type { CreateChargeDTO } from '../api/schemas';

interface CreateChargeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreateChargeDTO) => void;
  isLoading?: boolean;
}

// 收费项目类型
const itemTypes = [
  { value: 'REGISTRATION', label: '挂号费' },
  { value: 'PRESCRIPTION', label: '药品费' },
  { value: 'EXAMINATION', label: '检查费' },
  { value: 'TREATMENT', label: '治疗费' },
  { value: 'MATERIAL', label: '材料费' },
  { value: 'OTHER', label: '其他' },
];

interface ChargeItem {
  itemType: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
}

export function CreateChargeDialog({
  open,
  onOpenChange,
  onSubmit,
  isLoading,
}: CreateChargeDialogProps) {
  const [registrationId, setRegistrationId] = useState<string>('');
  const [chargeType, setChargeType] = useState<string>('REGISTRATION');
  const [items, setItems] = useState<ChargeItem[]>([
    { itemType: 'REGISTRATION', itemName: '', quantity: 1, unitPrice: 0 },
  ]);

  // 添加项目
  const addItem = () => {
    setItems([...items, { itemType: 'OTHER', itemName: '', quantity: 1, unitPrice: 0 }]);
  };

  // 删除项目
  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // 更新项目
  const updateItem = (index: number, field: keyof ChargeItem, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  // 计算总金额
  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  // 提交表单
  const handleSubmit = () => {
    // 验证
    if (!registrationId || parseInt(registrationId) <= 0) {
      toast.error('请输入有效的挂号ID');
      return;
    }

    if (items.length === 0) {
      toast.error('请至少添加一个收费项目');
      return;
    }

    for (const item of items) {
      if (!item.itemName.trim()) {
        toast.error('请输入项目名称');
        return;
      }
      if (item.quantity <= 0) {
        toast.error('数量必须大于0');
        return;
      }
      if (item.unitPrice < 0) {
        toast.error('单价不能为负数');
        return;
      }
    }

    const data: CreateChargeDTO = {
      registrationId: parseInt(registrationId),
      chargeType: chargeType as 'REGISTRATION' | 'PRESCRIPTION' | 'COMBINED',
      items: items.map(item => ({
        itemType: item.itemType,
        itemName: item.itemName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    };

    onSubmit(data);
  };

  // 重置表单
  const handleClose = () => {
    setRegistrationId('');
    setChargeType('REGISTRATION');
    setItems([{ itemType: 'REGISTRATION', itemName: '', quantity: 1, unitPrice: 0 }]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            创建收费单
          </DialogTitle>
          <DialogDescription>
            为挂号患者创建新的收费单
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 基本信息 */}
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="registrationId">
                    挂号ID <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="registrationId"
                      type="number"
                      placeholder="请输入挂号ID"
                      value={registrationId}
                      onChange={(e) => setRegistrationId(e.target.value)}
                    />
                    <Button variant="outline" size="icon">
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="chargeType">
                    收费类型 <span className="text-red-500">*</span>
                  </Label>
                  <Select value={chargeType} onValueChange={setChargeType}>
                    <SelectTrigger id="chargeType">
                      <SelectValue placeholder="选择收费类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="REGISTRATION">挂号费</SelectItem>
                      <SelectItem value="PRESCRIPTION">处方费</SelectItem>
                      <SelectItem value="COMBINED">综合收费</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 收费项目 */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium">收费项目</h4>
                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                  <Plus className="mr-2 h-4 w-4" />
                  添加项目
                </Button>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>类型</TableHead>
                    <TableHead>项目名称</TableHead>
                    <TableHead className="text-right">单价</TableHead>
                    <TableHead className="text-right">数量</TableHead>
                    <TableHead className="text-right">金额</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Select
                          value={item.itemType}
                          onValueChange={(value) => updateItem(index, 'itemType', value)}
                        >
                          <SelectTrigger className="w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {itemTypes.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          value={item.itemName}
                          onChange={(e) => updateItem(index, 'itemName', e.target.value)}
                          placeholder="项目名称"
                          className="min-w-[120px]"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                          className="w-24 text-right"
                          min={0}
                          step={0.01}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 0)}
                          className="w-20 text-right"
                          min={1}
                        />
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </TableCell>
                      <TableCell>
                        {items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeItem(index)}
                            className="h-8 w-8 text-red-500 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Separator className="my-4" />

              {/* 金额汇总 */}
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-500">
                  共 {items.length} 个项目
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-gray-500">总计:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            取消
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isLoading || !registrationId}
          >
            {isLoading ? '创建中...' : '创建收费单'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
