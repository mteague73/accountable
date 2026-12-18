import { Bar, BarChart, Tooltip, usePlotArea, XAxis, YAxis, type BarShapeProps } from 'recharts';
import type { Stage, Totals } from '../api/types';
import { counted, money } from '../lib/format';
import { STAGE_NAMES } from '../lib/stages';
import { ChartArea, FIGURES, named, tipFor } from './parts';

type Row = Totals & { stage: Stage };

const Tip = tipFor<Row>(({ stage, count, value, expected }) => ({
  title: `${STAGE_NAMES[stage]}, ${counted(count, 'deal')}`,
  rows: [
    ['Total value', money(value)],
    ['Expected revenue', money(expected)],
  ],
}));

const VALUES_WIDTH = 82;
const BAR_HEIGHT = 24;

/**
 * The stage names. Recharts gives each row an equal share of the height, which leaves half a gap above
 * the first row and below the last. Padding the axis by half a gap makes every gap the same, as in the
 * mockup.
 */
function StageNames({ rows }: { rows: number }) {
  const height = usePlotArea()?.height ?? 0;
  const halfGap = Math.max(0, (height - rows * BAR_HEIGHT) / (rows + 1) / 2);
  return (
    <YAxis
      type="category"
      dataKey="stage"
      width={98}
      padding={{ top: halfGap, bottom: halfGap }}
      tickLine={false}
      axisLine={false}
      interval={0}
      tick={({ y, payload }) => (
        <text x={0} y={y} dy="0.35em" fill="var(--color-ink)" fontSize={14}>
          {STAGE_NAMES[payload.value as Stage]}
        </text>
      )}
    />
  );
}

/** The stage's total value as a pale bar, with its expected revenue as the solid part. */
function ValueBar({ x, y, width, height, payload, background, isActive }: BarShapeProps) {
  const { stage, value, expected } = payload as Row;
  const color = `var(--color-${stage})`;
  const right = (background?.x ?? x) + (background?.width ?? width) + VALUES_WIDTH;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={5} fill={color} fillOpacity={isActive ? 0.45 : 0.3} />
      <rect x={x} y={y} width={value > 0 ? (width * expected) / value : 0} height={height} rx={5} fill={color} />
      <text x={right} y={y + height / 2} dy="0.35em" textAnchor="end" fill="var(--color-ink)" {...FIGURES}>
        {money(value)}
      </text>
    </g>
  );
}

export const StageChart = ({ stages }: { stages: Row[] }) => (
  <ChartArea
    title="Open pipeline by stage"
    isInRows
    table={{
      headings: ['Stage', 'Deals', 'Total value', 'Expected revenue'],
      rows: stages.map((row) => [STAGE_NAMES[row.stage], String(row.count), money(row.value), money(row.expected)]),
    }}
  >
    <BarChart
      responsive
      layout="vertical"
      style={{ width: '100%', height: '100%' }}
      data={stages}
      margin={{ top: 0, right: VALUES_WIDTH, bottom: 0, left: 0 }}
      ref={named('Open pipeline by stage')}
    >
      <XAxis type="number" hide domain={[0, 'dataMax']} />
      <StageNames rows={stages.length} />
      <Tooltip content={Tip} cursor={{ fill: 'var(--color-page)', stroke: 'none' }} isAnimationActive={false} />
      <Bar dataKey="value" barSize={BAR_HEIGHT} shape={ValueBar} activeBar={ValueBar} isAnimationActive={false} />
    </BarChart>
  </ChartArea>
);
