'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { AuditLogFilter, AuditLogFilterValues } from '@/features/admin/components/audit-log-filter';
import { AuditLogTable } from '@/features/admin/components/audit-log-table';
import { AuditLogDetailDialog } from '@/features/admin/components/audit-log-detail-dialog';
import { useAuditLogs, useAuditLogsByTraceId } from '@/features/admin/hooks';
import { AuditLog, AuditLogQueryParams } from '@/features/admin/types';
import { FileDown, RefreshCw, Shield } from 'lucide-react';

export default function AuditLogsPage() {
  const { 
    data: logsData, 
    isLoading, 
    params, 
    setPage, 
    setFilter, 
    resetFilters 
  } = useAuditLogs();
  
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [traceIdSearch, setTraceIdSearch] = useState<string | null>(null);

  // 获取TraceId查询结果
  const { data: traceLogs } = useAuditLogsByTraceId(traceIdSearch);

  // 处理筛选
  const handleFilter = (values: AuditLogFilterValues) => {
    const queryParams: AuditLogQueryParams = {
      page: 0,
      size: params.size,
    };

    if (values.module) queryParams.module = values.module;
    if (values.actionType) queryParams.actionType = values.actionType;
    if (values.operatorId) queryParams.operatorId = parseInt(values.operatorId);
    if (values.traceId) queryParams.traceId = values.traceId;
    if (values.startTime) queryParams.startTime = format(values.startTime, 'yyyy-MM-dd HH:mm:ss');
    if (values.endTime) queryParams.endTime = format(values.endTime, 'yyyy-MM-dd HH:mm:ss');

    setFilter(queryParams);
  };

  // 处理重置
  const handleReset = () => {
    resetFilters();
    setTraceIdSearch(null);
  };

  // 查看详情
  const handleViewDetail = (log: AuditLog) => {
    setSelectedLog(log);
    setDetailOpen(true);
  };

  // 显示的数据
  const displayLogs = traceIdSearch ? (traceLogs || []) : (logsData?.content || []);
  const totalElements = logsData?.totalElements || 0;
  const totalPages = logsData?.totalPages || 0;

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            审计日志
          </h1>
          <p className="text-muted-foreground mt-1">
            查看系统操作审计记录，追踪用户行为和系统变更
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <FileDown className="mr-2 h-4 w-4" />
            导出
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            刷新
          </Button>
        </div>
      </div>

      {/* 筛选区域 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">查询条件</CardTitle>
        </CardHeader>
        <CardContent>
          <AuditLogFilter onFilter={handleFilter} onReset={handleReset} />
        </CardContent>
      </Card>

      {/* 数据表格 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            操作记录 
            <span className="ml-2 text-sm text-muted-foreground">
              (共 {totalElements} 条)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AuditLogTable 
            logs={displayLogs} 
            isLoading={isLoading}
            onViewDetail={handleViewDetail}
          />

          {/* 分页 */}
          {!traceIdSearch && totalPages > 1 && (
            <div className="mt-4 flex justify-center">
              <Pagination
                currentPage={(params.page || 0) + 1}
                totalPages={totalPages}
                onPageChange={(page) => setPage(page - 1)}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 详情对话框 */}
      <AuditLogDetailDialog
        log={selectedLog}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </div>
  );
}
