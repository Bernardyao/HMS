'use client';

import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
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
import { AuditLog, AUDIT_MODULES, AUDIT_ACTION_TYPES } from '../types';
import { Eye, CheckCircle2, XCircle } from 'lucide-react';

interface AuditLogTableProps {
  logs: AuditLog[];
  isLoading?: boolean;
  onViewDetail?: (log: AuditLog) => void;
}

const getModuleLabel = (module: string) => {
  if (!module) return '-';
  return AUDIT_MODULES.find(m => m.value === module)?.label || module;
};

const getActionTypeBadge = (type: string) => {
  if (!type) return <Badge variant="outline">-</Badge>;
  const config = AUDIT_ACTION_TYPES.find(t => t.value === type);
  if (!config) return <Badge variant="outline">{type}</Badge>;
  
  const variantMap: Record<string, 'default' | 'destructive' | 'secondary' | 'outline'> = {
    'default': 'default',
    'destructive': 'destructive',
    'secondary': 'secondary',
    'outline': 'outline',
  };
  
  return (
    <Badge variant={variantMap[config.color] || 'default'}>
      {config.label}
    </Badge>
  );
};

export function AuditLogTable({ logs, isLoading, onViewDetail }: AuditLogTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-muted-foreground">
        暂无审计日志数据
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[180px]">时间</TableHead>
            <TableHead className="w-[100px]">模块</TableHead>
            <TableHead>操作</TableHead>
            <TableHead className="w-[120px]">操作人</TableHead>
            <TableHead className="w-[120px]">类型</TableHead>
            <TableHead className="w-[100px]">状态</TableHead>
            <TableHead className="w-[100px]">耗时</TableHead>
            <TableHead className="w-[100px]">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="font-mono text-xs">
                {format(new Date(log.createTime), 'MM-dd HH:mm:ss', { locale: zhCN })}
              </TableCell>
              <TableCell>
                <span className="text-sm font-medium">{getModuleLabel(log.module || '')}</span>
              </TableCell>
              <TableCell>
                <span className="text-sm" title={log.operation || ''}>
                  {log.operation && log.operation.length > 30 
                    ? `${log.operation.slice(0, 30)}...` 
                    : (log.operation || '-')}
                </span>
              </TableCell>
              <TableCell>
                <span className="text-sm">{log.operatorUsername || '-'}</span>
              </TableCell>
              <TableCell>
                {getActionTypeBadge(log.actionType || '')}
              </TableCell>
              <TableCell>
                {log.success ? (
                  <div className="flex items-center text-emerald-600">
                    <CheckCircle2 className="mr-1 h-4 w-4" />
                    <span className="text-sm">成功</span>
                  </div>
                ) : (
                  <div className="flex items-center text-red-600">
                    <XCircle className="mr-1 h-4 w-4" />
                    <span className="text-sm">失败</span>
                  </div>
                )}
              </TableCell>
              <TableCell>
                <span className="text-sm text-muted-foreground">
                  {log.executionTime}ms
                </span>
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onViewDetail?.(log)}
                >
                  <Eye className="mr-1 h-4 w-4" />
                  详情
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
