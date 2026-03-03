'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Ban, Loader2, AlertTriangle } from 'lucide-react';

interface CancelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => Promise<void>;
  isLoading: boolean;
}

const commonReasons = [
  '患者临时有事',
  '挂错科室',
  '患者已好转',
  '重复挂号',
  '其他原因',
];

export function CancelDialog({ open, onOpenChange, onConfirm, isLoading }: CancelDialogProps) {
  const [reason, setReason] = useState('');

  const handleConfirm = async () => {
    await onConfirm(reason);
    setReason('');
    onOpenChange(false);
  };

  const handleClose = () => {
    setReason('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-red-100">
              <Ban className="h-5 w-5 text-red-600" />
            </div>
            <DialogTitle className="text-xl">退号确认</DialogTitle>
          </div>
          <DialogDescription>
            请填写退号原因，退号后挂号费将原路退回
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 警告提示 */}
          <div className="flex gap-3 p-4 rounded-lg bg-red-50 border border-red-200">
            <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-700">
              <p className="font-medium">此操作不可撤销</p>
              <p className="mt-1">请确认患者信息无误后再进行退号操作</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason" className="text-slate-700 font-medium">
              退号原因 <span className="text-red-500">*</span>
            </Label>
            
            {/* 常用原因快捷选择 */}
            <div className="flex flex-wrap gap-2 mb-2">
              {commonReasons.map((r) => (
                <button
                  key={r}
                  onClick={() => setReason(r)}
                  className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                    reason === r 
                      ? 'bg-blue-100 border-blue-300 text-blue-700' 
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="请详细说明退号原因..."
              className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button 
            variant="outline" 
            onClick={handleClose} 
            disabled={isLoading}
            className="flex-1"
          >
            取消
          </Button>
          <Button 
            variant="destructive"
            onClick={handleConfirm} 
            disabled={isLoading || !reason.trim()}
            className="flex-1 h-11"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                处理中...
              </>
            ) : (
              <>
                <Ban className="mr-2 h-4 w-4" />
                确认退号
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
