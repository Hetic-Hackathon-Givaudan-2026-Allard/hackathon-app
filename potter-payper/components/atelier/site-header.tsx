'use client';

import {
  Moon02Icon,
  Sun03Icon,
  TestTube01Icon,
} from '@hugeicons/core-free-icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Icon } from './icon';

export function SiteHeader() {
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const links = [
    { href: '/', label: 'Recherche' },
    { href: '/tableau', label: 'Tableau de bord' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Icon icon={TestTube01Icon} />
          </span>
          <span className="hidden font-heading text-lg font-semibold tracking-tight sm:inline">
            Potter Payper
          </span>
        </Link>

        <nav
          aria-label="Navigation principale"
          className="ml-2 flex items-center gap-1"
        >
          {links.map((l) => {
            const active =
              l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
                  active
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
                  }
                  aria-label="Basculer le thème clair / sombre"
                />
              }
            >
              <Icon icon={Sun03Icon} className="dark:hidden" />
              <Icon icon={Moon02Icon} className="hidden dark:block" />
            </TooltipTrigger>
            <TooltipContent>Thème clair / sombre</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </header>
  );
}
