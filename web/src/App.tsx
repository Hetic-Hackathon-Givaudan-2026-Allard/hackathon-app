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
  function navigate(page: Page) {
    if (page === 'brief') setBriefToResume(null);
    setActivePage(page);
  }
  function resumeBrief(form: NewBriefForm) {
    setBriefToResume(form);
    setActivePage('brief');
  }

  return (
    <TooltipProvider>
      <Toaster richColors closeButton position="top-right" />
      <SidebarProvider>
        <AppSidebar activePage={activePage} onNavigate={navigate} />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-3 border-b px-4">
            <SidebarTrigger aria-label="Ouvrir ou fermer la navigation" />
            <span className="text-sm font-medium">
              {pageTitles[activePage]}
            </span>
          </header>
          <section className="p-6 md:p-8" aria-labelledby="page-title">
            {activePage === 'brief' && (
              <NewBriefPage initialBrief={briefToResume ?? undefined} />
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
