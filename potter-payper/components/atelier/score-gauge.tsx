'use client';

import { PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';

const config = {
  score: { label: 'Score', color: 'var(--primary)' },
} satisfies ChartConfig;

export function ScoreGauge({ score }: { score: number }) {
  const data = [{ name: 'score', score, fill: 'var(--color-score)' }];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-48">
      <ChartContainer
        config={config}
        className="aspect-square w-full"
        aria-hidden
      >
        <RadialBarChart
          data={data}
          startAngle={90}
          endAngle={-270}
          innerRadius="78%"
          outerRadius="100%"
          barSize={12}
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            tick={false}
            axisLine={false}
          />
          <RadialBar
            dataKey="score"
            background={{ fill: 'var(--muted)' }}
            cornerRadius={99}
            animationDuration={1200}
          />
        </RadialBarChart>
      </ChartContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tracking-tight tabular-nums">
          {score}
          <span className="text-xl text-muted-foreground">%</span>
        </span>
        <span className="text-xs text-muted-foreground">de chances</span>
      </div>
      <span className="sr-only">{score} % de chances de gagner</span>
    </div>
  );
}
