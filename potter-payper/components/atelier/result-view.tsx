'use client';

import {
  ArrowRight01Icon,
  Award01Icon,
  BubbleChatQuestionIcon,
  ChartIncreaseIcon,
  Copy01Icon,
  Globe02Icon,
  Leaf01Icon,
  QuoteDownIcon,
  RefreshIcon,
  LinkSquare02Icon,
  SparklesIcon,
  Target02Icon,
  TestTube01Icon,
} from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { motion } from 'motion/react';
import { useState } from 'react';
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
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildProposalText } from '@/lib/atelier/demo';
import type {
  MarketArgument,
  ReasonIcon,
  Recommendation,
} from '@/lib/atelier/types';
import { Skeleton } from '@/components/ui/skeleton';
import { BriefInsight, type ReasonFocus } from './brief-insight';
import { Icon } from './icon';
import {
  MarketContextPanel,
  useMarketContext,
  type ContextInput,
} from './market-context-panel';
import { BriefStructured } from './brief-structured';
import { MissingInfoCard } from './missing-info-card';
import { ScoreGauge } from './score-gauge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Spinner } from '@/components/ui/spinner';
import { findMissingInfo } from '@/lib/atelier/missing-info';
import { DealStatusCard } from './deal-status';
import { EmailPanel } from './email-panel';
import { SampleRequestPanel } from './sample-request-panel';

const ICONS: Record<ReasonIcon, IconSvgElement> = {
  target: Target02Icon,
  globe: Globe02Icon,
  trending: ChartIncreaseIcon,
  flask: TestTube01Icon,
  leaf: Leaf01Icon,
  award: Award01Icon,
};

const rise = (i: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 0.35,
    delay: i * 0.06,
    ease: [0.22, 1, 0.36, 1] as const,
  },
});

type Tab = 'why' | 'pitch' | 'email' | 'sample' | 'brief' | 'web';

interface ResultViewProps {
  result: Recommendation;
  onReset: () => void;
  brief?: string;
  clientName?: string;
  context: ContextInput;
}

type Pitch = Pick<Recommendation, 'pitch' | 'objection' | 'answer'>;

interface PitchResponse extends Partial<Pitch> {
  marketArguments: MarketArgument[];
}

/** Argumentaire de l'IA locale + appuis marché sourcés ; null si indisponible (204). */
async function fetchPitch([, body]: readonly [
  string,
  string,
]): Promise<PitchResponse | null> {
  const res = await fetch('/api/pitch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
  if (res.status !== 200) return null;
  return (await res.json()) as PitchResponse;
}

const siteOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error('Copie impossible. Vérifiez les autorisations du navigateur.');
  }
}

