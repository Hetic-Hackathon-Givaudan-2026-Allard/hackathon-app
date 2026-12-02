'use client';

import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { DEMO_BRIEF_TEXT, getBriefText } from '@/lib/atelier/demo-brief';
import { DEMO_FILE, DEMO_FILTERS } from '@/lib/atelier/demo';
import {
  requestRecommendation,
  type RecommendResponse,
} from '@/lib/atelier/recommend-client';
import type {
  BriefInput,
  ErrorKind,
  FilterKey,
  FilterOptions,
  FilterValues,
  Phase,
  ReadBriefResponse,
  Recommendation,
  StyleValue,
} from '@/lib/atelier/types';
import { AnalysisProgress } from './analysis-progress';
import { BriefComposer } from './brief-composer';
import { ErrorState } from './error-state';
import { FilterBar } from './filter-bar';
import { Icon } from './icon';
import { ResultView } from './result-view';
import { SiteHeader } from './site-header';
import { StateSwitcher, type DemoState } from './state-switcher';
import { useBriefReading } from './use-brief-reading';

type FilterState = { values: FilterValues; suggested: ReadonlySet<FilterKey> };
type FilterAction =
  | { type: 'set'; key: FilterKey; value: string | StyleValue }
  | { type: 'remove'; key: FilterKey }
  | { type: 'replace'; values: FilterValues }
  | { type: 'suggest'; values: FilterValues };

function without<T>(set: ReadonlySet<T>, item: T) {
  const next = new Set(set);
  next.delete(item);
  return next;
}

/** Filtres saisis + filtres suggérés par l'IA. Un filtre touché par le commercial n'est plus « suggéré ». */
function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'set':
      return {
        values: { ...state.values, [action.key]: action.value },
        suggested: without(state.suggested, action.key),
      };
    case 'remove': {
      const values = { ...state.values };
      delete values[action.key];
      return { values, suggested: without(state.suggested, action.key) };
    }
    case 'replace':
      return { values: action.values, suggested: new Set<FilterKey>() };
    case 'suggest': {
      // On retire les anciennes suggestions, on garde les choix manuels, on complète avec les nouvelles.
      const values: FilterValues = {};
      for (const [k, v] of Object.entries(state.values) as [
        FilterKey,
        FilterValues[FilterKey],
      ][]) {
        if (!state.suggested.has(k)) Object.assign(values, { [k]: v });
      }
      const suggested = new Set<FilterKey>();
      for (const [k, v] of Object.entries(action.values) as [
        FilterKey,
        FilterValues[FilterKey],
      ][]) {
        if (v !== undefined && values[k] === undefined) {
          Object.assign(values, { [k]: v });
          suggested.add(k);
        }
      }
      return { values, suggested };
    }
  }
}

const panel = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const },
};

