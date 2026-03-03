'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, UserPlus } from 'lucide-react';
import { useCreateRegistration, useDepartments, useDoctorsByDepartment, usePatientSearch } from '../hooks';
import type { RegistrationFormData } from '../types';

interface RegistrationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const initialFormData: RegistrationFormData = {
  isNewPatient: true,
  patientName: '',
  idCard: '',
  gender: 1,
  age: 30,
  phone: '',
  deptId: 0,
  doctorId: 0,
  regFee: 0,
  visitType: 1,
  paymentMethod: 1,
};

export function RegistrationFormDialog({ open, onOpenChange }: RegistrationFormDialogProps) {
  const [formData, setFormData] = useState<RegistrationFormData>(initialFormData);
  const [searchKeyword, setSearchKeyword] = useState('');
  
  const createRegistration = useCreateRegistration();
  const { data: departments = [] } = useDepartments();
  const { data: doctors = [] } = useDoctorsByDepartment(formData.deptId);
  const { data: searchResults = [] } = usePatientSearch(searchKeyword);

  const handleSubmit = async () => {
    const dto = formData.isNewPatient
      ? {
          patientName: formData.patientName,
          idCard: formData.idCard,
          gender: formData.gender,
          age: formData.age,
          phone: formData.phone,
          deptId: formData.deptId,
          doctorId: formData.doctorId,
          regFee: formData.regFee,
          visitType: formData.visitType,
          paymentMethod: formData.paymentMethod,
        }
      : {
          patientId: formData.patientId,
          deptId: formData.deptId,
          doctorId: formData.doctorId,
          regFee: formData.regFee,
          visitType: formData.visitType,
          paymentMethod: formData.paymentMethod,
        };

    await createRegistration.mutateAsync(dto as Parameters<typeof createRegistration.mutate>[0]);
    setFormData(initialFormData);
    onOpenChange(false);
  };

  const handleSelectPatient = (patient: {
    patientId: number;
    name: string;
    gender: number;
    age: number;
    phone: string;
    idCard: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      isNewPatient: false,
      patientId: patient.patientId,
      patientName: patient.name,
      gender: patient.gender,
      age: patient.age,
      phone: patient.phone,
      idCard: patient.idCard,
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            患者挂号
          </DialogTitle>
          <DialogDescription>
            为新患者或老患者创建挂号记录
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="new" className="mt-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger 
              value="new"
              onClick={() => setFormData((prev) => ({ ...prev, isNewPatient: true }))}
            >
              新患者
            </TabsTrigger>
            <TabsTrigger 
              value="existing"
              onClick={() => setFormData((prev) => ({ ...prev, isNewPatient: false }))}
            >
              老患者
            </TabsTrigger>
          </TabsList>

          <TabsContent value="new" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="patientName">患者姓名 *</Label>
                <Input
                  id="patientName"
                  value={formData.patientName}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, patientName: e.target.value }))
                  }
                  placeholder="请输入姓名"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">手机号 *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="请输入手机号"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="idCard">身份证号</Label>
                <Input
                  id="idCard"
                  value={formData.idCard}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, idCard: e.target.value }))
                  }
                  placeholder="请输入身份证号"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">年龄</Label>
                <Input
                  id="age"
                  type="number"
                  value={formData.age}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, age: parseInt(e.target.value) || 0 }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>性别</Label>
              <Select
                value={String(formData.gender)}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, gender: parseInt(value) }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择性别" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">男</SelectItem>
                  <SelectItem value="0">女</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </TabsContent>

          <TabsContent value="existing" className="space-y-4">
            <div className="space-y-2">
              <Label>搜索患者</Label>
              <div className="flex gap-2">
                <Input
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="输入姓名、手机号或身份证号搜索"
                />
                <Button variant="outline" size="icon">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {searchResults.length > 0 && (
              <div className="border rounded-md p-2 space-y-2 max-h-40 overflow-y-auto">
                {searchResults.map((patient) => (
                  <div
                    key={patient.patientId}
                    className="flex items-center justify-between p-2 hover:bg-gray-100 rounded cursor-pointer"
                    onClick={() => handleSelectPatient(patient)}
                  >
                    <div>
                      <span className="font-medium">{patient.name}</span>
                      <span className="text-sm text-gray-500 ml-2">
                        {patient.gender === 1 ? '男' : '女'} · {patient.age}岁
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">{patient.phone}</span>
                  </div>
                ))}
              </div>
            )}

            {formData.patientId && (
              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-sm text-blue-800">
                  已选择患者: <strong>{formData.patientName}</strong>
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="border-t pt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>科室 *</Label>
              <Select
                value={formData.deptId ? String(formData.deptId) : ''}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    deptId: parseInt(value),
                    doctorId: 0, // 重置医生选择
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择科室" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.deptId} value={String(dept.deptId)}>
                      {dept.deptName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>医生 *</Label>
              <Select
                value={formData.doctorId ? String(formData.doctorId) : ''}
                onValueChange={(value) => {
                  const doctor = doctors.find((d) => d.doctorId === parseInt(value));
                  setFormData((prev) => ({
                    ...prev,
                    doctorId: parseInt(value),
                    regFee: doctor?.regFee || 0,
                  }));
                }}
                disabled={!formData.deptId}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formData.deptId ? '选择医生' : '请先选择科室'} />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((doctor) => (
                    <SelectItem key={doctor.doctorId} value={String(doctor.doctorId)}>
                      {doctor.doctorName} ({doctor.title}) - ¥{doctor.regFee}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>就诊类型</Label>
              <Select
                value={String(formData.visitType)}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, visitType: parseInt(value) }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择就诊类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">初诊</SelectItem>
                  <SelectItem value="2">复诊</SelectItem>
                  <SelectItem value="3">急诊</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>支付方式</Label>
              <Select
                value={String(formData.paymentMethod)}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, paymentMethod: parseInt(value) }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择支付方式" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">现金</SelectItem>
                  <SelectItem value="2">银行卡</SelectItem>
                  <SelectItem value="3">微信</SelectItem>
                  <SelectItem value="4">支付宝</SelectItem>
                  <SelectItem value="5">医保</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="bg-gray-50 p-3 rounded-md">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">挂号费:</span>
              <span className="text-xl font-bold text-orange-600">¥{formData.regFee}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              createRegistration.isPending ||
              !formData.patientName ||
              !formData.deptId ||
              !formData.doctorId
            }
          >
            {createRegistration.isPending ? '提交中...' : '确认挂号'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
