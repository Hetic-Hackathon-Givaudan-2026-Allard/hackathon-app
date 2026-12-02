'use client';

import {
  CheckmarkCircle02Icon,
  Copy01Icon,
  HelpCircleIcon,
} from '@hugeicons/core-free-icons';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { findMissingInfo } from '@/lib/atelier/missing-info';
import type { FilterValues } from '@/lib/atelier/types';
import { Icon } from './icon';

/** Ce qu'il faut demander au client au prochain appel (check-list par règles, instantanée). */
export function MissingInfoCard({
  text,
  filters,
}: {
  text?: string;
  filters: FilterValues;
}) {
  if (!text) return null;
  const info = findMissingInfo(text, filters);

  return (
    <Card>
      <CardHeader>
        <CardTitle>À demander au client</CardTitle>
        <CardDescription>
          {info.present} / {info.total} infos présentes dans le compte rendu
        </CardDescription>
        {info.missing.length > 0 && (
          <CardAction>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Copier les questions"
              onClick={() =>
                navigator.clipboard
                  .writeText(
                    info.missing.map((m) => `- ${m.question}`).join('\n'),
                  )
                  .then(() => toast.success('Questions copiées'))
                  .catch(() => toast.error('Copie impossible'))
              }
            >
              <Icon icon={Copy01Icon} />
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {info.missing.length === 0 ? (
          <p className="flex items-center gap-2 text-sm">
            <Icon icon={CheckmarkCircle02Icon} />
            Compte rendu complet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {info.missing.map((m) => (
              <li key={m.id} className="flex gap-2.5 text-sm">
                <Icon
                  icon={HelpCircleIcon}
                  className="mt-0.5 text-muted-foreground"
                />
                <span>
                  <span className="font-medium">{m.label}</span>
                  <span className="block text-muted-foreground">
                    {m.question}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
