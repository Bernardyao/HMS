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
import { NurseRegistrationVO } from '../types';
import { CreditCard, Ban, User, Stethoscope, FileText, Eye, Receipt } from 'lucide-react';

interface RegistrationsTableProps {
  data: NurseRegistrationVO[];
  onPay: (reg: NurseRegistrationVO) => void;
  onCancel: (reg: NurseRegistrationVO) => void;
  onViewDetail?: (reg: NurseRegistrationVO) => void;
  onRefund?: (reg: NurseRegistrationVO) => void;
  loading?: boolean;
}

const getStatusBadge = (status: number, name: string) => {
  const styles = {
    0: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-50', // 待就诊
    1: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-50', // 已就诊
    2: 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-100', // 已取消
  };
  
  return (
    <Badge variant="outline" className={styles[status as keyof typeof styles] || ''}>
      {name}
    </Badge>
  );
};

const getPayStatusBadge = (status: number) => {
  // 后端无payStatus字段，用status判断：4=已缴挂号费，0=待就诊(待收费)
  if (status === 4) {
    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        已缴费
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
      待缴费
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
          <TableCell>
            <div className="space-y-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          </TableCell>
          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
          <TableCell><Skeleton className="h-5 w-14" /></TableCell>
          <TableCell><Skeleton className="h-5 w-14" /></TableCell>
          <TableCell><Skeleton className="h-8 w-24" /></TableCell>
        </TableRow>
      ))}
    </>
  );
}

export function RegistrationsTable({ data, onPay, onCancel, onViewDetail, onRefund, loading }: RegistrationsTableProps) {
  if (loading) {
    return (
      <div className="p-4">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/50">
              <TableHead className="font-semibold text-slate-700">挂号单号</TableHead>
              <TableHead className="font-semibold text-slate-700">患者信息</TableHead>
              <TableHead className="font-semibold text-slate-700">科室/医生</TableHead>
              <TableHead className="font-semibold text-slate-700">就诊类型</TableHead>
              <TableHead className="font-semibold text-slate-700">挂号费</TableHead>
              <TableHead className="font-semibold text-slate-700">缴费状态</TableHead>
              <TableHead className="font-semibold text-slate-700">就诊状态</TableHead>
              <TableHead className="text-right font-semibold text-slate-700">操作</TableHead>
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
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
          <FileText className="h-8 w-8 text-slate-400" />
        </div>
        <h3 className="text-lg font-medium text-slate-900">暂无挂号记录</h3>
        <p className="text-sm text-slate-500 mt-1 max-w-sm">
          今日还没有挂号记录，您可以点击&quot;现场挂号&quot;按钮为患者办理挂号
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
            <TableHead className="font-semibold text-slate-700 whitespace-nowrap">挂号单号</TableHead>
            <TableHead className="font-semibold text-slate-700">患者信息</TableHead>
            <TableHead className="font-semibold text-slate-700">科室/医生</TableHead>
            <TableHead className="font-semibold text-slate-700">就诊类型</TableHead>
            <TableHead className="font-semibold text-slate-700">挂号费</TableHead>
            <TableHead className="font-semibold text-slate-700">缴费状态</TableHead>
            <TableHead className="font-semibold text-slate-700">就诊状态</TableHead>
            <TableHead className="text-right font-semibold text-slate-700">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((reg, index) => (
            <TableRow key={`${reg.id}-${index}`} className="group hover:bg-slate-50/50">
              <TableCell className="font-medium text-slate-900 whitespace-nowrap">
                {reg.regNo}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <User className="h-4 w-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{reg.patientName}</p>
                    <p className="text-xs text-slate-500">
                      {reg.genderDesc} · {reg.age}岁
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Stethoscope className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-slate-900">{reg.deptName}</p>
                    <p className="text-xs text-slate-500">{reg.doctorName}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-sm text-slate-700">{reg.visitTypeDesc}</span>
              </TableCell>
              <TableCell>
                <span className="font-semibold text-slate-900">
                  ¥{reg.registrationFee.toFixed(2)}
                </span>
              </TableCell>
              <TableCell>{getPayStatusBadge(reg.status)}</TableCell>
              <TableCell>{getStatusBadge(reg.status, reg.statusDesc)}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  {/* 查看详情 */}
                  {onViewDetail && (
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => onViewDetail(reg)} 
                      className="h-8 px-2 text-slate-600 hover:text-slate-900"
                      aria-label={`查看 ${reg.patientName} 挂号详情`}
                      title={`查看 ${reg.patientName} 挂号详情`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  
                  {/* 收费 */}
                  {reg.status === 0 && (
                    <Button 
                      size="sm" 
                      onClick={() => onPay(reg)} 
                      className="h-8 px-3 bg-[#1F6FA5] hover:bg-[#15537f]"
                    >
                      <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                      收费
                    </Button>
                  )}
                  
                  {/* 退号 */}
                  {reg.status === 0 && (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => onCancel(reg)} 
                      className="h-8 px-3 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      <Ban className="mr-1.5 h-3.5 w-3.5" />
                      退号
                    </Button>
                  )}
                  
                  {/* 退费 */}
                  {onRefund && reg.status === 2 && (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => onRefund(reg)} 
                      className="h-8 px-3 text-orange-600 border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    >
                      <Receipt className="mr-1.5 h-3.5 w-3.5" />
                      退费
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
