'use client';

import { useEffect, useRef, useState } from 'react';
import { requestBriefReading } from '@/lib/atelier/read-brief-client';
import type {
  BriefInput,
  ReadBriefResponse,
  ReadingStatus,
} from '@/lib/atelier/types';

const MIN_TEXT = 40;
const TYPING_DELAY_MS = 900;

/**
 * Dès qu'un compte rendu est fourni (fichier déposé, ou texte collé après une pause de frappe),
 * l'envoie au modèle local pour extraire le texte, les filtres et les mots-clés.
 */
export function useBriefReading(
  input: BriefInput | null,
  onResult: (r: ReadBriefResponse) => void,
) {
  const [status, setStatus] = useState<ReadingStatus>({ state: 'idle' });
  const [text, setText] = useState<string>();
  const [keywords, setKeywords] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [company, setCompany] = useState<string | null>(null);
  const [product, setProduct] = useState<{
    fr: string | null;
    en: string | null;
  }>({ fr: null, en: null });
  const callback = useRef(onResult);

  useEffect(() => {
    callback.current = onResult;
  }, [onResult]);

  useEffect(() => {
    setText(undefined);
    setKeywords([]);
    setNotes([]);
    setCompany(null);
    setProduct({ fr: null, en: null });
    const readable =
      input &&
      (input.kind === 'file'
        ? Boolean(input.file)
        : input.text.trim().length >= MIN_TEXT);
    if (!readable) {
      setStatus({ state: 'idle' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        setStatus({ state: 'reading' });
        try {
          const r = await requestBriefReading(input, controller.signal);
          setText(r.text);
          setKeywords(r.keywords);
          setNotes(r.notes ?? []);
          setCompany(r.company);
          setProduct({ fr: r.product, en: r.productEn });
          callback.current(r);
          setStatus(
            r.ai
              ? { state: 'done', count: Object.keys(r.filters).length }
              : { state: 'offline', count: Object.keys(r.filters).length },
          );
        } catch (error) {
          if (controller.signal.aborted) return;
          setStatus({
            state: 'error',
            message:
              error instanceof Error ? error.message : 'Lecture impossible',
          });
        }
      },
      input.kind === 'text' ? TYPING_DELAY_MS : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [input]);

  return { status, text, keywords, notes, company, product };
}
