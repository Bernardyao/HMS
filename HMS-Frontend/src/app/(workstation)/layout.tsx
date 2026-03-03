import { WorkstationSidebar } from '@/widgets/layout/workstation-sidebar';
import { WorkstationHeader } from '@/widgets/layout/workstation-header';

export default function WorkstationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <WorkstationSidebar className="hidden md:block" />
      <div className="flex-1 flex flex-col">
        <WorkstationHeader />
        <main className="flex-1 bg-slate-50/30 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
