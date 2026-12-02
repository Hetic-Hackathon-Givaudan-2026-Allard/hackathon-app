'use client';

import { PolarAngleAxis, PolarGrid, Radar, RadarChart } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  DIMENSION_KEYS,
  DIMENSIONS,
  type Dimensions,
} from '@/lib/atelier/sensory';

const config = {
  value: { label: 'Intensité', color: 'var(--primary)' },
} satisfies ChartConfig;

export function SensoryRadar({
  values,
  ready,
}: {
  values: Dimensions;
  ready: boolean;
}) {
  const data = DIMENSION_KEYS.map((k) => ({
    dimension: DIMENSIONS[k],
    value: ready ? values[k] : 0,
  }));
  const summary = DIMENSION_KEYS.map(
    (k) => `${DIMENSIONS[k]} ${values[k]} sur 100`,
  ).join(', ');

  return (
    <figure className="flex flex-col items-center gap-1">
      <ChartContainer
        config={config}
        className="aspect-square w-full max-w-72"
        role="img"
        aria-label={
          ready
            ? `Carte sensorielle : ${summary}`
            : 'Carte sensorielle en cours de calcul'
        }
      >
        <RadarChart
          data={data}
          outerRadius="62%"
          margin={{ top: 8, right: 24, bottom: 8, left: 24 }}
        >
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel={false} />}
          />
          <PolarGrid className="stroke-border" />
          <PolarAngleAxis
            dataKey="dimension"
            tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
          />
          <Radar
            dataKey="value"
            fill="var(--color-value)"
            fillOpacity={0.18}
            stroke="var(--color-value)"
            strokeWidth={1.5}
            dot={{ r: 3, fillOpacity: 1 }}
            animationDuration={800}
          />
        </RadarChart>
      </ChartContainer>
      <figcaption className="text-center text-xs text-muted-foreground">
        Calculée uniquement à partir des expressions surlignées
      </figcaption>
    </figure>
  );
}
