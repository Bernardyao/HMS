'use client';

import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Copy, CheckCircle2, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { AuditLog, AUDIT_MODULES, AUDIT_ACTION_TYPES } from '../types';

interface AuditLogDetailDialogProps {
  log: AuditLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const getModuleLabel = (module: string) => {
  return AUDIT_MODULES.find(m => m.value === module)?.label || module;
};

const getActionTypeLabel = (type: string) => {
  return AUDIT_ACTION_TYPES.find(t => t.value === type)?.label || type;
};

export function AuditLogDetailDialog({
  log,
  open,
  onOpenChange,
}: AuditLogDetailDialogProps) {
  if (!log) return null;

  const handleCopyTraceId = () => {
    navigator.clipboard.writeText(log.traceId);
    toast.success('Trace ID 已复制');
  };

  const formatJson = (data?: string) => {
    if (!data) return '无数据';
    try {
      return JSON.stringify(JSON.parse(data), null, 2);
    } catch {
      return data;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            审计日志详情
            {log.success ? (
              <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                成功
              </Badge>
            ) : (
              <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50">
                <XCircle className="mr-1 h-3 w-3" />
                失败
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-6 py-4">
            {/* 基本信息 */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground">基本信息</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">日志ID:</span>
                  <span className="ml-2 font-mono">{log.id}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">操作时间:</span>
                  <span className="ml-2">
                    {format(new Date(log.createTime), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">模块:</span>
                  <span className="ml-2">{getModuleLabel(log.module)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">操作类型:</span>
                  <span className="ml-2">{getActionTypeLabel(log.actionType)}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground">操作描述:</span>
                  <span className="ml-2">{log.operation}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* 操作人信息 */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground">操作人信息</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">用户ID:</span>
                  <span className="ml-2 font-mono">{log.operatorId}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">用户名:</span>
                  <span className="ml-2">{log.operatorUsername}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">IP地址:</span>
                  <span className="ml-2 font-mono">{log.ipAddress}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">执行耗时:</span>
                  <span className="ml-2">{log.executionTime}ms</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Trace ID */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground">链路追踪</h4>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-muted px-2 py-1 text-xs font-mono">
                  {log.traceId}
                </code>
                <Button variant="ghost" size="sm" onClick={handleCopyTraceId}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* 请求数据 */}
            {log.requestData && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-muted-foreground">请求数据</h4>
                  <pre className="rounded-md bg-muted p-3 text-xs overflow-x-auto">
                    {formatJson(log.requestData)}
                  </pre>
                </div>
              </>
            )}

            {/* 响应数据 */}
            {log.responseData && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-muted-foreground">响应数据</h4>
                  <pre className="rounded-md bg-muted p-3 text-xs overflow-x-auto">
                    {formatJson(log.responseData)}
                  </pre>
                </div>
              </>
            )}

            {/* 错误信息 */}
            {!log.success && log.errorMessage && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-destructive">错误信息</h4>
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {log.errorMessage}
                  </div>
                </div>
              </>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
