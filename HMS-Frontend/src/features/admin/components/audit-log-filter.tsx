'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/shared/lib/utils';
import { AUDIT_MODULES, AUDIT_ACTION_TYPES, AuditActionType } from '../types';

const ALL_VALUE = '__ALL__';

export interface AuditLogFilterValues {
  module?: string;
  actionType?: AuditActionType;
  operatorId?: string;
  traceId?: string;
  startTime?: Date;
  endTime?: Date;
}

interface AuditLogFilterProps {
  onFilter: (values: AuditLogFilterValues) => void;
  onReset: () => void;
  className?: string;
}

export function AuditLogFilter({ onFilter, onReset, className }: AuditLogFilterProps) {
  const [values, setValues] = useState<AuditLogFilterValues>({});

  const handleFilter = () => {
    onFilter(values);
  };

  const handleReset = () => {
    setValues({});
    onReset();
  };

  const hasFilters = Object.values(values).some(v => v !== undefined && v !== '');

  return (
    <div className={cn('flex flex-wrap gap-3 items-end', className)}>
      {/* 模块选择 */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">模块</label>
        <Select
          value={values.module || ALL_VALUE}
          onValueChange={(v) => setValues((prev) => ({ ...prev, module: v === ALL_VALUE ? undefined : v }))}
        >
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue placeholder="全部模块" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>全部模块</SelectItem>
            {AUDIT_MODULES.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 操作类型 */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">操作类型</label>
        <Select
          value={values.actionType || ALL_VALUE}
          onValueChange={(v) => 
            setValues((prev) => ({ ...prev, actionType: v === ALL_VALUE ? undefined : (v as AuditActionType) }))
          }
        >
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue placeholder="全部类型" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>全部类型</SelectItem>
            {AUDIT_ACTION_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 操作人ID */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">操作人ID</label>
        <Input
          placeholder="输入用户ID"
          value={values.operatorId || ''}
          onChange={(e) => setValues((prev) => ({ ...prev, operatorId: e.target.value }))}
          className="w-[120px] h-9"
        />
      </div>

      {/* TraceId */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">Trace ID</label>
        <Input
          placeholder="输入Trace ID"
          value={values.traceId || ''}
          onChange={(e) => setValues((prev) => ({ ...prev, traceId: e.target.value }))}
          className="w-[180px] h-9"
        />
      </div>

      {/* 开始时间 */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">开始时间</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[150px] h-9 justify-start text-left font-normal',
                !values.startTime && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {values.startTime ? (
                format(values.startTime, 'yyyy-MM-dd')
              ) : (
                <span>选择日期</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={values.startTime}
              onSelect={(date) => setValues((prev) => ({ ...prev, startTime: date }))}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* 结束时间 */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">结束时间</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[150px] h-9 justify-start text-left font-normal',
                !values.endTime && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {values.endTime ? (
                format(values.endTime, 'yyyy-MM-dd')
              ) : (
                <span>选择日期</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={values.endTime}
              onSelect={(date) => setValues((prev) => ({ ...prev, endTime: date }))}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-2">
        <Button size="sm" onClick={handleFilter} className="h-9">
          <Search className="mr-1 h-4 w-4" />
          查询
        </Button>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={handleReset} className="h-9">
            <X className="mr-1 h-4 w-4" />
            重置
          </Button>
        )}
      </div>
    </div>
  );
}
