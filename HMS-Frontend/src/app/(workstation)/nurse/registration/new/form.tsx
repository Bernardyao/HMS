'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, UserPlus, Search, User, Stethoscope, CreditCard, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';

import { createRegistration } from '@/features/nurse/api/registration';
import { searchPatients } from '@/features/nurse/api/registrations';
import { getDepartments, getDoctorsByDepartment } from '@/shared/api/basic-data';
import { RegistrationDTO, PatientSearchVO } from '@/features/nurse/types';
import useDebounce from '@/shared/hooks/use-debounce';

const extractFromIdCard = (idCard: string) => {
  if (idCard.length !== 18) return null;
  
  const birthYear = parseInt(idCard.substring(6, 10));
  const genderCode = parseInt(idCard.substring(16, 17));
  const currentYear = new Date().getFullYear();
  
  return {
    age: currentYear - birthYear,
    gender: genderCode % 2 === 1 ? 1 : 0,
  };
};

// 步骤指示器组件
function StepIndicator({ currentStep }: { currentStep: number }) {
  const steps = [
    { num: 1, label: '患者信息', icon: User },
    { num: 2, label: '挂号信息', icon: Stethoscope },
    { num: 3, label: '支付确认', icon: CreditCard },
  ];

  return (
    <div className="flex items-center justify-center mb-8">
      <div className="flex items-center gap-2 sm:gap-4">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isActive = currentStep >= step.num;
          const isCurrent = currentStep === step.num;
          
          return (
            <div key={step.num} className="flex items-center">
              <div className={cn(
                "flex flex-col items-center gap-2 transition-all duration-300",
                isActive ? "opacity-100" : "opacity-50"
              )}>
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
                  isCurrent 
                    ? "bg-[#2E86C1] text-white shadow-lg shadow-blue-200" 
                    : isActive 
                      ? "bg-green-100 text-green-700" 
                      : "bg-slate-100 text-slate-400"
                )}>
                  {isActive && !isCurrent ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <span className={cn(
                  "text-xs font-medium hidden sm:block",
                  isCurrent ? "text-[#2E86C1]" : isActive ? "text-green-700" : "text-slate-400"
                )}>
                  {step.label}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className={cn(
                  "w-12 sm:w-20 h-0.5 mx-2 sm:mx-4 transition-all duration-300",
                  currentStep > step.num ? "bg-green-400" : "bg-slate-200"
                )} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { cn } from '@/shared/lib/utils';

export default function NewRegistrationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [formData, setFormData] = useState<RegistrationDTO>({
    patientName: '',
    idCard: '',
    gender: 1,
    age: 0,
    phone: '',
    deptId: 0,
    doctorId: 0,
    regFee: 0,
    paymentMethod: 3,
  });
  

  
  // 使用 URL 参数初始化表单
  useEffect(() => {
    const name = searchParams.get('name');
    const idCard = searchParams.get('idCard');
    const gender = searchParams.get('gender');
    const age = searchParams.get('age');
    const phone = searchParams.get('phone');
    
    if (name || idCard) {
      // 使用 requestAnimationFrame 延迟 setState 避免级联渲染
      requestAnimationFrame(() => {
        setFormData(prev => ({
          ...prev,
          patientName: name || prev.patientName,
          idCard: idCard || prev.idCard,
          gender: gender ? parseInt(gender) : prev.gender,
          age: age ? parseInt(age) : prev.age,
          phone: phone || prev.phone,
        }));
      });
    }
  }, [searchParams]);
  
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const debouncedSearch = useDebounce(searchKeyword, 300);
  
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: getDepartments,
    refetchOnMount: 'always',
    staleTime: 0,
  });
  
  const { data: doctors = [] } = useQuery({
    queryKey: ['doctors', formData.deptId],
    queryFn: () => getDoctorsByDepartment(formData.deptId),
    enabled: formData.deptId > 0,
    refetchOnMount: 'always',
    staleTime: 0,
  });
  

  
  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ['patient-search', debouncedSearch],
    queryFn: () => searchPatients(debouncedSearch),
    enabled: debouncedSearch.length >= 2,
  });
  
  const registerMutation = useMutation({
    mutationFn: createRegistration,
    onSuccess: (data) => {
      toast.success(`挂号成功！挂号单号：${data.regNo}`);
      router.push('/nurse');
    },
    onError: (err: unknown) => {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || '挂号失败');
    },
  });
  
  const handleSelectPatient = (patient: PatientSearchVO) => {
    setFormData(prev => ({
      ...prev,
      patientName: patient.name,
      gender: patient.gender,
      age: patient.age,
      phone: patient.phone,
      idCard: patient.idCard,
    }));
    setSearchKeyword('');
    setShowSearchResults(false);
    toast.success(`已选择患者：${patient.name}`);
  };
  
  const handleIdCardChange = (value: string) => {
    setFormData(prev => ({ ...prev, idCard: value }));
    
    if (value.length === 18) {
      const extracted = extractFromIdCard(value);
      if (extracted) {
        setFormData(prev => ({
          ...prev,
          idCard: value,
          age: extracted.age,
          gender: extracted.gender,
        }));
        toast.success('已从身份证提取年龄和性别');
      }
    }
  };
  
  const handleDeptChange = (deptId: string) => {
    setFormData(prev => ({
      ...prev,
      deptId: parseInt(deptId),
      doctorId: 0,
      regFee: 0,
    }));
  };
  
  const handleDoctorChange = (doctorId: string) => {
    const doctor = doctors.find(d => d.id === parseInt(doctorId));
    setFormData(prev => ({
      ...prev,
      doctorId: parseInt(doctorId),
      regFee: doctor?.registrationFee || 0,
    }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.patientName?.trim()) {
      toast.error('请输入患者姓名');
      return;
    }
    if (!formData.idCard || formData.idCard.length !== 18) {
      toast.error('请输入正确的18位身份证号');
      return;
    }
    if (!formData.phone || formData.phone.length !== 11) {
      toast.error('请输入正确的11位手机号码');
      return;
    }
    if (formData.deptId === 0) {
      toast.error('请选择科室');
      return;
    }
    if (formData.doctorId === 0) {
      toast.error('请选择医生');
      return;
    }
    
    await registerMutation.mutateAsync(formData);
  };

  // 计算当前步骤 - 使用 useMemo 避免级联渲染
  const currentStep = useMemo(() => {
    const { patientName, idCard, phone, deptId, doctorId } = formData;
    if (patientName && idCard && phone) {
      if (deptId && doctorId) {
        return 3;
      }
      return 2;
    }
    return 1;
  }, [formData]);
  
  return (
    <div className="max-w-4xl mx-auto">
      {/* 页面标题 */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="icon" asChild className="rounded-full">
          <Link href="/nurse">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">现场挂号</h2>
          <p className="text-slate-500 text-sm">为患者办理门诊挂号手续</p>
        </div>

      </div>
      
      {/* 步骤指示器 */}
      <StepIndicator currentStep={currentStep} />
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 患者搜索 */}
        <Card className="border-l-4 border-l-blue-500 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                <Search className="h-4 w-4 text-blue-600" />
              </div>
              <CardTitle className="text-lg">快速查找患者</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="输入患者姓名、身份证号或手机号搜索..."
                    className="pl-10"
                    value={searchKeyword}
                    onChange={(e) => {
                      setSearchKeyword(e.target.value);
                      setShowSearchResults(true);
                    }}
                    onFocus={() => setShowSearchResults(true)}
                  />
                </div>
              </div>
              
              {showSearchResults && searchResults.length > 0 && (
                <div className="absolute z-10 w-full mt-2 bg-white border rounded-lg shadow-lg max-h-60 overflow-auto">
                  {searchResults.map((patient) => (
                    <button
                      key={patient.patientId}
                      type="button"
                      className="w-full px-4 py-3 text-left hover:bg-slate-50 border-b last:border-b-0 flex items-center justify-between transition-colors"
                      onClick={() => handleSelectPatient(patient)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <User className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <span className="font-medium text-slate-900">{patient.name}</span>
                          <span className="text-sm text-slate-500 ml-2">
                            {patient.gender === 1 ? '男' : '女'} · {patient.age}岁
                          </span>
                        </div>
                      </div>
                      <div className="text-sm text-slate-500">
                        {patient.phone}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {showSearchResults && debouncedSearch.length >= 2 && searchResults.length === 0 && !isSearching && (
                <div className="absolute z-10 w-full mt-2 bg-white border rounded-lg shadow-lg p-4 text-center text-slate-500">
                  未找到匹配的患者，请填写下方信息建档
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* 患者信息 */}
        <Card className={cn(
          "border-l-4 shadow-sm transition-all duration-300",
          currentStep >= 1 ? "border-l-blue-500" : "border-l-slate-200"
        )}>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                currentStep >= 1 ? "bg-blue-100" : "bg-slate-100"
              )}>
                <UserPlus className={cn(
                  "h-4 w-4",
                  currentStep >= 1 ? "text-blue-600" : "text-slate-400"
                )} />
              </div>
              <CardTitle className="text-lg">患者信息</CardTitle>
              {currentStep > 1 && (
                <Badge variant="outline" className="ml-auto bg-green-50 text-green-700 border-green-200">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  已填写
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="patientName" className="text-slate-700">
                  患者姓名 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="patientName"
                  placeholder="请输入患者姓名"
                  value={formData.patientName}
                  onChange={(e) => setFormData(prev => ({ ...prev, patientName: e.target.value }))}
                  className="h-11"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="idCard" className="text-slate-700">
                  身份证号 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="idCard"
                  placeholder="请输入18位身份证号"
                  maxLength={18}
                  value={formData.idCard}
                  onChange={(e) => handleIdCardChange(e.target.value)}
                  className="h-11"
                />
                {formData.idCard?.length === 18 && (
                  <p className="text-xs text-green-600">✓ 已自动提取年龄和性别</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label className="text-slate-700">性别 <span className="text-red-500">*</span></Label>
                <RadioGroup
                  value={(formData.gender ?? 1).toString()}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, gender: parseInt(v) }))}
                  className="flex gap-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="1" id="male" />
                    <Label htmlFor="male" className="cursor-pointer">男</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="0" id="female" />
                    <Label htmlFor="female" className="cursor-pointer">女</Label>
                  </div>
                </RadioGroup>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="age" className="text-slate-700">
                  年龄 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="age"
                  type="number"
                  min={0}
                  max={150}
                  placeholder="请输入年龄"
                  value={formData.age || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, age: parseInt(e.target.value) || 0 }))}
                  className="h-11"
                />
              </div>
              
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="phone" className="text-slate-700">
                  联系电话 <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="phone"
                  placeholder="请输入11位手机号码"
                  maxLength={11}
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="h-11"
                />
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* 挂号信息 */}
        <Card className={cn(
          "border-l-4 shadow-sm transition-all duration-300",
          currentStep >= 2 ? "border-l-green-500" : "border-l-slate-200"
        )}>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                currentStep >= 2 ? "bg-green-100" : "bg-slate-100"
              )}>
                <Stethoscope className={cn(
                  "h-4 w-4",
                  currentStep >= 2 ? "text-green-600" : "text-slate-400"
                )} />
              </div>
              <CardTitle className="text-lg">挂号信息</CardTitle>
              {currentStep > 2 && (
                <Badge variant="outline" className="ml-auto bg-green-50 text-green-700 border-green-200">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  已选择
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 科室选择 */}
              <div className="space-y-3">
                <Label className="text-slate-700 text-sm font-medium">
                  选择科室 <span className="text-red-500">*</span>
                </Label>
                <Select value={formData.deptId.toString()} onValueChange={handleDeptChange}>
                  <SelectTrigger className="h-12 w-full border-slate-300 hover:border-[#2E86C1] transition-colors">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-4 w-4 text-slate-400" />
                      <SelectValue placeholder="请选择科室" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    <div className="px-2 py-1.5 text-xs font-medium text-slate-500">
                      共 {departments.length} 个科室
                    </div>
                    {departments.map((dept) => (
                      <SelectItem 
                        key={dept.id} 
                        value={dept.id.toString()}
                        className="cursor-pointer"
                      >
                        <div className="flex items-center gap-2 py-1">
                          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs font-medium text-blue-600">
                            {dept.name.charAt(0)}
                          </div>
                          <span className="font-medium">{dept.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {formData.deptId > 0 && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    已选择: {departments.find(d => d.id === formData.deptId)?.name}
                  </p>
                )}
              </div>
              
              {/* 医生选择 */}
              <div className="space-y-3">
                <Label className="text-slate-700 text-sm font-medium">
                  选择医生 <span className="text-red-500">*</span>
                </Label>
                <Select 
                  value={formData.doctorId.toString()} 
                  onValueChange={handleDoctorChange}
                  disabled={formData.deptId === 0}
                >
                  <SelectTrigger className={cn(
                    "h-12 w-full transition-colors",
                    formData.deptId === 0 
                      ? "bg-slate-50 border-slate-200" 
                      : "border-slate-300 hover:border-[#2E86C1]"
                  )}>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-slate-400" />
                      <SelectValue placeholder={formData.deptId === 0 ? '请先选择科室' : '请选择医生'} />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {formData.deptId === 0 ? (
                      <div className="px-2 py-4 text-center text-sm text-slate-500">
                        请先选择科室
                      </div>
                    ) : (
                      <>
                        <div className="px-2 py-1.5 text-xs font-medium text-slate-500">
                          共 {doctors.length} 位医生
                        </div>
                        {doctors.map((doctor) => (
                          <SelectItem 
                            key={doctor.id} 
                            value={doctor.id.toString()}
                            className="cursor-pointer"
                          >
                            <div className="flex items-center justify-between w-full py-1">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-sm font-medium text-green-600">
                                  {doctor.name.charAt(0)}
                                </div>
                                <div>
                                  <p className="font-medium">{doctor.name}</p>
                                  <p className="text-xs text-slate-500">{doctor.title}</p>
                                </div>
                              </div>
                              <Badge variant="secondary" className="ml-4">
                                ¥{doctor.registrationFee}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </>
                    )}
                  </SelectContent>
                </Select>
                {formData.doctorId > 0 && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    已选择: {doctors.find(d => d.id === formData.doctorId)?.name}
                  </p>
                )}
              </div>
            </div>
            
            {formData.regFee > 0 && (
              <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border border-orange-100">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-orange-500" />
                  <span className="text-slate-700 font-medium">挂号费</span>
                </div>
                <span className="text-2xl font-bold text-orange-600">¥{formData.regFee.toFixed(2)}</span>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* 支付方式 */}
        <Card className={cn(
          "border-l-4 shadow-sm transition-all duration-300",
          currentStep >= 3 ? "border-l-purple-500" : "border-l-slate-200"
        )}>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                currentStep >= 3 ? "bg-purple-100" : "bg-slate-100"
              )}>
                <CreditCard className={cn(
                  "h-4 w-4",
                  currentStep >= 3 ? "text-purple-600" : "text-slate-400"
                )} />
              </div>
              <CardTitle className="text-lg">支付方式</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={formData.paymentMethod?.toString()}
              onValueChange={(v) => setFormData(prev => ({ ...prev, paymentMethod: parseInt(v) }))}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4"
            >
              {[
                { value: '1', label: '现金', color: 'bg-green-50 border-green-200' },
                { value: '2', label: '银行卡', color: 'bg-blue-50 border-blue-200' },
                { value: '3', label: '微信支付', color: 'bg-emerald-50 border-emerald-200' },
                { value: '4', label: '支付宝', color: 'bg-sky-50 border-sky-200' },
                { value: '5', label: '医保卡', color: 'bg-orange-50 border-orange-200' },
              ].map((method) => (
                <div key={method.value}>
                  <RadioGroupItem 
                    value={method.value} 
                    id={method.value} 
                    className="peer sr-only"
                  />
                  <Label 
                    htmlFor={method.value} 
                    className={cn(
                      "flex flex-col items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-all h-full",
                      "hover:border-[#2E86C1] hover:bg-blue-50/50",
                      "peer-data-[state=checked]:border-[#2E86C1] peer-data-[state=checked]:bg-blue-50"
                    )}
                  >
                    <span className="font-medium text-slate-700">{method.label}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>
        
        {/* 提交按钮 */}
        <div className="flex justify-end gap-4 pt-4">
          <Button variant="outline" type="button" asChild className="h-11 px-6">
            <Link href="/nurse">取消</Link>
          </Button>
          <Button 
            type="submit" 
            disabled={registerMutation.isPending}
            className="h-11 px-8 bg-[#2E86C1] hover:bg-blue-700"
          >
            {registerMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                确认挂号
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