export function AtelierApp({ options }: { options: FilterOptions }) {
  const [phase, setPhase] = useState<Phase>('input');
  const [input, setInput] = useState<BriefInput | null>(null);
  const [{ values: filters, suggested }, dispatch] = useReducer(filterReducer, {
    values: {},
    suggested: new Set<FilterKey>(),
  });
  const setFilters = (values: FilterValues) =>
    dispatch({ type: 'replace', values });
  const [result, setResult] = useState<Recommendation | null>(null);
  const [errorKind, setErrorKind] = useState<ErrorKind>('no-result');
  const [demo, setDemo] = useState<DemoState>('A');
  const [composerKey, setComposerKey] = useState(0);
  const pending = useRef<Promise<RecommendResponse> | null>(null);

  const updateFilter = (key: FilterKey, value: string | StyleValue) =>
    dispatch({ type: 'set', key, value });
  const removeFilter = (key: FilterKey) => dispatch({ type: 'remove', key });

  const applyReading = useCallback(
    (r: ReadBriefResponse) => dispatch({ type: 'suggest', values: r.filters }),
    [],
  );
  const reading = useBriefReading(input, applyReading);
  // La lecture IA n'empêche pas de lancer la recherche : les filtres se complètent s'ils arrivent avant.
  const blocked = !input || reading.status.state === 'error';
  const briefText = reading.text ?? getBriefText(input);

  // La recommandation est calculée pendant l'animation ; on affiche le résultat quand les deux sont terminés.
  const start = useCallback(
    (
      text: string,
      values: FilterValues,
      options?: Parameters<typeof requestRecommendation>[2],
    ) => {
      pending.current = requestRecommendation(text, values, options);
      setPhase('loading');
    },
    [],
  );

  const finishLoading = useCallback(async () => {
    const outcome = await pending.current;
    if (outcome?.ok) {
      setResult(outcome.result);
      setPhase('result');
    } else {
      setErrorKind(outcome?.kind ?? 'no-result');
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    if (phase !== 'input' || !input || blocked) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && input) {
        e.preventDefault();
        start(briefText ?? '', filters, {
          productType: reading.product.fr,
          notes: reading.notes,
        });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    phase,
    input,
    filters,
    start,
    blocked,
    briefText,
    reading.product.fr,
    reading.notes,
  ]);

  function loadExample() {
    setInput({ kind: 'text', text: DEMO_BRIEF_TEXT });
    setFilters({});
    setComposerKey((k) => k + 1);
  }

  function reset() {
    setInput(null);
    setFilters({});
    setResult(null);
    setComposerKey((k) => k + 1);
    setPhase('input');
    setDemo('A');
  }

  function retry() {
    if (errorKind === 'unreadable') setInput(null);
    setComposerKey((k) => k + 1);
    setPhase('input');
  }

  function selectDemo(state: DemoState) {
    setDemo(state);
    setComposerKey((k) => k + 1);
    if (state === 'A') {
      setInput(null);
      setFilters({});
      setPhase('input');
      return;
    }
    setInput(DEMO_FILE);
    setFilters(DEMO_FILTERS);
    if (state === 'B') setPhase('input');
    if (state === 'C') start(DEMO_BRIEF_TEXT, DEMO_FILTERS, { record: false });
    if (state === 'D') {
      requestRecommendation(DEMO_BRIEF_TEXT, DEMO_FILTERS, {
        record: false,
      }).then((outcome) => {
        if (!outcome.ok) return;
        setResult(outcome.result);
        setPhase('result');
      });
    }
    if (state === 'E') {
      setErrorKind('unreadable');
      setPhase('error');
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-muted/30">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
          <AnimatePresence mode="wait" initial={false}>
            {phase === 'input' && (
              <motion.div
                key="input"
                {...panel}
                className="mx-auto flex w-full max-w-3xl flex-col gap-6"
              >
                <h1 className="text-2xl font-semibold tracking-tight">
                  Nouvelle recherche
                </h1>

                <BriefComposer
                  key={composerKey}
                  value={input}
                  onChange={setInput}
                  onUseExample={loadExample}
                  status={reading.status}
                  footer={
                    <>
                      <FilterBar
                        values={filters}
                        onChange={updateFilter}
                        onRemove={removeFilter}
                        suggested={suggested}
                        options={options}
                      />
                      <div className="ml-auto flex items-center gap-3">
                        {!blocked && (
                          <KbdGroup className="hidden sm:inline-flex">
                            <Kbd>⌘</Kbd>
                            <Kbd>Entrée</Kbd>
                          </KbdGroup>
                        )}
                        <Button
                          disabled={blocked}
                          onClick={() =>
                            input &&
                            start(briefText ?? '', filters, {
                              productType: reading.product.fr,
                              notes: reading.notes,
                            })
                          }
                        >
                          Trouver le meilleur produit
                          <Icon icon={ArrowRight01Icon} />
                        </Button>
                      </div>
                    </>
                  }
                />
              </motion.div>
            )}

            {phase === 'loading' && (
              <motion.div key="loading" {...panel}>
                <AnalysisProgress
                  onComplete={finishLoading}
                  keywords={reading.keywords}
                />
              </motion.div>
            )}

            {phase === 'result' && result && (
              <motion.div key="result" {...panel}>
                <ResultView
                  result={result}
                  onReset={reset}
                  brief={briefText}
                  clientName={reading.company ?? undefined}
                  context={{
                    filters,
                    product: reading.product.fr,
                    productEn: reading.product.en,
                    company: reading.company,
                    notes: reading.notes,
                  }}
                />
              </motion.div>
            )}

            {phase === 'error' && (
              <motion.div key="error" {...panel}>
                <ErrorState kind={errorKind} onRetry={retry} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-4 pt-4 pb-8">
          <StateSwitcher current={demo} onSelect={selectDemo} />
          <p className="text-center text-xs text-muted-foreground">
            Prototype · base de données fictive (produits, clients, projets).
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
