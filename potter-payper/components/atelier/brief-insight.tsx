'use client';

import {
  BookOpen01Icon,
  Cancel01Icon,
  SparklesIcon,
  Undo02Icon,
} from '@hugeicons/core-free-icons';
import { motion } from 'motion/react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  computeDimensions,
  DIMENSIONS,
  extractByRules,
  findReasonSentence,
  splitSentences,
  type BriefAnalysis,
  type BriefExpression,
} from '@/lib/atelier/sensory';
import type { Reason } from '@/lib/atelier/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Icon } from './icon';
import { SensoryRadar } from './sensory-radar';

export type ReasonFocus = { index: number; nonce: number };

type AnalyzeKey = readonly [string, string, string, string];

async function analyze([
  url,
  text,
  clientName,
  reasonsJson,
]: AnalyzeKey): Promise<BriefAnalysis> {
  const reasons: string[] = JSON.parse(reasonsJson);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        clientNames: clientName ? [clientName] : [],
        reasons,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as BriefAnalysis;
  } catch {
    return extractByRules(text, reasons);
  }
}

const reasonText = (r: Reason) => `${r.title} — ${r.detail}`;

interface BriefInsightProps {
  text?: string;
  clientName?: string;
  reasons: Reason[];
  focus: ReasonFocus | null;
}

export function BriefInsight({
  text,
  clientName,
  reasons,
  focus,
}: BriefInsightProps) {
  const reasonStrings = useMemo(() => reasons.map(reasonText), [reasons]);
  const { data } = useSWR(
    text
      ? ([
          '/api/analyze-brief',
          text,
          clientName ?? '',
          JSON.stringify(reasonStrings),
        ] as const)
      : null,
    analyze,
    { revalidateOnFocus: false, revalidateOnReconnect: false },
  );

  return (
    <section aria-labelledby="brief-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="brief-title" className="text-sm font-medium">
          Ce que le client a dit
        </h3>
        {data && <SourceLabel source={data.source} />}
      </div>

      {text ? (
        <BriefReading
          key={text}
          text={text}
          data={data}
          reasons={reasonStrings}
          focus={focus}
        />
      ) : (
        <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          Le texte de ce fichier n&apos;a pas pu être lu. Collez le compte rendu
          pour voir les expressions reconnues.
        </p>
      )}
    </section>
  );
}

function SourceLabel({ source }: { source: BriefAnalysis['source'] }) {
  const isModel = source === 'model';
  return (
    <Badge variant="secondary">
      <Icon icon={isModel ? SparklesIcon : BookOpen01Icon} className="size-3" />
      {isModel ? 'Interprété par IA, à vérifier' : 'Lecture par règles'}
    </Badge>
  );
}

interface BriefReadingProps {
  text: string;
  data?: BriefAnalysis;
  reasons: string[];
  focus: ReasonFocus | null;
}

