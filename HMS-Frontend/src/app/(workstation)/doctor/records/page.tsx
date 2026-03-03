'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  ClipboardList,
  Search,
  Calendar,
  User,
  FileText,
  ChevronLeft,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';

// 模拟病历数据
const MOCK_RECORDS = [
  {
    recordId: 1,
    patientName: '张三',
    patientId: 1,
    gender: '男',
    age: 35,
    diagnosis: '上呼吸道感染',
    chiefComplaint: '头痛、发热3天',
    visitDate: '2024-01-15',
    doctorName: '王医生',
  },
  {
    recordId: 2,
    patientName: '李四',
    patientId: 2,
    gender: '女',
    age: 28,
    diagnosis: '急性胃肠炎',
    chiefComplaint: '腹痛、腹泻2天',
    visitDate: '2024-01-14',
    doctorName: '王医生',
  },
  {
    recordId: 3,
    patientName: '王五',
    patientId: 3,
    gender: '男',
    age: 42,
    diagnosis: '高血压',
    chiefComplaint: '头晕、心悸1周',
    visitDate: '2024-01-13',
    doctorName: '李医生',
  },
];

interface MedicalRecordItemProps {
  record: typeof MOCK_RECORDS[0];
}

// 病历记录项组件 - 提取到外部避免重复创建
function MedicalRecordItem({ record }: MedicalRecordItemProps) {
  return (
    <div className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <User className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">
                {record.patientName}
                <span className="text-sm font-normal text-slate-500 ml-2">
                  {record.gender} · {record.age}岁
                </span>
              </p>
              <p className="text-xs text-slate-500">
                ID: {record.patientId}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1 text-slate-600">
              <Calendar className="h-4 w-4" />
              {record.visitDate}
            </span>
            <span className="flex items-center gap-1 text-slate-600">
              <Stethoscope className="h-4 w-4" />
              {record.doctorName}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            {record.diagnosis}
          </Badge>
          <p className="text-sm text-slate-500">
            {record.chiefComplaint}
          </p>
        </div>
      </div>
    </div>
  );
}

// 空状态组件
function EmptyRecordsState({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center rounded-lg border border-dashed">
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
        <FileText className="h-6 w-6 text-slate-400" />
      </div>
      <h3 className="text-base font-medium text-slate-900">暂无病历记录</h3>
      <p className="text-sm text-slate-500 mt-1">
        {hasSearch ? '没有找到匹配的病历' : '暂无患者病历记录'}
      </p>
    </div>
  );
}

// 搜索栏组件
interface SearchBarProps {
  keyword: string;
  onKeywordChange: (value: string) => void;
  onSearch: () => void;
}

function SearchBar({ keyword, onKeywordChange, onSearch }: SearchBarProps) {
  const hasKeyword = keyword.length > 0;

  return (
    <Card className="shadow-sm">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="搜索患者姓名、诊断..."
              className="pl-10 h-10"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
            />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onSearch} className="h-10">
              <Search className="mr-2 h-4 w-4" />
              搜索
            </Button>
            {hasKeyword ? (
              <Button
                variant="ghost"
                onClick={() => onKeywordChange('')}
                className="h-10"
              >
                清除
              </Button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function MedicalRecordsPage() {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isLoading] = useState(false);

  // 过滤病历 - 使用 useMemo 避免每次渲染重新计算
  const filteredRecords = useMemo(() => {
    if (!searchKeyword) return MOCK_RECORDS;
    
    const keyword = searchKeyword.toLowerCase();
    return MOCK_RECORDS.filter(
      (record) =>
        record.patientName.toLowerCase().includes(keyword) ||
        record.diagnosis.toLowerCase().includes(keyword)
    );
  }, [searchKeyword]);

  const handleSearch = useCallback(() => {
    toast.info('搜索功能', {
      description: `搜索关键词: ${searchKeyword || '无'}`,
    });
  }, [searchKeyword]);

  const recordCount = filteredRecords.length;
  const hasRecords = recordCount > 0;
  const hasSearch = searchKeyword.length > 0;

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild className="rounded-full">
            <Link href="/doctor">
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-800">
              病历管理
            </h2>
            <p className="text-slate-500 mt-1">查看和管理患者病历记录</p>
          </div>
        </div>
      </div>

      {/* 搜索栏 */}
      <SearchBar
        keyword={searchKeyword}
        onKeywordChange={setSearchKeyword}
        onSearch={handleSearch}
      />

      {/* 病历列表 */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#2E86C1]" />
            病历记录列表
            <Badge variant="secondary">{recordCount} 条</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : hasRecords ? (
            <div className="space-y-3">
              {filteredRecords.map((record) => (
                <MedicalRecordItem key={record.recordId} record={record} />
              ))}
            </div>
          ) : (
            <EmptyRecordsState hasSearch={hasSearch} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
