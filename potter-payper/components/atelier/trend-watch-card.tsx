'use client';

import {
  AlertCircleIcon,
  LinkSquare02Icon,
  RefreshIcon,
} from '@hugeicons/core-free-icons';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import type { ContextPoint } from '@/lib/atelier/types';
import { Icon } from './icon';

interface TrendEntry {
  sujet: string;
  notes: string[];
  date: string;
  points: ContextPoint[];
  error: string | null;
}

interface WatchState {
  running: boolean;
  lastRun: string | null;
  entries: TrendEntry[];
}

const fetcher = (url: string) =>
  fetch(url).then((r) => r.json() as Promise<WatchState>);

const siteOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const formatDate = (sqlite: string) =>
  new Date(`${sqlite.replace(' ', 'T')}Z`).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Veille hebdomadaire : extraits sourcés sur les sujets les plus demandés. */
export function TrendWatchCard({ everyDays }: { everyDays: number }) {
  const { data, mutate } = useSWR('/api/veille', fetcher, {
    // Pendant un passage, on rafraîchit toutes les 5 s.
    refreshInterval: (d) => (d?.running ? 5000 : 0),
    revalidateOnFocus: false,
  });

  async function run() {
    const res = await fetch('/api/veille', { method: 'POST' });
    if (!res.ok) return toast.error('Lancement impossible');
    await mutate(
      { ...(data ?? { lastRun: null, entries: [] }), running: true },
      { revalidate: false },
    );
    setTimeout(() => mutate(), 1500);
  }

  const running = data?.running ?? false;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Veille tendances</CardTitle>
        <CardDescription>
          Recherche web automatique tous les {everyDays} jours sur les sujets
          les plus demandés.
          {data?.lastRun
            ? ` Dernier passage : ${formatDate(data.lastRun)}.`
            : ''}
        </CardDescription>
        <CardAction>
          <Button
            variant="outline"
            size="sm"
            disabled={!data || running}
            onClick={run}
          >
            {running ? (
              <Spinner className="size-3.5" />
            ) : (
              <Icon icon={RefreshIcon} />
            )}
            {running ? 'Recherche en cours…' : 'Relancer'}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {!data ? (
          <Skeleton className="h-24 w-full" />
        ) : !data.entries.length ? (
          <p className="text-sm text-muted-foreground">
            {running
              ? 'Premier passage en cours (1 à 2 minutes par sujet)…'
              : 'Aucun passage pour l’instant.'}
          </p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {data.entries.map((e) => (
              <section key={e.sujet} className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-sm font-medium">{e.sujet}</h3>
                  {e.notes.map((n) => (
                    <Badge key={n} variant="outline">
                      {n}
                    </Badge>
                  ))}
                </div>
                {e.error ? (
                  <p className="flex items-center gap-1.5 text-sm text-destructive">
                    <Icon icon={AlertCircleIcon} />
                    {e.error}
                  </p>
                ) : !e.points.length ? (
                  <p className="text-sm text-muted-foreground">
                    Aucune source fiable trouvée.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {e.points.slice(0, 4).map((p) => (
                      <li key={p.detail} className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">
                          {p.title}
                        </span>
                        <blockquote className="border-l-2 pl-3 text-sm leading-relaxed text-pretty">
                          « {p.detail} »
                        </blockquote>
                        {p.sources.map((s) => (
                          <a
                            key={s.url}
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex w-fit max-w-full items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                          >
                            <Icon
                              icon={LinkSquare02Icon}
                              className="size-3.5 shrink-0"
                            />
                            <span className="truncate font-medium">
                              {siteOf(s.url)}
                            </span>
                          </a>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