function BriefReading({ text, data, reasons, focus }: BriefReadingProps) {
  const [removed, setRemoved] = useState<Set<number>>(() => new Set());
  const sentenceRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sentences = useMemo(() => splitSentences(text), [text]);
  const expressions = data?.expressions ?? [];
  const active = expressions.filter((_, i) => !removed.has(i));
  const dimensions = computeDimensions(active);
  const ready = Boolean(data);

  const step = Math.min(0.2, 1.2 / Math.max(sentences.length, 1));

  const focusedSentence =
    focus && reasons[focus.index] !== undefined
      ? findReasonSentence(
          text,
          sentences,
          focus.index,
          reasons[focus.index],
          active,
        )
      : -1;

  useEffect(() => {
    if (!focus || focusedSentence < 0) return;
    const el = sentenceRefs.current[focusedSentence];
    if (!el) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const color =
      getComputedStyle(el).getPropertyValue('--chart-1').trim() || '#e5e5dc';
    el.scrollIntoView({
      block: 'nearest',
      behavior: reduce ? 'auto' : 'smooth',
    });
    const frames = reduce
      ? [
          { backgroundColor: color },
          { backgroundColor: color },
          { backgroundColor: 'transparent' },
        ]
      : [
          { backgroundColor: 'transparent' },
          { backgroundColor: color },
          { backgroundColor: 'transparent' },
          { backgroundColor: color },
          { backgroundColor: 'transparent' },
        ];
    const animation = el.animate(frames, {
      duration: 1100,
      easing: 'ease-in-out',
    });
    return () => animation.cancel();
  }, [focus, focusedSentence]);

  function remove(index: number) {
    setRemoved((prev) => new Set(prev).add(index));
  }

  const liveMessage = !focus
    ? ''
    : focusedSentence >= 0
      ? `Phrase d’origine : ${text.slice(sentences[focusedSentence].start, sentences[focusedSentence].end).trim()}`
      : 'Aucune phrase d’origine trouvée pour cette raison.';

  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
      <div className="flex flex-col gap-2">
        <p
          className="rounded-2xl bg-muted/50 p-5 text-sm leading-8"
          aria-busy={!ready}
        >
          {sentences.map((s, si) => (
            <Fragment key={s.start}>
              <motion.span
                ref={(el) => {
                  sentenceRefs.current[si] = el;
                }}
                initial={{ opacity: 0.35 }}
                animate={{ opacity: ready ? 1 : 0.35 }}
                transition={{ duration: 0.4, delay: ready ? si * step : 0 }}
                className="rounded-sm box-decoration-clone"
              >
                <SentenceContent
                  text={text}
                  start={s.start}
                  end={s.end}
                  expressions={expressions}
                  removed={removed}
                  onRemove={remove}
                />
              </motion.span>{' '}
            </Fragment>
          ))}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {ready
              ? `${active.length} expression${active.length > 1 ? 's' : ''} reconnue${active.length > 1 ? 's' : ''} dans le vocabulaire`
              : 'Lecture du compte rendu…'}
          </span>
          {removed.size > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setRemoved(new Set())}
            >
              <Icon icon={Undo02Icon} />
              Tout rétablir ({removed.size})
            </Button>
          )}
        </div>
        <span className="sr-only" aria-live="polite">
          {liveMessage}
        </span>
      </div>

      {ready ? (
        <SensoryRadar values={dimensions} ready />
      ) : (
        <Skeleton className="mx-auto aspect-square w-full max-w-56 rounded-full" />
      )}
    </div>
  );
}

interface SentenceContentProps {
  text: string;
  start: number;
  end: number;
  expressions: BriefExpression[];
  removed: Set<number>;
  onRemove: (index: number) => void;
}

function SentenceContent({
  text,
  start,
  end,
  expressions,
  removed,
  onRemove,
}: SentenceContentProps) {
  const parts: React.ReactNode[] = [];
  let cursor = start;
  expressions.forEach((e, i) => {
    if (e.start < start || e.start >= end || removed.has(i)) return;
    if (e.start > cursor) parts.push(text.slice(cursor, e.start));
    const phrase = text.slice(e.start, Math.min(e.end, end));
    const dimension = DIMENSIONS[e.dimension];
    parts.push(
      <mark
        key={e.start}
        className="rounded-md bg-background px-1 py-0.5 font-medium text-foreground ring-1 ring-border box-decoration-clone"
      >
        {phrase}
        <span className="ml-1.5 inline-flex -translate-y-px items-center gap-0.5 rounded-full bg-primary py-px pr-0.5 pl-1.5 align-middle text-[10px] leading-3 font-medium text-primary-foreground">
          {dimension}
          <button
            type="button"
            onClick={() => onRemove(i)}
            aria-label={`Retirer « ${phrase} » (${dimension})`}
            className="relative inline-flex size-3.5 items-center justify-center rounded-full opacity-70 after:absolute after:-inset-1.5 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Icon icon={Cancel01Icon} className="size-2.5" />
          </button>
        </span>
      </mark>,
    );
    cursor = Math.min(e.end, end);
  });
  if (cursor < end) parts.push(text.slice(cursor, end).trimEnd());
  return <>{parts}</>;
}
