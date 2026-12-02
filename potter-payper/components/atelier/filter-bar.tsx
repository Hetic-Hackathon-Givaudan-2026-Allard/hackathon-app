'use client';

import {
  Add01Icon,
  ArrowLeft01Icon,
  Cancel01Icon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import {
  DEFAULT_STYLE,
  FILTER_DEFS,
  STYLE_AXES,
  formatFilterValue,
  getFilterDef,
  parseBudget,
} from '@/lib/atelier/filters';
import type {
  FilterKey,
  FilterOptions,
  FilterValues,
  StyleValue,
} from '@/lib/atelier/types';
import { Icon } from './icon';

type OnChange = (key: FilterKey, value: string | StyleValue) => void;

interface FilterBarProps {
  values: FilterValues;
  onChange: OnChange;
  onRemove: (key: FilterKey) => void;
  suggested?: ReadonlySet<FilterKey>;
  options: FilterOptions;
}

export function FilterBar({
  values,
  onChange,
  onRemove,
  suggested,
  options,
}: FilterBarProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<FilterKey | null>(null);
  const active = FILTER_DEFS.filter((d) => values[d.key] !== undefined);
  const available = FILTER_DEFS.filter((d) => values[d.key] === undefined);

  function close() {
    setOpen(false);
    setStep(null);
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Filtres"
    >
      <AnimatePresence initial={false}>
        {active.map((d) => (
          <FilterChip
            key={d.key}
            filterKey={d.key}
            values={values}
            onChange={onChange}
            onRemove={onRemove}
            suggested={suggested?.has(d.key) ?? false}
            options={options}
          />
        ))}
      </AnimatePresence>

      {available.length > 0 && (
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setStep(null);
          }}
        >
          <PopoverTrigger
            render={
              active.length ? (
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label="Ajouter un filtre"
                />
              ) : (
                <Button variant="outline" size="sm" />
              )
            }
          >
            <Icon icon={Add01Icon} />
            {!active.length && 'Filtre'}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-1.5">
            {step ? (
              <div className="flex flex-col">
                <Button
                  variant="ghost"
                  size="xs"
                  className="self-start text-muted-foreground"
                  onClick={() => setStep(null)}
                >
                  <Icon icon={ArrowLeft01Icon} />
                  {getFilterDef(step).label}
                </Button>
                <FilterEditor
                  filterKey={step}
                  values={values}
                  onChange={onChange}
                  onDone={close}
                  options={options}
                />
              </div>
            ) : (
              <Command className="bg-transparent p-0">
                <CommandList>
                  <CommandGroup>
                    {available.map((d) => (
                      <CommandItem
                        key={d.key}
                        value={d.label}
                        onSelect={() => setStep(d.key)}
                      >
                        {d.label}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            )}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

function FilterChip({
  filterKey,
  values,
  onChange,
  onRemove,
  suggested,
  options,
}: {
  filterKey: FilterKey;
  values: FilterValues;
  onChange: OnChange;
  onRemove: (key: FilterKey) => void;
  suggested: boolean;
  options: FilterOptions;
}) {
  const [open, setOpen] = useState(false);
  const def = getFilterDef(filterKey);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.15 }}
      className="flex h-8 items-center rounded-full bg-secondary text-sm"
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="flex h-full items-center gap-1.5 rounded-l-full pr-1 pl-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
          {suggested && (
            <Icon
              icon={SparklesIcon}
              className="size-3.5 text-muted-foreground"
            />
          )}
          <span className="text-muted-foreground">{def.label}</span>
          {suggested && <span className="sr-only">(suggéré par l’IA)</span>}
          <span className="font-medium">
            {formatFilterValue(filterKey, values)}
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 p-1.5">
          <FilterEditor
            filterKey={filterKey}
            values={values}
            onChange={onChange}
            onDone={() => setOpen(false)}
            options={options}
          />
        </PopoverContent>
      </Popover>
      <button
        type="button"
        onClick={() => onRemove(filterKey)}
        aria-label={`Retirer le filtre ${def.label}`}
        className="mr-1 flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <Icon icon={Cancel01Icon} className="size-3.5" />
      </button>
    </motion.div>
  );
}

function FilterEditor({
  filterKey,
  values,
  onChange,
  onDone,
  options,
}: {
  filterKey: FilterKey;
  values: FilterValues;
  onChange: OnChange;
  onDone: () => void;
  options: FilterOptions;
}) {
  const def = getFilterDef(filterKey);

  if (filterKey === 'budget' || filterKey === 'tenue') {
    const budget = filterKey === 'budget';
    return (
      <NumberEditor
        id={`${filterKey}-input`}
        label={budget ? 'Budget formule' : 'Tenue minimale'}
        unit={budget ? '€/kg' : 'heures'}
        placeholder={budget ? '45' : '8'}
        value={values[filterKey]}
        onChange={(v) => onChange(filterKey, v)}
        onDone={onDone}
      />
    );
  }

  if (filterKey === 'style') {
    const style = values.style ?? DEFAULT_STYLE;
    return (
      <div className="flex flex-col gap-4 p-2">
        {STYLE_AXES.map((axis) => (
          <div key={axis.key} className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span id={`style-${axis.key}`}>{axis.label}</span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {style[axis.key]}
              </span>
            </div>
            <Slider
              aria-labelledby={`style-${axis.key}`}
              value={[style[axis.key]]}
              min={0}
              max={100}
              step={5}
              onValueChange={(v) =>
                onChange('style', {
                  ...style,
                  [axis.key]: Array.isArray(v) ? v[0] : v,
                })
              }
            />
          </div>
        ))}
        <Button
          size="sm"
          className="w-full"
          onClick={() => {
            if (!values.style) onChange('style', style);
            onDone();
          }}
        >
          Appliquer
        </Button>
      </div>
    );
  }

  return (
    <Command className="bg-transparent p-0">
      {def.searchable && <CommandInput placeholder="Rechercher…" />}
      <CommandList>
        <CommandEmpty>Aucun résultat.</CommandEmpty>
        <CommandGroup>
          {(def.list ? options[def.list] : []).map((option) => (
            <CommandItem
              key={option}
              value={option}
              data-checked={values[filterKey] === option}
              onSelect={() => {
                onChange(filterKey, option);
                onDone();
              }}
            >
              {option}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

function NumberEditor({
  id,
  label,
  unit,
  placeholder,
  value,
  onChange,
  onDone,
}: {
  id: string;
  label: string;
  unit: string;
  placeholder: string;
  value?: string;
  onChange: (v: string) => void;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState(value ?? '');
  const amount = parseBudget(draft);
  return (
    <form
      className="flex flex-col gap-3 p-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (amount === null) return;
        onChange(String(amount));
        onDone();
      }}
    >
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          inputMode="decimal"
          autoFocus
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={draft !== '' && amount === null}
        />
        <span className="shrink-0 text-sm text-muted-foreground">{unit}</span>
      </div>
      <Button size="sm" type="submit" disabled={amount === null}>
        Appliquer
      </Button>
    </form>
  );
}
