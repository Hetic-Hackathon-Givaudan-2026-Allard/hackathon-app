'use client';

import {
  AlertCircleIcon,
  Copy01Icon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Icon } from './icon';

const SECTIONS = [
  ['contexte', 'Contexte'],
  ['besoins', 'Besoins exprimés'],
  ['contraintes', 'Contraintes'],
  ['echeances', 'Échéances'],
  ['prochainesEtapes', 'Prochaines étapes'],
] as const;

export type Structured = Record<(typeof SECTIONS)[number][0], string[]>;

export async function fetchStructured([, text]: readonly [string, string]) {
  const res = await fetch('/api/structure-brief', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`);
  return data as { brief: Structured; dropped: number };
}

export function toPlainText(brief: Structured) {
  return SECTIONS.filter(([key]) => brief[key].length)
    .map(
      ([key, label]) =>
        `${label.toUpperCase()}\n${brief[key].map((l) => `- ${l}`).join('\n')}`,
    )
    .join('\n\n');
}

/** Compte rendu remis au propre par l'IA locale ; chargé seulement quand on l'affiche. */
export function BriefStructured({ text }: { text?: string }) {
  const { data, error, isLoading } = useSWR(
    text ? (['structure', text] as const) : null,
    fetchStructured,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  );

  if (!text) {
    return (
      <p className="text-sm text-muted-foreground">
        Le texte de ce compte rendu n’est pas disponible.
      </p>
    );
  }
  if (error) {
    return (
      <p className="flex items-center gap-1.5 text-sm text-destructive">
        <Icon icon={AlertCircleIcon} />
        {error.message}
      </p>
    );
  }
  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Spinner className="size-3.5" />
          Mise au propre par l’IA… (10 à 20 s)
        </p>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="secondary">
          <Icon icon={SparklesIcon} className="size-3" />
          Remis au propre par l’IA, à relire
        </Badge>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            navigator.clipboard
              .writeText(toPlainText(data.brief))
              .then(() => toast.success('Compte rendu copié'))
              .catch(() => toast.error('Copie impossible'))
          }
        >
          <Icon icon={Copy01Icon} />
          Copier
        </Button>
      </div>
      <dl className="flex flex-col gap-4">
        {SECTIONS.map(([key, label]) => (
          <div
            key={key}
            className="grid gap-1.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4"
          >
            <dt className="text-sm font-medium">{label}</dt>
            <dd>
              {data.brief[key].length ? (
                <ul className="flex flex-col gap-1 text-sm leading-relaxed">
                  {data.brief[key].map((line) => (
                    <li key={line} className="flex gap-2">
                      <span
                        className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground"
                        aria-hidden
                      />
                      {line}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Non mentionné
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {data.dropped > 0 && (
        <p className="text-xs text-muted-foreground">
          {data.dropped} ligne{data.dropped > 1 ? 's' : ''} écartée
          {data.dropped > 1 ? 's' : ''} : chiffres absents du compte rendu
          d’origine.
        </p>
      )}
    </div>
  );
}
