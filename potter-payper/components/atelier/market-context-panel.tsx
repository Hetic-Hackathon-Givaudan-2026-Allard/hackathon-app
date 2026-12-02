'use client';

import {
  AlertCircleIcon,
  Globe02Icon,
  LinkSquare02Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import type { FilterValues, MarketContext } from '@/lib/atelier/types';
import { Icon } from './icon';

export interface ContextInput {
  filters: FilterValues;
  product: string | null;
  productEn: string | null;
  company: string | null;
  productId?: string | null;
  notes?: string[];
}

async function fetchContext([, body]: readonly [
  string,
  string,
]): Promise<MarketContext> {
  const res = await fetch('/api/market-context', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`);
  return data as MarketContext;
}

const swrOptions = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
};

/** Lance la recherche marché dès l'affichage du résultat ; la recherche client attend un clic. */
export function useMarketContext(input: ContextInput, withClient: boolean) {
  const base = {
    filters: input.filters,
    product: input.product,
    productEn: input.productEn,
    productId: input.productId ?? null,
    notes: input.notes ?? [],
  };
  const market = useSWR(
    ['market', JSON.stringify({ ...base, company: null })] as const,
    fetchContext,
    swrOptions,
  );
  const client = useSWR(
    withClient && input.company
      ? ([
          'client',
          JSON.stringify({ ...base, company: input.company }),
        ] as const)
      : null,
    fetchContext,
    swrOptions,
  );
  return { market, client };
}

function domain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

interface PanelProps {
  company: string | null;
  market: ReturnType<typeof useMarketContext>['market'];
  client: ReturnType<typeof useMarketContext>['client'];
  withClient: boolean;
  onSearchClient: () => void;
}

export function MarketContextPanel({
  company,
  market,
  client,
  withClient,
  onSearchClient,
}: PanelProps) {
  const clientPoints =
    client.data?.points.filter((p) => p.title === 'Client') ?? [];
  const points = [...clientPoints, ...(market.data?.points ?? [])];
  const queries = [
    ...(withClient ? (client.data?.queries ?? []) : []),
    ...(market.data?.queries ?? []),
  ];
  const uniqueQueries = Array.from(new Set(queries));

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <Icon icon={Globe02Icon} className="text-muted-foreground" />
            Ce qu’on trouve sur le web
          </h3>
          {company && !withClient && (
            <Button variant="outline" size="sm" onClick={onSearchClient}>
              <Icon icon={Search01Icon} />
              Rechercher aussi « {company} »
            </Button>
          )}
          {withClient && client.isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Spinner className="size-3.5" />
              Recherche sur {company}…
            </span>
          )}
        </div>

        {market.isLoading && (
          <div className="flex flex-col gap-4" aria-busy>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Spinner className="size-3.5" />
              Recherche et lecture des sources… (20 à 40 s)
            </p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            ))}
          </div>
        )}

        {market.error && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <Icon icon={AlertCircleIcon} />
            {market.error.message}
          </p>
        )}
        {client.error && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <Icon icon={AlertCircleIcon} />
            Recherche client : {client.error.message}
          </p>
        )}

        {withClient && client.data && clientPoints.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Rien de fiable trouvé sur « {company} ».
          </p>
        )}

        {market.data && points.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aucune source fiable trouvée pour ce projet. Rien n’est affiché
            plutôt que des informations douteuses.
          </p>
        )}

        {points.length > 0 && (
          <ul className="flex flex-col divide-y">
            {points.map((p) => (
              <li
                key={p.detail}
                className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0"
              >
                <Badge
                  variant={p.title === 'Client' ? 'default' : 'secondary'}
                  className="w-fit"
                >
                  {p.title}
                </Badge>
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
                    <Icon icon={LinkSquare02Icon} className="size-3.5" />
                    <span className="font-medium">{domain(s.url)}</span>
                    <span className="truncate">· {s.title}</span>
                  </a>
                ))}
              </li>
            ))}
          </ul>
        )}

        {uniqueQueries.length > 0 && (
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer select-none">
              Requêtes envoyées au moteur de recherche ({uniqueQueries.length})
            </summary>
            <ul className="mt-2 flex flex-col gap-1 font-mono">
              {uniqueQueries.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <p className="mt-2">
              Le texte du compte rendu n’est jamais envoyé. Extraits recopiés
              mot pour mot depuis les sources.
            </p>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
