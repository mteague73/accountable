import { Bar, BarChart, Tooltip, XAxis, YAxis, type BarShapeProps } from 'recharts';
import type { FunnelStep, Stage } from '../api/types';
import { money, percent, shortMoney } from '../lib/format';
import { STAGE_NAMES } from '../lib/stages';
import { ChartArea, FIGURES, named, tipFor } from './parts';

const Tip = tipFor<FunnelStep>(({ stage, value, percent: share }) => ({
  title: `Reached ${STAGE_NAMES[stage]}`,
  rows: [
    ['Value', money(value)],
    ['Of the first stage', percent(share)],
  ],
}));

/** The width of a character at the label's size, in the figures' font, where they're all the same. */
const CHARACTER = 7.45;

/** A step, with its value and percentage above it. The value is shortened if it's wider than the step. */
function Step({ x, y, width, height, payload, isActive }: BarShapeProps) {
  const { stage, value, percent: share } = payload as FunnelStep;
  const exact = money(value);
  const middle = x + width / 2;
  return (
    <g>
      {height > 0 && (
        <path
          d={`M${x},${y + height}V${y + Math.min(5, height)}q0,-5 5,-5h${width - 10}q5,0 5,5V${y + height}Z`}
          fill={`var(--color-${stage === 'won' ? 'won-shape' : stage})`}
          fillOpacity={isActive ? 0.85 : 1}
        />
      )}
      <text
        x={middle}
        y={y - 25}
        textAnchor="middle"
        fill="var(--color-ink)"
        fontWeight={600}
        letterSpacing="-0.03em"
        {...FIGURES}
      >
        {exact.length * CHARACTER > width ? shortMoney(value) : exact}
      </text>
      <text x={middle} y={y - 8} textAnchor="middle" fill="var(--color-muted)" {...FIGURES}>
        {percent(share)}
      </text>
    </g>
  );
}

export const FunnelChart = ({ funnel }: { funnel: FunnelStep[] }) => (
  <ChartArea
    title="Sales funnel"
    table={{
      headings: ['Stage', 'Value that reached it', 'Percentage of the first stage'],
      rows: funnel.map((step) => [STAGE_NAMES[step.stage], money(step.value), percent(step.percent)]),
    }}
  >
    <BarChart
      responsive
      style={{ width: '100%', height: '100%' }}
      data={funnel}
      margin={{ top: 44, right: 0, bottom: 0, left: 0 }}
      barCategoryGap={4}
      ref={named('Sales funnel')}
    >
      <XAxis
        dataKey="stage"
        height={24}
        // The gap between steps is 8 pixels, and the first and last steps reach the panel's edges.
        padding={{ left: -4, right: -4 }}
        tickMargin={4}
        tickFormatter={(stage: Stage) => STAGE_NAMES[stage]}
        tickLine={false}
        axisLine={false}
        interval={0}
        tick={{ fill: 'var(--color-ink)', fontSize: 13 }}
      />
      <YAxis hide domain={[0, (largest: number) => Math.max(largest, 1)]} />
      <Tooltip content={Tip} cursor={false} isAnimationActive={false} />
      <Bar dataKey="value" shape={Step} activeBar={Step} minPointSize={0} isAnimationActive={false} />
    </BarChart>
  </ChartArea>
);
