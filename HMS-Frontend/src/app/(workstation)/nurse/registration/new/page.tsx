'use client';

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import NewRegistrationForm from './form';

export default function NewRegistrationPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-[#2E86C1]" />
      </div>
    }>
      <NewRegistrationForm />
    </Suspense>
  );
}
