'use client';

import {
  AlertCircleIcon,
  Copy01Icon,
  Mail01Icon,
  RefreshIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import {
  EMAIL_LANGUAGES,
  FRAGILE_LANGS,
  defaultLang,
  type EmailLang,
} from '@/lib/atelier/languages';
import type { MarketArgument } from '@/lib/atelier/types';
import { Icon } from './icon';

const langItems = (Object.keys(EMAIL_LANGUAGES) as EmailLang[]).map((l) => ({
  value: l,
  label: EMAIL_LANGUAGES[l],
}));

interface EmailRequest {
  productId: string;
  text: string;
  company: string | null;
  pitch: string;
  marketArguments: MarketArgument[];
  questions: string[];
  withinBudget: boolean | null;
  pays: string | null;
  notes: string[];
}

interface EmailResponse {
  subject: string;
  body: string;
  frSubject: string;
  frBody: string;
  translated: boolean;
  dropped: number;
}

async function fetchEmail([, body]: readonly [
  string,
  string,
]): Promise<EmailResponse> {
  const res = await fetch('/api/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`);
  return data as EmailResponse;
}

/** Email de suivi au client, dans sa langue. Rédigé une fois l'argumentaire et les sources prêts. */
export function EmailPanel({
  request,
  waiting,
}: {
  request: EmailRequest;
  waiting: boolean;
}) {
  const [lang, setLang] = useState<EmailLang>(() => defaultLang(request.pays));
  const [nonce, setNonce] = useState(0);
  const body = JSON.stringify({
    productId: request.productId,
    lang,
    text: request.text,
    company: request.company,
    pitch: request.pitch,
    marketArguments: request.marketArguments.map((a) => ({
      original: a.original,
      url: a.url,
    })),
    questions: request.questions,
    withinBudget: request.withinBudget,
    notes: request.notes,
  });
  const { data, error, isLoading } = useSWR(
    waiting ? null : (['email', body, nonce] as const),
    ([k, b]) => fetchEmail([k, b]),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  );

  // Brouillon modifiable : repart de la version de l'IA à chaque nouvelle rédaction.
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  useEffect(() => {
    if (!data) return;
    setSubject(data.subject);
    setText(data.body);
  }, [data]);

  const busy = waiting || isLoading;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${text}`);
      toast.success('Email copié');
    } catch {
      toast.error(
        'Copie impossible. Vérifiez les autorisations du navigateur.',
      );
    }
  }

  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon icon={Mail01Icon} className="text-muted-foreground" />
          Email de suivi
        </CardTitle>
        <CardAction>
          {busy ? (
            <Badge variant="outline">
              <Spinner className="size-3" />
              {waiting ? 'Attente de l’argumentaire…' : 'Rédaction…'}
            </Badge>
          ) : data ? (
            <Badge variant="secondary">
              <Icon icon={SparklesIcon} className="size-3" />
              Rédigé par l’IA, à relire
            </Badge>
          ) : null}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={langItems}
            value={lang}
            onValueChange={(v) => v && setLang(v as EmailLang)}
          >
            <SelectTrigger aria-label="Langue de l’email">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {langItems.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => setNonce((n) => n + 1)}
          >
            <Icon icon={RefreshIcon} />
            Réécrire
          </Button>
        </div>

        {error && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <Icon icon={AlertCircleIcon} />
            {error.message}
          </p>
        )}

        {busy && !data ? (
          <div className="flex flex-col gap-3" aria-busy>
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : data ? (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-muted-foreground">Objet</span>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                dir="auto"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-muted-foreground">Message</span>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={16}
                dir="auto"
                className="leading-relaxed"
              />
            </label>
            {lang !== 'fr' && !data.translated && (
              <p className="flex items-center gap-1.5 text-sm text-destructive">
                <Icon icon={AlertCircleIcon} />
                Traduction refusée (chiffres ou liens modifiés) : version
                française affichée. Cliquez sur Réécrire.
              </p>
            )}
            {lang !== 'fr' && data.translated && FRAGILE_LANGS.has(lang) && (
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Icon icon={AlertCircleIcon} />
                Traduction par le modèle local, moins fiable en{' '}
                {EMAIL_LANGUAGES[lang].toLowerCase()} : faites relire par un
                locuteur.
              </p>
            )}
            {lang !== 'fr' && data.translated && (
              <details className="rounded-2xl bg-muted/50 px-4 py-3 text-sm">
                <summary className="cursor-pointer text-muted-foreground select-none">
                  Version française (contrôlée)
                </summary>
                <p className="mt-2 font-medium">{data.frSubject}</p>
                <p className="mt-1 whitespace-pre-line text-pretty">
                  {data.frBody}
                </p>
              </details>
            )}
            {data.dropped > 0 && (
              <p className="text-xs text-muted-foreground">
                {data.dropped} phrase{data.dropped > 1 ? 's' : ''} retirée
                {data.dropped > 1 ? 's' : ''} : elle
                {data.dropped > 1 ? 's' : ''} citai
                {data.dropped > 1 ? 'en' : ''}t un chiffre ou un lien absent du
                dossier.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={copy}>
                <Icon icon={Copy01Icon} />
                Copier l’email
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href={mailto} />}
              >
                <Icon icon={Mail01Icon} />
                Ouvrir dans la messagerie
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Ni prix, ni marge, ni probabilité ne sont transmis à l’IA pour cet
              email. Relisez avant envoi.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
