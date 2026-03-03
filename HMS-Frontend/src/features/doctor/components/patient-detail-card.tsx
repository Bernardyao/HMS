'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Phone, CreditCard, AlertCircle, FileText } from 'lucide-react';
import type { PatientDetailVO } from '../api/schemas';

interface PatientDetailCardProps {
  patient: PatientDetailVO | null | undefined;
  loading?: boolean;
}

export function PatientDetailCard({ patient, loading }: PatientDetailCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    );
  }

  if (!patient) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
            <User className="h-6 w-6 text-slate-400" />
          </div>
          <p className="text-slate-500">选择患者查看详细信息</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5 text-[#2E86C1]" />
            患者信息
          </CardTitle>
          <Badge variant="outline">
            {patient.genderDesc} · {patient.age}岁
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 基本信息 */}
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <span className="text-lg font-bold text-blue-700">
              {patient.name.charAt(0)}
            </span>
          </div>
          <div>
            <p className="font-semibold text-slate-900">{patient.name}</p>
            <p className="text-xs text-slate-500">ID: {patient.patientId}</p>
          </div>
        </div>

        {/* 联系方式 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Phone className="h-4 w-4 text-slate-400" />
            <span className="text-slate-600">{patient.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <CreditCard className="h-4 w-4 text-slate-400" />
            <span className="text-slate-600">{patient.idCard}</span>
          </div>
        </div>

        {/* 病史信息 */}
        {(patient.allergyHistory || patient.medicalHistory) && (
          <div className="space-y-2 pt-2 border-t">
            {patient.allergyHistory && (
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-amber-700">过敏史</p>
                  <p className="text-sm text-slate-700">{patient.allergyHistory}</p>
                </div>
              </div>
            )}
            {patient.medicalHistory && (
              <div className="flex items-start gap-2">
                <FileText className="h-4 w-4 text-blue-500 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-blue-700">既往病史</p>
                  <p className="text-sm text-slate-700">{patient.medicalHistory}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