export function ResultView({
  result,
  onReset,
  brief,
  clientName,
  context,
}: ResultViewProps) {
  const [tab, setTab] = useState<Tab>('why');
  const [withClient, setWithClient] = useState(false);
  const [briefView, setBriefView] = useState<'highlight' | 'structured'>(
    'highlight',
  );
  const web = useMarketContext(
    { ...context, productId: result.id ?? null },
    withClient,
  );
  // L'argumentaire attend les sources web (ou leur échec) pour s'appuyer dessus.
  const webDone = !web.market.isLoading;
  const sources = (web.market.data?.points ?? []).map((p) => ({
    quote: p.detail,
    title: p.sources[0].title,
    url: p.sources[0].url,
    theme: p.title,
    relevance: p.relevance ?? 0,
  }));
  const aiPitch = useSWR(
    result.id && webDone
      ? ([
          'pitch',
          JSON.stringify({
            productId: result.id,
            text: brief ?? '',
            reasons: result.reasons,
            sources,
            notes: context.notes ?? [],
          }),
        ] as const)
      : null,
    fetchPitch,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
    },
  );
  const pitchPending = !webDone || aiPitch.isLoading;
  const aiWritten = Boolean(aiPitch.data?.pitch);
  const pitch: Pitch = aiWritten ? (aiPitch.data as Pitch) : result;
  const marketArgs = aiPitch.data?.marketArguments ?? [];
  const fullResult = { ...result, ...pitch };
  const webCount =
    (web.market.data?.points.length ?? 0) +
    (web.client.data?.points.filter((p) => p.title === 'Client').length ?? 0);
  const [focus, setFocus] = useState<ReasonFocus | null>(null);

  function showSource(index: number) {
    setFocus((f) => ({ index, nonce: (f?.nonce ?? 0) + 1 }));
    setBriefView('highlight');
    setTab('brief');
  }

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        {...rise(0)}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Recommandation n°1</Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {result.reference}
            </span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-balance">
            {result.name}
          </h1>
          <p className="text-pretty text-muted-foreground">{result.tagline}</p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Caractéristiques">
            {result.tags.map((t) => (
              <li key={t}>
                <Badge variant="outline">{t}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={onReset}>
            <Icon icon={RefreshIcon} />
            Nouvelle recherche
          </Button>
          <Button
            onClick={() =>
              copyText(
                buildProposalText(fullResult, marketArgs),
                'Résumé interne copié',
              )
            }
          >
            <Icon icon={Copy01Icon} />
            Copier le résumé
          </Button>
        </div>
      </motion.div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <motion.div {...rise(1)}>
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as Tab)}
            className="gap-4"
          >
            <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
              <TabsTrigger value="why">Pourquoi</TabsTrigger>
              <TabsTrigger value="pitch">
                Argumentaire
                {pitchPending && <Spinner className="size-3.5" />}
              </TabsTrigger>
              <TabsTrigger value="email">Email client</TabsTrigger>
              <TabsTrigger value="sample">Échantillon</TabsTrigger>
              <TabsTrigger value="brief">Compte rendu</TabsTrigger>
              <TabsTrigger value="web">
                Marché
                {web.market.isLoading ? (
                  <Spinner className="size-3.5" />
                ) : webCount > 0 ? (
                  <Badge
                    variant="secondary"
                    className="h-4 min-w-4 px-1 text-[10px] tabular-nums"
                  >
                    {webCount}
                  </Badge>
                ) : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="why" className="flex flex-col gap-3">
              {result.reasons.map((r, i) => (
                <motion.div key={r.title} {...rise(i)}>
                  <Card size="sm" className="flex-row items-start gap-4 px-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                      <Icon icon={ICONS[r.icon]} className="size-5" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="font-medium">{r.title}</p>
                      <p className="text-sm text-pretty text-muted-foreground">
                        {r.detail}
                      </p>
                    </div>
                    {brief && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="shrink-0"
                        onClick={() => showSource(i)}
                      >
                        <span className="hidden sm:inline">Voir la source</span>
                        <Icon icon={ArrowRight01Icon} />
                      </Button>
                    )}
                  </Card>
                </motion.div>
              ))}
            </TabsContent>

            <TabsContent value="pitch" className="flex flex-col gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon
                      icon={QuoteDownIcon}
                      className="text-muted-foreground"
                    />
                    À dire au client
                  </CardTitle>
                  <CardAction>
                    {pitchPending ? (
                      <Badge variant="outline">
                        <Spinner className="size-3" />
                        {webDone
                          ? 'Rédaction par l’IA…'
                          : 'Recherche des sources…'}
                      </Badge>
                    ) : aiWritten ? (
                      <Badge variant="secondary">
                        <Icon icon={SparklesIcon} className="size-3" />
                        Rédigé par l’IA, à relire
                      </Badge>
                    ) : null}
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <blockquote className="border-l-2 border-primary pl-4 text-[15px] leading-relaxed text-pretty">
                    {pitch.pitch}
                  </blockquote>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start"
                    onClick={() => copyText(pitch.pitch, 'Argumentaire copié')}
                  >
                    <Icon icon={Copy01Icon} />
                    Copier l’argumentaire
                  </Button>
                </CardContent>
              </Card>
              {(pitchPending || marketArgs.length > 0) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon
                        icon={Globe02Icon}
                        className="text-muted-foreground"
                      />
                      Appuis marché à citer
                    </CardTitle>
                    <CardDescription>
                      Faits publiés, avec leur source, pour appuyer la
                      proposition.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pitchPending ? (
                      <div className="flex flex-col gap-3" aria-busy>
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-4/5" />
                        <Skeleton className="h-4 w-full" />
                      </div>
                    ) : (
                      <ul className="flex flex-col gap-4">
                        {marketArgs.map((a) => (
                          <li key={a.url} className="flex flex-col gap-1.5">
                            <p className="text-sm leading-relaxed text-pretty">
                              {a.text}
                            </p>
                            <a
                              href={a.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-fit max-w-full items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                            >
                              <Icon
                                icon={LinkSquare02Icon}
                                className="size-3.5"
                              />
                              <span className="font-medium">
                                {siteOf(a.url)}
                              </span>
                              <span className="truncate">· {a.title}</span>
                            </a>
                            {a.original !== a.text && (
                              <details className="text-xs text-muted-foreground">
                                <summary className="cursor-pointer select-none">
                                  Texte d’origine
                                </summary>
                                <p className="mt-1 italic">« {a.original} »</p>
                              </details>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card className="bg-muted/40">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon
                      icon={BubbleChatQuestionIcon}
                      className="text-muted-foreground"
                    />
                    Objection probable
                  </CardTitle>
                  <CardDescription className="italic">
                    {pitch.objection}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-pretty">
                    <span className="font-medium">Votre réponse : </span>
                    {pitch.answer}
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="email">
              {result.id && (
                <EmailPanel
                  waiting={pitchPending}
                  request={{
                    productId: result.id,
                    text: brief ?? '',
                    company: context.company,
                    pitch: pitch.pitch,
                    marketArguments: marketArgs,
                    questions: brief
                      ? findMissingInfo(brief, context.filters).missing.map(
                          (m) => m.question,
                        )
                      : [],
                    withinBudget: result.facts?.budget
                      ? result.facts.prix <= result.facts.budget
                      : null,
                    pays: result.facts?.pays ?? context.filters.marche ?? null,
                    notes: context.notes ?? [],
                  }}
                />
              )}
            </TabsContent>

            <TabsContent value="sample">
              <SampleRequestPanel
                result={result}
                brief={brief}
                filters={context.filters}
                company={context.company}
                productType={context.product}
              />
            </TabsContent>

            <TabsContent value="web">
              <MarketContextPanel
                company={context.company}
                market={web.market}
                client={web.client}
                withClient={withClient}
                onSearchClient={() => setWithClient(true)}
              />
            </TabsContent>

            <TabsContent value="brief">
              <Card>
                <CardContent className="flex flex-col gap-5">
                  <ToggleGroup
                    variant="outline"
                    size="sm"
                    spacing={0}
                    value={[briefView]}
                    onValueChange={(v) =>
                      v[0] && setBriefView(v[0] as typeof briefView)
                    }
                    aria-label="Affichage du compte rendu"
                  >
                    <ToggleGroupItem value="highlight">
                      Surligné
                    </ToggleGroupItem>
                    <ToggleGroupItem value="structured">
                      Structuré
                    </ToggleGroupItem>
                  </ToggleGroup>
                  {briefView === 'highlight' ? (
                    <BriefInsight
                      text={brief}
                      clientName={clientName}
                      reasons={result.reasons}
                      focus={focus}
                    />
                  ) : (
                    <BriefStructured text={brief} />
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>

        <motion.aside {...rise(2)} className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Probabilité de gagner</CardTitle>
              {result.model && (
                <CardDescription>
                  Calculée sur {result.model.trainedOn.toLocaleString('fr-FR')}{' '}
                  projets passés
                  {result.model.realOutcomes
                    ? ` et ${result.model.realOutcomes} issue${result.model.realOutcomes > 1 ? 's' : ''} saisie${result.model.realOutcomes > 1 ? 's' : ''}`
                    : ''}
                  .
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              <ScoreGauge score={result.score} />
            </CardContent>
          </Card>

          {result.demandId !== undefined && (
            <DealStatusCard id={result.demandId} />
          )}

          <MissingInfoCard text={brief} filters={context.filters} />

          <Card>
            <CardHeader>
              <CardTitle>Alternatives</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col">
              {result.alternatives.map((a, i) => (
                <div key={a.reference}>
                  {i > 0 && <Separator className="my-3" />}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{a.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {a.reference}
                      </p>
                      <p className="mt-1 text-xs text-pretty text-muted-foreground">
                        {a.note}
                      </p>
                    </div>
                    <Badge variant="secondary" className="tabular-nums">
                      {a.score} %
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.aside>
      </div>
    </div>
  );
}
