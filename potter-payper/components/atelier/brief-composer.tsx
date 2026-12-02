'use client';

import {
  AlertCircleIcon,
  Cancel01Icon,
  ClipboardIcon,
  File01Icon,
  FileUploadIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AnimatePresence, motion } from 'motion/react';
import {
  useId,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ACCEPTED_EXTENSIONS } from '@/lib/atelier/filters';
import type { BriefInput, ReadingStatus } from '@/lib/atelier/types';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

interface BriefComposerProps {
  value: BriefInput | null;
  onChange: (value: BriefInput | null) => void;
  onUseExample: () => void;
  status: ReadingStatus;
  footer?: ReactNode;
}

type Mode = 'file' | 'text';

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

function isReadable(file: File) {
  const name = file.name.toLowerCase();
  return file.size > 0 && ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export function BriefComposer({
  value,
  onChange,
  onUseExample,
  status,
  footer,
}: BriefComposerProps) {
  const [mode, setMode] = useState<Mode>(
    value?.kind === 'text' ? 'text' : 'file',
  );
  const textareaId = useId();

  function switchMode(next: Mode) {
    setMode(next);
    onChange(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Compte rendu</CardTitle>
        <CardAction>
          <Button variant="ghost" size="sm" onClick={onUseExample}>
            <Icon icon={SparklesIcon} />
            Exemple
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Tabs
          value={mode}
          onValueChange={(v) => switchMode(v as Mode)}
          className="gap-4"
        >
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="file">
              <Icon icon={FileUploadIcon} />
              Fichier
            </TabsTrigger>
            <TabsTrigger value="text">
              <Icon icon={ClipboardIcon} />
              Texte
            </TabsTrigger>
          </TabsList>
          <TabsContent value="file">
            <FileDrop
              value={value?.kind === 'file' ? value : null}
              onChange={onChange}
            />
          </TabsContent>
          <TabsContent value="text">
            <label htmlFor={textareaId} className="sr-only">
              Texte du compte rendu
            </label>
            <Textarea
              id={textareaId}
              rows={9}
              value={value?.kind === 'text' ? value.text : ''}
              onChange={(e) =>
                onChange(
                  e.target.value.trim()
                    ? { kind: 'text', text: e.target.value }
                    : null,
                )
              }
              placeholder="Collez ici le compte rendu : « Rendez-vous du 14 novembre avec… »"
              className="min-h-52 resize-none leading-relaxed"
            />
          </TabsContent>
        </Tabs>
        <ReadingLine status={status} />
      </CardContent>
      {footer && (
        <CardFooter className="flex-wrap gap-3 border-t">{footer}</CardFooter>
      )}
    </Card>
  );
}

function FileDrop({
  value,
  onChange,
}: {
  value: Extract<BriefInput, { kind: 'file' }> | null;
  onChange: (value: BriefInput | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hintId = useId();

  async function acceptFile(file: File | undefined) {
    if (!file) return;
    if (!isReadable(file)) {
      setError(
        file.size === 0
          ? `« ${file.name} » est vide. Vérifiez le fichier et réessayez.`
          : `« ${file.name} » n’est pas lisible. Formats acceptés : ${ACCEPTED_EXTENSIONS.join(', ')}.`,
      );
      return;
    }
    setError(null);
    onChange({ kind: 'file', name: file.name, size: file.size, file });
  }

  function onDragEnter(e: DragEvent) {
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  }
  function onDragLeave(e: DragEvent) {
    e.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    acceptFile(e.dataTransfer.files?.[0]);
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inputRef.current?.click();
    }
  }

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        {value ? (
          <motion.div
            key="file"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="flex items-center gap-3 rounded-2xl border bg-muted/40 p-3"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background text-foreground ring-1 ring-border">
              <Icon icon={File01Icon} className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{value.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatSize(value.size)} · prêt à analyser
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onChange(null)}
              aria-label={`Retirer le fichier ${value.name}`}
            >
              <Icon icon={Cancel01Icon} />
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="zone"
            role="button"
            tabIndex={0}
            aria-describedby={hintId}
            aria-label="Déposer ou parcourir un compte rendu"
            onClick={() => inputRef.current?.click()}
            onKeyDown={onKeyDown}
            onDragEnter={onDragEnter}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'group flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30',
              dragging
                ? 'border-primary bg-accent'
                : error
                  ? 'border-destructive/50 bg-destructive/5'
                  : 'bg-muted/30 hover:bg-muted/60',
            )}
          >
            <span
              className={cn(
                'flex size-12 items-center justify-center rounded-2xl bg-background ring-1 ring-border transition-transform group-hover:-translate-y-0.5',
                error
                  ? 'text-destructive'
                  : 'text-muted-foreground group-hover:text-foreground',
              )}
            >
              <Icon
                icon={error ? AlertCircleIcon : FileUploadIcon}
                className="size-6"
              />
            </span>
            {error ? (
              <p role="alert" className="max-w-sm text-sm font-medium">
                {error}
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">
                  {dragging
                    ? 'Relâchez pour déposer'
                    : 'Glissez votre fichier ici, ou cliquez pour parcourir'}
                </p>
                <p id={hintId} className="text-xs text-muted-foreground">
                  PDF, DOCX ou TXT
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          acceptFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </>
  );
}

function ReadingLine({ status }: { status: ReadingStatus }) {
  if (status.state === 'idle') return null;
  const content =
    status.state === 'reading' ? (
      <>
        <Spinner className="size-3.5" />
        Lecture par l’IA…
      </>
    ) : status.state === 'done' ? (
      <>
        <Icon icon={SparklesIcon} className="size-3.5" />
        {status.count > 0
          ? `${status.count} critère${status.count > 1 ? 's' : ''} détecté${status.count > 1 ? 's' : ''} par l’IA, à vérifier`
          : 'Aucun critère détecté, ajoutez les filtres à la main'}
      </>
    ) : status.state === 'offline' ? (
      <>
        <Icon icon={AlertCircleIcon} className="size-3.5" />
        {status.count
          ? `IA locale indisponible : ${status.count} critère${status.count > 1 ? 's' : ''} lu${status.count > 1 ? 's' : ''} par règles, à compléter`
          : 'IA locale indisponible (Ollama) : filtres à saisir à la main'}
      </>
    ) : (
      <>
        <Icon icon={AlertCircleIcon} className="size-3.5" />
        {status.message}
      </>
    );
  return (
    <p
      role="status"
      className={cn(
        'mt-3 flex items-center gap-1.5 text-xs',
        status.state === 'error' ? 'text-destructive' : 'text-muted-foreground',
      )}
    >
      {content}
    </p>
  );
}
