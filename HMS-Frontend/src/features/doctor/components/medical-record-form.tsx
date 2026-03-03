'use client';

import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { FileText, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface MedicalRecordFormProps {
  patientName: string;
  patientId: number;
  registrationId: number;
  onSubmit: (data: {
    chiefComplaint: string;
    presentIllness: string;
    pastHistory: string;
    physicalExam: string;
    diagnosis: string;
    treatment: string;
  }) => void;
  loading?: boolean;
  readOnly?: boolean;
}

export function MedicalRecordForm({
  patientName,
  onSubmit,
  loading,
  readOnly = false,
}: MedicalRecordFormProps) {
  const [formData, setFormData] = useState({
    chiefComplaint: '',
    presentIllness: '',
    pastHistory: '',
    physicalExam: '',
    diagnosis: '',
    treatment: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.chiefComplaint.trim()) {
      newErrors.chiefComplaint = '请填写主诉';
    }
    if (!formData.diagnosis.trim()) {
      newErrors.diagnosis = '请填写诊断';
    }
    if (!formData.treatment.trim()) {
      newErrors.treatment = '请填写治疗方案';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleSubmit = () => {
    if (!validateForm()) {
      toast.error('请填写必填项', {
        description: '主诉、诊断和治疗方案为必填项',
      });
      return;
    }

    onSubmit(formData);
  };

  const handleChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // 清除对应字段的错误
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const isValid =
    formData.chiefComplaint.trim() &&
    formData.diagnosis.trim() &&
    formData.treatment.trim();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <FileText className="h-5 w-5 text-[#2E86C1]" />
          病历记录 - {patientName}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 主诉 */}
        <div className="space-y-2">
          <Label htmlFor="chiefComplaint">
            主诉 <span className="text-red-500">*</span>
          </Label>
          <Textarea
            id="chiefComplaint"
            placeholder="患者主要症状及持续时间，如：头痛、发热3天"
            value={formData.chiefComplaint}
            onChange={(e) => handleChange('chiefComplaint', e.target.value)}
            rows={2}
            disabled={readOnly || loading}
            className={errors.chiefComplaint ? 'border-red-500' : ''}
          />
          {errors.chiefComplaint && (
            <p className="text-xs text-red-500">{errors.chiefComplaint}</p>
          )}
        </div>

        {/* 现病史 */}
        <div className="space-y-2">
          <Label htmlFor="presentIllness">现病史</Label>
          <Textarea
            id="presentIllness"
            placeholder="详细描述疾病发生、发展过程"
            value={formData.presentIllness}
            onChange={(e) => handleChange('presentIllness', e.target.value)}
            rows={3}
            disabled={readOnly || loading}
          />
        </div>

        {/* 既往史 */}
        <div className="space-y-2">
          <Label htmlFor="pastHistory">既往史</Label>
          <Textarea
            id="pastHistory"
            placeholder="过往疾病、手术、外伤史"
            value={formData.pastHistory}
            onChange={(e) => handleChange('pastHistory', e.target.value)}
            rows={2}
            disabled={readOnly || loading}
          />
        </div>

        {/* 体格检查 */}
        <div className="space-y-2">
          <Label htmlFor="physicalExam">体格检查</Label>
          <Textarea
            id="physicalExam"
            placeholder="体温、血压、心肺听诊等检查结果"
            value={formData.physicalExam}
            onChange={(e) => handleChange('physicalExam', e.target.value)}
            rows={3}
            disabled={readOnly || loading}
          />
        </div>

        {/* 诊断 */}
        <div className="space-y-2">
          <Label htmlFor="diagnosis">
            诊断 <span className="text-red-500">*</span>
          </Label>
          <Textarea
            id="diagnosis"
            placeholder="初步诊断或确诊疾病名称"
            value={formData.diagnosis}
            onChange={(e) => handleChange('diagnosis', e.target.value)}
            rows={2}
            disabled={readOnly || loading}
            className={errors.diagnosis ? 'border-red-500' : ''}
          />
          {errors.diagnosis && (
            <p className="text-xs text-red-500">{errors.diagnosis}</p>
          )}
        </div>

        {/* 治疗方案 */}
        <div className="space-y-2">
          <Label htmlFor="treatment">
            治疗方案 <span className="text-red-500">*</span>
          </Label>
          <Textarea
            id="treatment"
            placeholder="治疗建议、注意事项、复诊时间等"
            value={formData.treatment}
            onChange={(e) => handleChange('treatment', e.target.value)}
            rows={3}
            disabled={readOnly || loading}
            className={errors.treatment ? 'border-red-500' : ''}
          />
          {errors.treatment && (
            <p className="text-xs text-red-500">{errors.treatment}</p>
          )}
        </div>

        {/* 提交按钮 */}
        {!readOnly && (
          <div className="pt-4">
            <Button
              onClick={handleSubmit}
              disabled={!isValid || loading}
              className="w-full bg-[#2E86C1] hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  保存病历
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
