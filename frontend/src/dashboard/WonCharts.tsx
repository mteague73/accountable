import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts';
import type { Month } from '../api/types';
import { counted, money, monthAndYear, monthName, shortMoney } from '../lib/format';
import { ChartArea, FIGURES, named, tipFor } from './parts';

// What was won in each of the 12 months, in white and Sea Mist on the Midnight panel.

const MIST = 'var(--color-mist)';
const WHITE = 'var(--color-white)';
const GRID = 'var(--color-won-grid)';

const Tip = tipFor<Month>(({ month, revenue, count }) => ({
  title: monthAndYear(month),
  rows: [
    ['Revenue won', money(revenue)],
    ['Deals won', count.toLocaleString('en-US')],
  ],
}));

const MONTHS = {
  dataKey: 'month',
  tickFormatter: monthName,
  // Every other month if they don't all fit, and always the latest.
  interval: 'equidistantPreserveEnd',
  minTickGap: 8,
  tickLine: false,
  axisLine: false,
  height: 28,
  // Puts the months' baseline 6 pixels above the bottom of the chart.
  tickMargin: 7,
  tick: { ...FIGURES, fill: MIST },
} as const;

const FILL = { width: '100%', height: '100%' };

/** Writes the amount beside the best month and the latest, which are also the larger dots. */
function notable(months: Month[]) {
  const latest = months.length - 1;
  const best = months.reduce((at, month, index) => (month.revenue > months[at]!.revenue ? index : at), 0);
  return {
    best,
    latest,
    includes: (index: number) => index === latest || (index === best && months[best]!.revenue > 0),
  };
}

export function RevenueChart({ months }: { months: Month[] }) {
  const { best, latest, includes } = notable(months);
  return (
    <ChartArea
      title="Revenue won each month"
      table={{ headings: ['Month', 'Revenue won'], rows: months.map((m) => [monthAndYear(m.month), money(m.revenue)]) }}
    >
      <AreaChart
        responsive
        style={FILL}
        data={months}
        margin={{ top: 26, right: 12, bottom: 0, left: 0 }}
        ref={named('Revenue won each month')}
      >
        <CartesianGrid vertical={false} stroke={GRID} />
        {/* Each month gets an equal band, with its dot in the middle, at any width. */}
        <XAxis {...MONTHS} scale="band" />
        <YAxis
          width={52}
          tickMargin={4}
          tickCount={5}
          tickFormatter={shortMoney}
          tickLine={false}
          axisLine={false}
          tick={{ ...FIGURES, fill: MIST }}
        />
        <Tooltip content={Tip} cursor={{ stroke: MIST, strokeWidth: 1 }} isAnimationActive={false} />
        <Area
          dataKey="revenue"
          stroke={WHITE}
          strokeWidth={2.5}
          fill="var(--color-won-area)"
          fillOpacity={0.55}
          isAnimationActive={false}
          activeDot={{ r: 6, fill: WHITE, stroke: 'var(--color-won)', strokeWidth: 2 }}
          dot={({ cx, cy, index }) => (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r={includes(index ?? -1) ? 5 : 3.5}
              fill={WHITE}
              stroke="var(--color-won)"
              strokeWidth={2}
            />
          )}
        >
          <LabelList
            content={({ x, y, index = -1 }) => {
              const month = months[index];
              if (!month || !includes(index)) return null;
              // The latest month's goes under its dot if the best month's is just above and beside it.
              const isUnder = index === latest && best !== latest && latest - best <= 3;
              // Above a dot it ends just before it, and under one it ends just inside it.
              const isStart = index < 2;
              const beside = isUnder ? 4 : 6;
              return (
                <text
                  x={Number(x) + (isStart ? beside : -beside)}
                  y={Number(y) + (isUnder ? 26 : -8)}
                  textAnchor={isStart ? 'start' : 'end'}
                  fill={WHITE}
                  stroke="var(--color-won)"
                  strokeWidth={5}
                  paintOrder="stroke"
                  fontWeight={600}
                  {...FIGURES}
                >
                  {money(month.revenue)}
                </text>
              );
            }}
          />
        </Area>
      </AreaChart>
    </ChartArea>
  );
}

/** Recharts leaves out a bar with no height, and the 0 above it, unless the bar draws itself. */
const CountBar = (props: BarShapeProps) => <Rectangle {...props} />;

export const DealsWonChart = ({ months }: { months: Month[] }) => (
  <ChartArea
    title="Deals won each month"
    table={{
      headings: ['Month', 'Deals won'],
      rows: months.map((m) => [monthAndYear(m.month), counted(m.count, 'deal')]),
    }}
  >
    <BarChart
      responsive
      style={FILL}
      data={months}
      margin={{ top: 22, right: 4, bottom: 0, left: 4 }}
      barCategoryGap={3}
      ref={named('Deals won each month')}
    >
      <XAxis {...MONTHS} />
      <YAxis hide domain={[0, 'dataMax']} />
      <Tooltip content={Tip} cursor={{ fill: WHITE, fillOpacity: 0.1 }} isAnimationActive={false} />
      <Bar dataKey="count" shape={CountBar} fill={MIST} maxBarSize={28} radius={[4, 4, 0, 0]} isAnimationActive={false}>
        <LabelList position="top" offset={7} fill={WHITE} {...FIGURES} />
      </Bar>
    </BarChart>
  </ChartArea>
);
