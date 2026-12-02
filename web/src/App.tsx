import { useState } from 'react';
import { AppSidebar, pageTitles, type Page } from '@/components/app-sidebar';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import NewBriefPage from '@/pages/NewBriefPage';
import ProjectsPage from '@/pages/ProjectsPage';
import InformationPage from '@/pages/InformationPage';
import type { NewBriefForm } from '@/schemas/new-brief';

export default function App() {
  const [activePage, setActivePage] = useState<Page>('brief');
  const [briefToResume, setBriefToResume] = useState<NewBriefForm | null>(null);
  const [resumedProjectName, setResumedProjectName] = useState<string | null>(
    null,
  );
  function navigate(page: Page) {
    if (page === 'brief') setResumedProjectName(null);
    if (page === 'brief') setBriefToResume(null);
    setActivePage(page);
  }
  function resumeBrief(form: NewBriefForm, projectName: string) {
    setResumedProjectName(projectName);
    setBriefToResume(form);
    setActivePage('brief');
  }

  return (
    <TooltipProvider>
      <Toaster richColors closeButton position="top-right" />
      <SidebarProvider defaultOpen={false}>
        <AppSidebar activePage={activePage} onNavigate={navigate} />
        <SidebarInset className="ambient-surface isolate">
          <div className="ambient-background" aria-hidden="true">
            <div className="ambient-halo ambient-halo-first" />
            <div className="ambient-halo ambient-halo-second" />
            <div className="ambient-halo ambient-halo-third" />
          </div>
          <header className="flex h-16 shrink-0 items-center gap-3 px-4 sticky top-0 z-10 bg-[#faf9f7]/90 backdrop-blur-md border-b border-b-[#e6e2dc]">
            <SidebarTrigger aria-label="Ouvrir ou fermer la navigation" />
            <span className="text-sm font-medium">
              {pageTitles[activePage]}
            </span>
          </header>
          <section className="p-6 md:p-8" aria-labelledby="page-title">
            {activePage === 'brief' && (
              <NewBriefPage
                initialBrief={briefToResume ?? undefined}
                resumedProjectName={resumedProjectName ?? undefined}
              />
            )}
            {activePage === 'projects' && (
              <ProjectsPage onResume={resumeBrief} />
            )}
            {activePage === 'information' && <InformationPage />}
          </section>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
