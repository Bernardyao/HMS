'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { ArrowLeft, ClipboardList, RefreshCw } from 'lucide-react';

import { PatientDetailCard } from './patient-detail-card';
import { MedicalRecordForm } from './medical-record-form';
import { PrescriptionForm } from './prescription-form';
import {
  usePatientDetail,
  useMedicines,
  useCreatePrescription,
  useCreateMedicalRecord,
  useMedicalRecordByRegistration,
  useSubmitMedicalRecord,
} from '../hooks/use-doctor-queries';
import type { WaitingRegistrationVO } from '../api/schemas';

interface DiagnosisWorkbenchProps {
  selectedReg: WaitingRegistrationVO;
  onBack: () => void;
  onComplete: () => void;
}

export function DiagnosisWorkbench({
  selectedReg,
  onBack,
  onComplete,
}: DiagnosisWorkbenchProps) {
  const [medicineKeyword, setMedicineKeyword] = useState('');

  // 数据获取
  const { data: patientDetail, isLoading: isLoadingPatient } = usePatientDetail(
    selectedReg.patientId
  );
  const { data: medicines = [] } = useMedicines(medicineKeyword);
  const { data: medicalRecord } = useMedicalRecordByRegistration(
    selectedReg.id
  );

  // Mutations
  const createPrescriptionMutation = useCreatePrescription();
  const createMedicalRecordMutation = useCreateMedicalRecord();
  const submitMedicalRecordMutation = useSubmitMedicalRecord();

  // 处理保存病历
  const handleSaveMedicalRecord = useCallback((data: {
    chiefComplaint: string;
    presentIllness: string;
    pastHistory: string;
    physicalExam: string;
    diagnosis: string;
    treatment: string;
  }) => {
    createMedicalRecordMutation.mutate({
      registrationId: selectedReg.id,
      patientId: selectedReg.patientId,
      ...data,
    });
  }, [selectedReg, createMedicalRecordMutation]);

  // 处理提交病历
  const handleSubmitMedicalRecord = useCallback(() => {
    if (medicalRecord?.recordId) {
      submitMedicalRecordMutation.mutate(medicalRecord.recordId);
    }
  }, [medicalRecord, submitMedicalRecordMutation]);

  // 处理开具处方
  const handleCreatePrescription = useCallback((data: {
    diagnosis: string;
    items: Array<{ medicineId: number; quantity: number; dosage?: string }>;
  }) => {
    createPrescriptionMutation.mutate({
      registrationId: selectedReg.id,
      ...data,
    });
  }, [selectedReg, createPrescriptionMutation]);

  const isSubmitting = submitMedicalRecordMutation.isPending;
  const isCompleting = createPrescriptionMutation.isPending;

  return (
    <>
      {/* 返回按钮 */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          className="h-9"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回候诊列表
        </Button>
        <div>
          <h3 className="font-semibold text-slate-800">
            当前患者: {selectedReg.patientName}
          </h3>
          <p className="text-sm text-slate-500">
            挂号单: {selectedReg.regNo} | 排队号: {selectedReg.queueNo}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 左侧：患者信息 + 病历 */}
        <div className="space-y-4">
          <PatientDetailCard
            patient={patientDetail}
            loading={isLoadingPatient}
          />
          <MedicalRecordForm
            patientName={selectedReg.patientName}
            patientId={selectedReg.patientId}
            registrationId={selectedReg.id}
            onSubmit={handleSaveMedicalRecord}
            loading={createMedicalRecordMutation.isPending}
          />
          {/* 如果有已保存的病历，显示提交按钮 */}
          {medicalRecord?.recordId ? (
            <Card className="border-blue-200 bg-blue-50/30">
              <CardContent className="p-4">
                <Button
                  onClick={handleSubmitMedicalRecord}
                  disabled={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      提交中...
                    </>
                  ) : (
                    <>
                      <ClipboardList className="mr-2 h-4 w-4" />
                      提交病历
                    </>
                  )}
                </Button>
                <p className="text-xs text-slate-500 text-center mt-2">
                  病历已保存为草稿，提交后不可修改
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* 右侧：处方开具 + 完成就诊 */}
        <div className="space-y-4">
          <PrescriptionForm
            medicines={medicines}
            onSearchMedicines={setMedicineKeyword}
            onSubmit={handleCreatePrescription}
            loading={createPrescriptionMutation.isPending}
          />
          
          {/* 完成就诊按钮 */}
          <Card className="border-green-200 bg-green-50/30">
            <CardContent className="p-4">
              <Button
                onClick={onComplete}
                disabled={isCompleting}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {isCompleting ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    处理中...
                  </>
                ) : (
                  <>
                    <ClipboardList className="mr-2 h-4 w-4" />
                    完成就诊
                  </>
                )}
              </Button>
              <p className="text-xs text-slate-500 text-center mt-2">
                确认病历和处方已保存后，点击完成就诊
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
