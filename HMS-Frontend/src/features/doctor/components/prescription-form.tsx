'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Trash2, Pill, Search } from 'lucide-react';
import type { MedicineVO, PrescriptionItemDTO } from '../api/schemas';

interface PrescriptionFormProps {
  medicines: MedicineVO[];
  onSearchMedicines: (keyword: string) => void;
  onSubmit: (data: {
    diagnosis: string;
    items: Array<{ medicineId: number; quantity: number; dosage?: string }>;
  }) => void;
  loading?: boolean;
}

export function PrescriptionForm({
  medicines,
  onSearchMedicines,
  onSubmit,
  loading,
}: PrescriptionFormProps) {
  const [diagnosis, setDiagnosis] = useState('');
  const [items, setItems] = useState<
    Array<PrescriptionItemDTO & { medicineName?: string; unitPrice?: number }>
  >([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedMedicine, setSelectedMedicine] = useState<MedicineVO | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [dosage, setDosage] = useState('');

  const handleSearch = () => {
    if (searchKeyword.length >= 2) {
      onSearchMedicines(searchKeyword);
    }
  };

  const handleAddItem = () => {
    if (!selectedMedicine) return;

    setItems((prev) => [
      ...prev,
      {
        medicineId: selectedMedicine.id,
        medicineName: selectedMedicine.name,
        unitPrice: selectedMedicine.price,
        quantity,
        dosage: dosage || '按说明书服用',
      },
    ]);

    // 重置
    setSelectedMedicine(null);
    setQuantity(1);
    setDosage('');
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0);
  };

  const handleSubmit = () => {
    onSubmit({
      diagnosis,
      items: items.map(({ medicineId, quantity, dosage }) => ({
        medicineId,
        quantity,
        dosage,
      })),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Pill className="h-5 w-5 text-[#2E86C1]" />
          开具处方
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 诊断 */}
        <div className="space-y-2">
          <Label htmlFor="diagnosis">诊断</Label>
          <Textarea
            id="diagnosis"
            placeholder="诊断结果"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            rows={2}
          />
        </div>

        {/* 药品搜索 */}
        <div className="space-y-2">
          <Label>添加药品</Label>
          <div className="flex gap-2">
            <Input
              placeholder="搜索药品名称（至少2个字）"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button variant="outline" onClick={handleSearch}>
              <Search className="h-4 w-4" />
            </Button>
          </div>

          {medicines.length > 0 && (
            <Select
              onValueChange={(value) => {
                const med = medicines.find((m) => m.id.toString() === value);
                setSelectedMedicine(med || null);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择药品" />
              </SelectTrigger>
              <SelectContent>
                {medicines.map((med) => (
                  <SelectItem key={med.id} value={med.id.toString()}>
                    <div className="flex items-center justify-between w-full">
                      <span>{med.name}</span>
                      <span className="text-slate-500 ml-4">
                        ¥{med.price.toFixed(2)} / {med.unit}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {selectedMedicine && (
            <div className="p-3 bg-slate-50 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">{selectedMedicine.name}</span>
                <Badge variant="outline">
                  库存: {selectedMedicine.stock}
                </Badge>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Label className="text-xs">数量</Label>
                  <Input
                    type="number"
                    min={1}
                    max={selectedMedicine.stock}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  />
                </div>
                <div className="flex-[2]">
                  <Label className="text-xs">用法用量</Label>
                  <Input
                    placeholder="如：每日3次，每次1片"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={handleAddItem}
                disabled={quantity > selectedMedicine.stock}
                className="w-full"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                添加到处方
              </Button>
            </div>
          )}
        </div>

        {/* 处方列表 */}
        {items.length > 0 && (
          <div className="space-y-2">
            <Label>处方明细</Label>
            <ScrollArea className="h-48 rounded-md border">
              <div className="p-4 space-y-2">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{item.medicineName}</p>
                      <p className="text-sm text-slate-500">
                        {item.dosage} · {item.quantity}单位 · ¥
                        {((item.unitPrice || 0) * item.quantity).toFixed(2)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveItem(index)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="flex items-center justify-between pt-2">
              <span className="text-slate-600">共 {items.length} 项</span>
              <span className="text-lg font-bold">
                合计: ¥{calculateTotal().toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {/* 提交按钮 */}
        <Button
          onClick={handleSubmit}
          disabled={!diagnosis.trim() || items.length === 0 || loading}
          className="w-full bg-[#2E86C1] hover:bg-blue-700"
        >
          {loading ? '提交中...' : '开具处方'}
        </Button>
      </CardContent>
    </Card>
  );
}
