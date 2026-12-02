'use client';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export type DemoState = 'A' | 'B' | 'C' | 'D' | 'E';

const STATES: { id: DemoState; label: string }[] = [
  { id: 'A', label: 'Vide' },
  { id: 'B', label: 'Fichier' },
  { id: 'C', label: 'Chargement' },
  { id: 'D', label: 'Résultat' },
  { id: 'E', label: 'Erreur' },
];

export function StateSwitcher({
  current,
  onSelect,
}: {
  current: DemoState;
  onSelect: (s: DemoState) => void;
}) {
  return (
    <nav
      aria-label="Aperçu des états de l’interface"
      className="flex flex-col items-center gap-2"
    >
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        Aperçu des états
      </p>
      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={0}
        value={[current]}
        onValueChange={(v) => v[0] && onSelect(v[0] as DemoState)}
        className="flex-wrap justify-center"
      >
        {STATES.map((s) => (
          <ToggleGroupItem key={s.id} value={s.id} className="text-xs">
            <span className="font-mono text-muted-foreground">{s.id}</span>
            {s.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </nav>
  );
}
