'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { NeuralCanvas } from './neural-canvas';

const STEPS = [
  'Lecture du compte rendu',
  'Repérage des besoins du client',
  'Recherche dans le catalogue',
  'Croisement avec les projets passés',
  'Calcul du meilleur produit',
];

const STEP_MS = 1100;
const TOTAL_MS = STEP_MS * STEPS.length;
const GLOW = 'oklch(0.88 0.13 115)';

export function AnalysisProgress({
  onComplete,
  keywords,
}: {
  onComplete: () => void;
  keywords?: string[];
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(
      () => setStep((s) => Math.min(s + 1, STEPS.length - 1)),
      STEP_MS,
    );
    const done = setTimeout(onComplete, TOTAL_MS + 300);
    return () => {
      clearInterval(interval);
      clearTimeout(done);
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="dark relative isolate overflow-hidden rounded-4xl bg-[oklch(0.17_0.01_107)] text-foreground shadow-2xl ring-1 ring-white/10"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_55%_at_80%_50%,oklch(0.55_0.12_115/0.22),transparent_70%),radial-gradient(ellipse_40%_60%_at_8%_50%,oklch(0.6_0.08_110/0.10),transparent_70%)]"
      />

      <div className="flex items-center justify-between gap-4 px-6 pt-6 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-2.5">
            <span
              className="absolute inline-flex size-full animate-ping rounded-full opacity-75"
              style={{ background: GLOW }}
            />
            <span
              className="relative inline-flex size-2.5 rounded-full"
              style={{ background: GLOW }}
            />
          </span>
          <h2 className="text-lg font-semibold">Analyse en cours</h2>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {String(step + 1).padStart(2, '0')} /{' '}
          {String(STEPS.length).padStart(2, '0')}
        </span>
      </div>

      <div className="h-[340px] w-full sm:h-[420px]">
        <NeuralCanvas duration={TOTAL_MS} labels={keywords} />
      </div>

      <div className="flex flex-col gap-4 px-6 pb-6 sm:px-8">
        <div className="relative h-6 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={step}
              initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="text-[15px] font-medium"
            >
              {STEPS[step]}…
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <div
              key={s}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"
            >
              <motion.div
                className="h-full origin-left rounded-full"
                style={{ background: GLOW }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: i <= step ? 1 : 0 }}
                transition={{
                  duration: i === step ? STEP_MS / 1000 : 0.2,
                  ease: 'linear',
                }}
              />
            </div>
          ))}
        </div>
        <span className="sr-only">
          Étape {step + 1} sur {STEPS.length} : {STEPS[step]}
        </span>
      </div>
    </div>
  );
}
