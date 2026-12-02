import { FolderOpen, Info, SquarePen } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

const pages = [
  { id: 'brief', label: 'Nouveau Brief', icon: SquarePen },
  { id: 'projects', label: 'Projets', icon: FolderOpen },
  { id: 'information', label: 'Informations', icon: Info },
] as const;

export type Page = (typeof pages)[number]['id'];
export const pageTitles: Record<Page, string> = {
  brief: 'Nouveau Brief',
  projects: 'Projets',
  information: 'Informations',
};

export function AppSidebar({
  activePage,
  onNavigate,
}: {
  activePage: Page;
  onNavigate: (page: Page) => void;
}) {
  const { isMobile, setOpenMobile } = useSidebar();

  function item(page: (typeof pages)[number]) {
    return (
      <SidebarMenuItem key={page.id}>
        <SidebarMenuButton
          isActive={activePage === page.id}
          aria-current={activePage === page.id ? 'page' : undefined}
          tooltip={page.label}
          onClick={() => {
            onNavigate(page.id);
            if (isMobile) setOpenMobile(false);
          }}
        >
          <page.icon aria-hidden="true" />
          <span>{page.label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 shrink-0 flex-row items-center border-b px-4 py-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:sr-only">
          Hackathon Givaudan
        </span>
        <SquarePen
          className="hidden size-4 group-data-[collapsible=icon]:block"
          aria-hidden="true"
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Navigation principale">
              <SidebarMenu>{pages.slice(0, 2).map(item)}</SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <nav aria-label="Informations sur l’application">
          <SidebarMenu>{item(pages[2])}</SidebarMenu>
        </nav>
        <div
          className="flex items-center gap-3 rounded-xl p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
          title="John Doe · john.doe@example.com · Profil de démonstration"
        >
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-800"
            aria-hidden="true"
          >
            JD
          </span>
          <div className="min-w-0 group-data-[collapsible=icon]:sr-only">
            <p className="truncate text-sm font-medium">John Doe</p>
            <p className="truncate text-xs text-muted-foreground">
              john.doe@example.com
            </p>
            <p className="mt-1 text-[10px] text-violet-700">
              Profil de démonstration
            </p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
