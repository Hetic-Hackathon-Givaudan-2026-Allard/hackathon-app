'use client';

import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';

/** Barres horizontales, une seule série (pas de légende : le titre de la carte dit ce qui est tracé). */
export function DemandBarChart({
  data,
  unit = 'Demandes',
}: {
  data: { label: string; count: number }[];
  unit?: string;
}) {
  const config = {
    count: { label: unit, color: 'var(--primary)' },
  } satisfies ChartConfig;
  const height = Math.max(120, data.length * 34 + 16);
  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height }}
    >
      <BarChart
        data={data}
        layout="vertical"
        margin={{ left: 0, right: 32, top: 4, bottom: 4 }}
        barCategoryGap={2}
      >
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis
          type="category"
          dataKey="label"
          width={140}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: 'var(--foreground)' }}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--muted)' }}
          content={<ChartTooltipContent hideIndicator />}
        />
        <Bar
          dataKey="count"
          fill="var(--color-count)"
          radius={[0, 4, 4, 0]}
          maxBarSize={20}
        >
          <LabelList
            dataKey="count"
            position="right"
            className="fill-muted-foreground"
            fontSize={12}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
