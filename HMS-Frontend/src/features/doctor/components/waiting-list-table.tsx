'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Stethoscope, FileText, Play, CheckCircle } from 'lucide-react';
import type { WaitingRegistrationVO } from '../api/schemas';

interface WaitingListTableProps {
  data: WaitingRegistrationVO[];
  onViewDetail: (reg: WaitingRegistrationVO) => void;
  onStartVisit: (reg: WaitingRegistrationVO) => void;
  onCompleteVisit: (reg: WaitingRegistrationVO) => void;
  loading?: boolean;
}

// 状态标签
const getStatusBadge = (status: number, statusDesc: string) => {
  const styles: Record<number, string> = {
    0: 'bg-blue-50 text-blue-700 border-blue-200', // 待就诊
    5: 'bg-yellow-50 text-yellow-700 border-yellow-200', // 就诊中
    1: 'bg-green-50 text-green-700 border-green-200', // 已就诊
  };

  return (
    <Badge variant="outline" className={styles[status] || ''}>
      {statusDesc}
    </Badge>
  );
};

// 加载骨架屏
function TableSkeleton() {
  return (
    <>
      {[1, 2, 3].map((i) => (
        <TableRow key={i}>
          <TableCell><Skeleton className="h-4 w-24" /></TableCell>
          <TableCell>
            <div className="space-y-1">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
          </TableCell>
          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
          <TableCell><Skeleton className="h-5 w-16" /></TableCell>
          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
        </TableRow>
      ))}
    </>
  );
}

export function WaitingListTable({
  data,
  onViewDetail,
  onStartVisit,
  onCompleteVisit,
  loading,
}: WaitingListTableProps) {
  if (loading) {
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>排队号</TableHead>
              <TableHead>患者信息</TableHead>
              <TableHead>排队时间</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableSkeleton />
          </TableBody>
        </Table>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center rounded-lg border border-dashed">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
          <Stethoscope className="h-6 w-6 text-slate-400" />
        </div>
        <h3 className="text-base font-medium text-slate-900">暂无候诊患者</h3>
        <p className="text-sm text-slate-500 mt-1">
          当前没有待接诊的患者，可以稍作休息
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50">
            <TableHead className="font-semibold">排队号</TableHead>
            <TableHead className="font-semibold">患者信息</TableHead>
            <TableHead className="font-semibold">就诊类型</TableHead>
            <TableHead className="font-semibold">状态</TableHead>
            <TableHead className="text-right font-semibold">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((reg, index) => (
            <TableRow key={`${reg.id}-${index}`} className="group">
              <TableCell className="font-medium">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-blue-50 text-blue-700 font-bold">
                  {reg.queueNo}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{reg.patientName}</p>
                    <p className="text-xs text-slate-500">
                      {reg.gender === 1 ? '男' : '女'} · {reg.age}岁
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-sm text-slate-700">{reg.statusDesc}</span>
              </TableCell>
              <TableCell>
                {getStatusBadge(reg.status, reg.statusDesc)}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onViewDetail(reg)}
                    className="h-8"
                  >
                    <FileText className="mr-1.5 h-3.5 w-3.5" />
                    详情
                  </Button>

                  {reg.status === 0 && (
                    <Button
                      size="sm"
                      onClick={() => onStartVisit(reg)}
                      className="h-8 bg-[#2E86C1] hover:bg-blue-700"
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5" />
                      接诊
                    </Button>
                  )}

                  {reg.status === 5 && (
                    <Button
                      size="sm"
                      onClick={() => onCompleteVisit(reg)}
                      className="h-8 bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                      完成
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
