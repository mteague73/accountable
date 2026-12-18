import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FunnelStep, Month } from '../api/types';
import { show } from '../testing/app';
import { FunnelChart } from './FunnelChart';
import { StageChart } from './StageChart';
import { DealsWonChart, RevenueChart } from './WonCharts';

/** The 12 months of 2026, with nothing won apart from what's given, such as { 11: [92000, 3] }. */
const months = (won: Record<number, [revenue: number, count: number]>): Month[] =>
  Array.from({ length: 12 }, (_, index) => {
    const [revenue, count] = won[index + 1] ?? [0, 0];
    return { month: `2026-${String(index + 1).padStart(2, '0')}`, revenue, count };
  });

const FUNNEL: FunnelStep[] = [
  { stage: 'new', value: 1265700, percent: 100 },
  { stage: 'qualified', value: 1181200, percent: 93 },
  { stage: 'proposal', value: 1021800, percent: 81 },
  { stage: 'negotiation', value: 797500, percent: 63 },
  { stage: 'won', value: 0, percent: 0 },
];

let chartWidth: number;

beforeEach(() => {
  chartWidth = 900;
  // jsdom gives everything no size and can't watch for changes to it, and the charts draw nothing without both.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => chartWidth);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const chart = (name: string) =>
  screen.getByRole('application', { name: `${name}. Use the arrow keys to hear each figure.` });

/** The rows of a chart's text table, headings first. */
const table = (name: string) =>
  within(screen.getByRole('table', { name }))
    .getAllByRole('row')
    .map((row) => [...row.children].map((cell) => cell.textContent));

const at = (element: Element, attribute: string) => Number(element.getAttribute(attribute));

describe('the revenue won chart', () => {
  const NAME = 'Revenue won each month';
  const drawn = () => within(chart(NAME));
  /** A month's dot, counting from 1 for January. */
  const dot = (month: number) => chart(NAME).querySelectorAll('circle')[month - 1]!;

  it('writes the amounts of only the best month and the latest', () => {
    show(<RevenueChart months={months({ 3: [120000, 4], 11: [92000, 3], 12: [61000, 1] })} />);
    expect(drawn().getByText('$120,000')).toBeTruthy();
    expect(drawn().getByText('$61,000')).toBeTruthy();
    expect(drawn().queryByText('$92,000')).toBeNull();
  });

  it('writes one amount when the latest month is the best', () => {
    show(<RevenueChart months={months({ 3: [40000, 1], 12: [61000, 1] })} />);
    expect(
      drawn()
        .getAllByText(/^\$[\d,]+$/)
        .map((amount) => amount.textContent),
    ).toEqual(['$0', '$61,000']);
  });

  it('calls no month the best when nothing was won', () => {
    show(<RevenueChart months={months({})} />);
    // One is on the axis and the other is beside the latest month.
    expect(drawn().getAllByText('$0')).toHaveLength(2);
  });

  it("puts the latest amount under its dot when the best month's is just beside it", () => {
    show(<RevenueChart months={months({ 11: [92000, 3], 12: [61000, 1] })} />);
    expect(at(drawn().getByText('$92,000'), 'y')).toBeLessThan(at(dot(11), 'cy'));
    expect(at(drawn().getByText('$61,000'), 'y')).toBeGreaterThan(at(dot(12), 'cy'));
  });

  it('puts the latest amount above its dot when the best month was long before', () => {
    show(<RevenueChart months={months({ 3: [92000, 3], 12: [61000, 1] })} />);
    expect(at(drawn().getByText('$61,000'), 'y')).toBeLessThan(at(dot(12), 'cy'));
  });

  it("starts an early month's amount at its dot, so it isn't cut off at the edge", () => {
    show(<RevenueChart months={months({ 1: [92000, 3], 12: [61000, 1] })} />);
    const early = drawn().getByText('$92,000');
    expect(early.getAttribute('text-anchor')).toBe('start');
    expect(at(early, 'x')).toBeGreaterThan(at(dot(1), 'cx'));
    const latest = drawn().getByText('$61,000');
    expect(latest.getAttribute('text-anchor')).toBe('end');
    expect(at(latest, 'x')).toBeLessThan(at(dot(12), 'cx'));
  });

  it('shortens the money beside the chart', () => {
    show(<RevenueChart months={months({ 3: [120000, 4] })} />);
    const amounts = ['$30K', '$60K', '$90K', '$120K'];
    expect(amounts.filter((amount) => drawn().queryByText(amount))).toEqual(amounts);
  });

  it('gives every month in a table, with $0 where nothing was won', () => {
    show(<RevenueChart months={months({ 11: [92000, 3], 12: [61000, 1] })} />);
    const rows = table(NAME);
    expect(rows).toHaveLength(13);
    expect(rows.slice(0, 2)).toEqual([
      ['Month', 'Revenue won'],
      ['Jan 2026', '$0'],
    ]);
    expect(rows.slice(-2)).toEqual([
      ['Nov 2026', '$92,000'],
      ['Dec 2026', '$61,000'],
    ]);
  });
});

describe('the deals won chart', () => {
  const NAME = 'Deals won each month';

  it('writes the number of deals won over its month', () => {
    show(<DealsWonChart months={months({ 11: [92000, 3], 12: [61000, 1] })} />);
    const written = (text: string) => within(chart(NAME)).getByText(text).closest('text')!;
    expect(at(written('3'), 'x')).toBeCloseTo(at(written('Nov'), 'x'), 0);
    expect(at(written('1'), 'x')).toBeCloseTo(at(written('Dec'), 'x'), 0);
    // The bar for three deals is taller than the bar for one.
    expect(at(written('3'), 'y')).toBeLessThan(at(written('1'), 'y'));
  });

  it('writes 0 over a month with nothing won', () => {
    show(<DealsWonChart months={months({ 11: [92000, 3], 12: [61000, 1] })} />);
    expect(within(chart(NAME)).getAllByText('0')).toHaveLength(10);
  });

  it('gives every month in a table, with one deal in the singular', () => {
    show(<DealsWonChart months={months({ 11: [92000, 3], 12: [61000, 1] })} />);
    expect(table(NAME)).toHaveLength(13);
    expect(table(NAME).slice(-3)).toEqual([
      ['Oct 2026', '0 deals'],
      ['Nov 2026', '3 deals'],
      ['Dec 2026', '1 deal'],
    ]);
  });
});

describe('the open pipeline chart', () => {
  const NAME = 'Open pipeline by stage';
  const STAGES = [
    { stage: 'new' as const, count: 5, value: 200000, expected: 20000 },
    { stage: 'qualified' as const, count: 1, value: 100000, expected: 25000 },
    { stage: 'proposal' as const, count: 0, value: 0, expected: 0 },
  ];
  /** The widths of a stage's whole bar and of its solid part, found by the amount beside them. */
  const widths = (amount: string) =>
    [...within(chart(NAME)).getByText(amount).parentElement!.querySelectorAll('rect')].map((bar) => at(bar, 'width'));

  it("draws each stage's bar to scale, with its expected revenue as the solid part", () => {
    show(<StageChart stages={STAGES} />);
    const [largest, largestSolid] = widths('$200,000');
    const [half, halfSolid] = widths('$100,000');
    expect(half! / largest!).toBeCloseTo(0.5);
    expect(largestSolid! / largest!).toBeCloseTo(0.1);
    expect(halfSolid! / half!).toBeCloseTo(0.25);
  });

  it('draws no bar for a stage with no deals, and still names it', () => {
    show(<StageChart stages={STAGES} />);
    expect(within(chart(NAME)).getByText('Proposal')).toBeTruthy();
    expect(widths('$0')).toEqual([0, 0]);
  });

  it('gives the deals, total value and expected revenue of each stage in a table', () => {
    show(<StageChart stages={STAGES} />);
    expect(table(NAME)).toEqual([
      ['Stage', 'Deals', 'Total value', 'Expected revenue'],
      ['New', '5', '$200,000', '$20,000'],
      ['Qualified', '1', '$100,000', '$25,000'],
      ['Proposal', '0', '$0', '$0'],
    ]);
  });
});

describe('the sales funnel', () => {
  const NAME = 'Sales funnel';
  const drawn = () => within(chart(NAME));

  it('writes the value and percentage of each step, even one that nothing has reached', () => {
    show(<FunnelChart funnel={FUNNEL} />);
    const written = ['$1,265,700', '100%', '$1,181,200', '93%', '$797,500', '63%', '$0', '0%'];
    expect(written.filter((text) => drawn().queryByText(text))).toEqual(written);
  });

  it('shortens the values that are wider than their step, and keeps them exact in the table', () => {
    chartWidth = 350;
    show(<FunnelChart funnel={FUNNEL} />);
    const short = ['$1.27M', '$1.18M', '$1.02M'];
    expect(short.filter((text) => drawn().queryByText(text))).toEqual(short);
    // A shorter amount still fits.
    expect(drawn().getByText('$797,500')).toBeTruthy();
    expect(table(NAME)).toEqual([
      ['Stage', 'Value that reached it', 'Percentage of the first stage'],
      ['New', '$1,265,700', '100%'],
      ['Qualified', '$1,181,200', '93%'],
      ['Proposal', '$1,021,800', '81%'],
      ['Negotiation', '$797,500', '63%'],
      ['Won', '$0', '0%'],
    ]);
  });
});

describe('reaching a chart with the keyboard', () => {
  /** What's announced, which is nothing while the figures are hidden. */
  const said = () => screen.queryByRole('status')?.textContent ?? '';

  it("says a month's exact figures, and the right arrow goes to the next", async () => {
    const { user } = show(<RevenueChart months={months({ 1: [28500, 1], 2: [1250, 2] })} />);
    expect(said()).toBe('');
    await user.tab();
    expect(document.activeElement).toBe(chart('Revenue won each month'));
    expect(said()).toBe('Jan 2026Revenue won $28,500Deals won 1');
    await user.keyboard('{ArrowRight}');
    expect(said()).toBe('Feb 2026Revenue won $1,250Deals won 2');
    await user.keyboard('{ArrowLeft}');
    expect(said()).toBe('Jan 2026Revenue won $28,500Deals won 1');
  });

  it('says nothing once the chart is left', async () => {
    const { user } = show(<DealsWonChart months={months({ 1: [28500, 1] })} />);
    await user.tab();
    expect(said()).toBe('Jan 2026Revenue won $28,500Deals won 1');
    act(() => chart('Deals won each month').blur());
    expect(said()).toBe('');
  });

  it("says a stage's deals, value and expected revenue", async () => {
    const { user } = show(<StageChart stages={[{ stage: 'new', count: 1, value: 76000, expected: 7600 }]} />);
    await user.tab();
    expect(said()).toBe('New, 1 dealTotal value $76,000Expected revenue $7,600');
  });

  it('says what reached a step of the funnel', async () => {
    const { user } = show(<FunnelChart funnel={FUNNEL} />);
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(said()).toBe('Reached QualifiedValue $1,181,200Of the first stage 93%');
  });
});
