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
import { DollarSign, Search, MoreHorizontal, Eye, CreditCard, Receipt } from 'lucide-react';
import type { PendingChargeVO } from '../api/schemas';

interface PendingBillsTableProps {
  bills: PendingChargeVO[];
  isLoading?: boolean;
  onView: (bill: PendingChargeVO) => void;
  onPay: (bill: PendingChargeVO) => void;
  onRefund: (bill: PendingChargeVO) => void;
}

const statusMap: Record<number, { label: string; className: string }> = {
  0: { label: '待收费', className: 'bg-orange-100 text-orange-700 hover:bg-orange-100' },
  1: { label: '已收费', className: 'bg-green-100 text-green-700 hover:bg-green-100' },
  2: { label: '已退费', className: 'bg-gray-100 text-gray-700 hover:bg-gray-100' },
};

export function PendingBillsTable({
  bills,
  isLoading,
  onView,
  onPay,
  onRefund,
}: PendingBillsTableProps) {
  const [searchKeyword, setSearchKeyword] = useState('');

  const filteredBills = useMemo(() => {
    const keyword = searchKeyword.toLowerCase().trim();
    if (!keyword) return bills;

    return bills.filter(
      (b) =>
        b.patientName.toLowerCase().includes(keyword) ||
        b.billNo.toLowerCase().includes(keyword)
    );
  }, [bills, searchKeyword]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#F39C12]" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (bills.length === 0) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center">
            <DollarSign className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-4 text-lg font-medium text-slate-900">暂无账单</h3>
            <p className="mt-1 text-sm text-slate-500">当前没有待收费的账单</p>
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
            <DollarSign className="h-5 w-5 text-[#F39C12]" />
            待收费列表
            <Badge variant="secondary" className="ml-2">
              {filteredBills.length}
            </Badge>
          </CardTitle>
          <div className="relative w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="搜索患者姓名或账单号"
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
                <TableHead>账单号</TableHead>
                <TableHead>患者信息</TableHead>
                <TableHead>科室/医生</TableHead>
                <TableHead>项目数</TableHead>
                <TableHead>应付金额</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="w-[100px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBills.map((bill) => {
                const status = statusMap[bill.status] || {
                  label: '未知',
                  className: 'bg-gray-100 text-gray-700',
                };

                return (
                  <TableRow
                    key={bill.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => onView(bill)}
                  >
                    <TableCell className="font-medium">{bill.billNo}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{bill.patientName}</div>
                        <div className="text-xs text-slate-500">
                          {bill.gender === 1 ? '男' : '女'} | {bill.age}岁
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div>{bill.deptName}</div>
                        <div className="text-xs text-slate-500">{bill.doctorName}</div>
                      </div>
                    </TableCell>
                    <TableCell>{bill.items.length} 项</TableCell>
                    <TableCell className="font-medium text-[#27AE60]">
                      ¥{bill.payableAmount.toFixed(2)}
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
                          <DropdownMenuItem onClick={() => onView(bill)}>
                            <Eye className="mr-2 h-4 w-4" />
                            查看详情
                          </DropdownMenuItem>
                          {bill.status === 0 && (
                            <DropdownMenuItem
                              onClick={() => onPay(bill)}
                              className="text-[#27AE60]"
                            >
                              <CreditCard className="mr-2 h-4 w-4" />
                              收费
                            </DropdownMenuItem>
                          )}
                          {bill.status === 1 && (
                            <DropdownMenuItem
                              onClick={() => onRefund(bill)}
                              className="text-red-600"
                            >
                              <Receipt className="mr-2 h-4 w-4" />
                              退费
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
