'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Pill, Search, MoreHorizontal, Eye, CheckCircle, XCircle, RotateCcw } from 'lucide-react';

import type { PendingPrescriptionVO } from '../api/schemas';
import { PrescriptionStatus, PRESCRIPTION_STATUS_LABEL } from '@/shared/types/prescription';

interface PendingPrescriptionsTableProps {
  prescriptions: PendingPrescriptionVO[];
  isLoading?: boolean;
  onView: (prescription: PendingPrescriptionVO) => void;
  onAudit: (prescription: PendingPrescriptionVO, approved: boolean) => void;
  onDispense: (prescription: PendingPrescriptionVO) => void;
  onReturn?: (prescription: PendingPrescriptionVO) => void;
}

const statusMap: Record<number, { label: string; className: string }> = {
  [PrescriptionStatus.DRAFT]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.DRAFT], className: 'bg-slate-100 text-slate-700 hover:bg-slate-100' },
  [PrescriptionStatus.ISSUED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.ISSUED], className: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100' },
  [PrescriptionStatus.REVIEWED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.REVIEWED], className: 'bg-blue-100 text-blue-700 hover:bg-blue-100' },
  [PrescriptionStatus.PAID]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.PAID], className: 'bg-green-100 text-green-700 hover:bg-green-100' },
  [PrescriptionStatus.DISPENSED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.DISPENSED], className: 'bg-gray-100 text-gray-700 hover:bg-gray-100' },
  [PrescriptionStatus.REFUNDED]: { label: PRESCRIPTION_STATUS_LABEL[PrescriptionStatus.REFUNDED], className: 'bg-red-100 text-red-700 hover:bg-red-100' },
};

export function PendingPrescriptionsTable({
  prescriptions,
  isLoading,
  onView,
  onAudit,
  onDispense,
  onReturn,
}: PendingPrescriptionsTableProps) {
  const [searchKeyword, setSearchKeyword] = useState('');

  const filteredPrescriptions = useMemo(() => {
    const keyword = searchKeyword.toLowerCase().trim();
    if (!keyword) return prescriptions;
    
    return prescriptions.filter(
      (p) =>
        p.patientName.toLowerCase().includes(keyword) ||
        p.prescriptionNo.toLowerCase().includes(keyword)
    );
  }, [prescriptions, searchKeyword]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2E86C1]" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (prescriptions.length === 0) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center">
            <Pill className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-lg font-medium text-slate-900">暂无处方</h3>
            <p className="mt-1 text-sm text-slate-500">当前没有待发药的处方</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Pill className="h-5 w-5 text-[#2E86C1]" />
            待发药列表
            <Badge variant="secondary" className="ml-2">
              {filteredPrescriptions.length}
            </Badge>
          </CardTitle>
          <div className="relative w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="搜索患者姓名或处方号"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>处方号</TableHead>
                <TableHead>患者信息</TableHead>
                <TableHead>诊断</TableHead>
                <TableHead>开方医生</TableHead>
                <TableHead>药品数量</TableHead>
                <TableHead>金额</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="w-[100px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPrescriptions.map((prescription) => {
                const status = statusMap[prescription.status] || {
                  label: '未知',
                  variant: 'secondary',
                };

                return (
                  <TableRow
                    key={prescription.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => onView(prescription)}
                  >
                    <TableCell className="font-medium">
                      {prescription.prescriptionNo}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{prescription.patientName}</div>
                        <div className="text-xs text-slate-500">
                          {prescription.gender === 1 ? '男' : '女'} | {prescription.age}岁
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[150px] truncate" title={prescription.diagnosis}>
                        {prescription.diagnosis}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div>{prescription.doctorName}</div>
                        <div className="text-xs text-slate-500">{prescription.deptName}</div>
                      </div>
                    </TableCell>
                    <TableCell>{prescription.items.length} 种</TableCell>
                    <TableCell className="font-medium text-[#27AE60]">
                      ¥{prescription.totalAmount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge className={status.className}>{status.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onView(prescription)}>
                            <Eye className="mr-2 h-4 w-4" />
                            查看详情
                          </DropdownMenuItem>
                          {prescription.status === PrescriptionStatus.ISSUED && (
                            <>
                              <DropdownMenuItem
                                onClick={() => onAudit(prescription, true)}
                                className="text-green-600"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                审核通过
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => onAudit(prescription, false)}
                                className="text-red-600"
                              >
                                <XCircle className="mr-2 h-4 w-4" />
                                驳回
                              </DropdownMenuItem>
                            </>
                          )}
                          {prescription.status === PrescriptionStatus.PAID && (
                            <DropdownMenuItem
                              onClick={() => onDispense(prescription)}
                              className="text-[#2E86C1]"
                            >
                              <Pill className="mr-2 h-4 w-4" />
                              发药
                            </DropdownMenuItem>
                          )}
                          {prescription.status === PrescriptionStatus.DISPENSED && onReturn && (
                            <DropdownMenuItem
                              onClick={() => onReturn(prescription)}
                              className="text-amber-600"
                            >
                              <RotateCcw className="mr-2 h-4 w-4" />
                              退药
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
