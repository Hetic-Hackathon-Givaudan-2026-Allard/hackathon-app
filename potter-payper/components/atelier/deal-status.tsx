'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DEAL_STATUS_LABEL,
  LOSS_REASONS,
  type DealStatus,
} from '@/lib/atelier/types';

const STATUSES = Object.keys(DEAL_STATUS_LABEL) as DealStatus[];
const statusItems = STATUSES.map((s) => ({
  value: s,
  label: DEAL_STATUS_LABEL[s],
}));
const reasonItems = LOSS_REASONS.map((r) => ({ value: r, label: r }));

async function saveDeal(id: number, statut: DealStatus, motif: string | null) {
  const res = await fetch(`/api/demandes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ statut, motif }),
  });
  if (!res.ok)
    throw new Error(
      (await res.json().catch(() => null))?.error ?? `Erreur ${res.status}`,
    );
}

/** Sélecteurs statut + motif de perte, enregistrés à chaque changement. */
export function DealStatusControl({
  id,
  initialStatus = 'propose',
  initialReason = null,
  size = 'default',
}: {
  id: number;
  initialStatus?: DealStatus;
  initialReason?: string | null;
  size?: 'sm' | 'default';
}) {
  const [statut, setStatut] = useState<DealStatus>(initialStatus);
  const [motif, setMotif] = useState<string | null>(initialReason);

  async function update(next: DealStatus, nextMotif: string | null) {
    const prev = { statut, motif };
    setStatut(next);
    setMotif(nextMotif);
    try {
      await saveDeal(id, next, nextMotif);
      if (next === 'gagne' || next === 'perdu')
        toast.success('Issue enregistrée : le modèle en tiendra compte.');
    } catch (error) {
      setStatut(prev.statut);
      setMotif(prev.motif);
      toast.error(
        error instanceof Error ? error.message : 'Enregistrement impossible',
      );
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        items={statusItems}
        value={statut}
        onValueChange={(v) =>
          v && update(v as DealStatus, v === 'perdu' ? motif : null)
        }
      >
        <SelectTrigger size={size} aria-label="Statut de l’affaire">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statusItems.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {statut === 'perdu' && (
        <Select
          items={reasonItems}
          value={motif}
          onValueChange={(v) => update('perdu', (v as string) ?? null)}
        >
          <SelectTrigger size={size} aria-label="Motif de perte">
            <SelectValue placeholder="Motif" />
          </SelectTrigger>
          <SelectContent>
            {reasonItems.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

export function DealStatusCard({ id }: { id: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Suivi de l’affaire</CardTitle>
        <CardDescription>
          Gagné ou perdu : l’issue sert à réentraîner le modèle.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DealStatusControl id={id} />
      </CardContent>
    </Card>
  );
}
