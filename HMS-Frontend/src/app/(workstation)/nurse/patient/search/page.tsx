'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, User, Phone, CreditCard, RefreshCw, Calendar, ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

import { searchPatients } from '@/features/nurse/api/registrations';
import useDebounce from '@/shared/hooks/use-debounce';
import Link from 'next/link';

export default function PatientSearchPage() {
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 300);
  
  const { data: patients = [], isLoading, refetch } = useQuery({
    queryKey: ['patient-search-page', debouncedKeyword],
    queryFn: () => searchPatients(debouncedKeyword),
    enabled: debouncedKeyword.length >= 2,
  });
  
  const handleSearch = () => {
    if (keyword.length < 2) {
      return;
    }
    refetch();
  };
  
  const getGenderBadge = (gender: number) => {
    return gender === 1 
      ? <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">男</Badge>
      : <Badge variant="outline" className="bg-pink-50 text-pink-700 border-pink-200">女</Badge>;
  };
  
  return (
    <div className="space-y-6">
      {/* 页面头部 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">患者查询</h2>
          <p className="text-slate-500 mt-1">搜索患者档案信息，支持姓名、身份证号、手机号</p>
        </div>
        <Button asChild variant="outline" className="self-start">
          <Link href="/nurse/registration/new">
            新建挂号
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
      
      {/* 搜索区域 */}
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="输入患者姓名、身份证号或手机号（至少2个字符）..."
                className="pl-10 h-11"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={handleSearch} 
                disabled={keyword.length < 2 || isLoading}
                className="h-11"
              >
                {isLoading ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                搜索
              </Button>
              {keyword && (
                <Button 
                  variant="ghost" 
                  onClick={() => setKeyword('')}
                  className="h-11"
                >
                  清除
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* 搜索结果 */}
      <div className="space-y-4">
        {/* 搜索提示 */}
        {!debouncedKeyword && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <User className="h-10 w-10 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">搜索患者档案</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm">
              请输入患者姓名、身份证号或手机号进行搜索，系统将自动匹配已有档案
            </p>
            <div className="flex items-center gap-2 mt-4 text-xs text-slate-400">
              <Search className="h-3 w-3" />
              <span>至少输入2个字符</span>
            </div>
          </div>
        )}
        
        {/* 加载状态 */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="shadow-sm">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        
        {/* 无结果 */}
        {debouncedKeyword.length >= 2 && !isLoading && patients.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <Search className="h-10 w-10 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900">未找到匹配的患者</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm">
              请尝试其他关键词或检查输入是否正确。如果是新患者，可以直接新建挂号。
            </p>
            <Button asChild className="mt-4 bg-[#2E86C1] hover:bg-blue-700">
              <Link href="/nurse/registration/new">
                新建患者挂号
              </Link>
            </Button>
          </div>
        )}
        
        {/* 患者卡片列表 */}
        {patients.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                共找到 <span className="font-bold text-slate-900 text-lg">{patients.length}</span> 位患者
              </p>
              <Badge variant="outline" className="text-slate-600">
                <Calendar className="h-3 w-3 mr-1" />
                今日
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {patients.map((patient) => (
                <Card key={patient.patientId} className="shadow-sm hover:shadow-md transition-all duration-200 group">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{patient.name}</CardTitle>
                          <p className="text-sm text-slate-500">{patient.age}岁 · 病历号: {patient.patientNo}</p>
                        </div>
                      </div>
                      {getGenderBadge(patient.gender)}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <CreditCard className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-600 font-mono">{patient.idCard}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-600">{patient.phone}</span>
                      </div>
                    </div>
                    <div className="pt-3">
                      <Button 
                        className="w-full bg-[#2E86C1] hover:bg-blue-700 group-hover:shadow-lg transition-all"
                        onClick={() => {
                          const params = new URLSearchParams({
                            name: patient.name,
                            idCard: patient.idCard,
                            gender: patient.gender.toString(),
                            age: patient.age.toString(),
                            phone: patient.phone,
                          });
                          window.location.href = `/nurse/registration/new?${params.toString()}`;
                        }}
                      >
                        立即挂号
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
