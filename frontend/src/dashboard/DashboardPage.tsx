import { useEffect } from 'react';
import { useDashboard } from '../api/queries';
import type { Dashboard } from '../api/types';
import { DealForm } from '../forms/DealForm';
import { counted, formatDate, money, weekday } from '../lib/format';
import { useToday } from '../lib/today';
import { Button } from '../ui/Button';
import { useDialog } from '../ui/Dialog';
import { Panel } from '../ui/Panel';
import { Empty, Loaded } from '../ui/states';
import { FollowUps } from './FollowUps';
import { FunnelChart } from './FunnelChart';
import { Stat } from './parts';
import { RecentActivity } from './RecentActivity';
import { StageChart } from './StageChart';
import { summary } from './summary';
import { DealsWonChart, RevenueChart } from './WonCharts';

const Hint = ({ children }: { children: string }) => <p className="text-right text-small text-muted">{children}</p>;

function NothingYet() {
  const openDialog = useDialog();
  return (
    <div className="rounded-panel bg-panel">
      <Empty
        action={
          <Button look="main" onPress={() => openDialog((close) => <DealForm close={close} />)}>
            Add deal
          </Button>
        }
      >
        Your revenue, open pipeline, follow-ups and recent activity show here once you add deals and log activities.
      </Empty>
    </div>
  );
}

function Contents({ dashboard }: { dashboard: Dashboard }) {
  const { months, open, stages, funnel, follow_ups, recent } = dashboard;
  const [lastMonth, thisMonth] = months.slice(-2) as [Dashboard['months'][0], Dashboard['months'][0]];
  return (
    <div className="grid h-[calc(100vh-36px)] min-h-[800px] grid-cols-[minmax(0,1fr)_minmax(0,1fr)_364px] grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-3">
      <h1 className="col-span-3 font-serif text-summary leading-tight font-normal">
        {`${weekday(dashboard.today)}, ${formatDate(dashboard.today)}. ${summary(follow_ups.overdue.length, dashboard.late_deals)}`}
      </h1>

      <section
        aria-label="Won"
        className="on-dark col-span-2 grid min-h-0 grid-cols-[176px_minmax(0,1.55fr)_minmax(0,1fr)] gap-[22px] rounded-panel bg-won px-[22px] pt-5 pb-4 text-white"
      >
        <dl className="grid content-evenly">
          <Stat
            isLarge
            name="Revenue won this month"
            value={money(thisMonth.revenue)}
            note={
              <>
                Last month <span className="num">{money(lastMonth.revenue)}</span>
              </>
            }
          />
          <Stat
            isLarge
            name="Deals won this month"
            value={thisMonth.count.toLocaleString('en-US')}
            note={
              <>
                Last month <span className="num">{lastMonth.count.toLocaleString('en-US')}</span>
              </>
            }
          />
        </dl>
        <div className="flex min-h-0 flex-col">
          <h2 className="text-heading">Revenue won</h2>
          <RevenueChart months={months} />
        </div>
        <div className="flex min-h-0 flex-col">
          <h2 className="text-heading">Deals won</h2>
          <DealsWonChart months={months} />
        </div>
      </section>

      <div className="col-start-3 row-span-2 grid min-h-0 grid-rows-[minmax(0,1.42fr)_minmax(0,1fr)] gap-3">
        <FollowUps followUps={follow_ups} />
        <RecentActivity entries={recent} />
      </div>

      <Panel
        title="Open pipeline by stage"
        note={<Hint>Solid part is expected revenue</Hint>}
        className="row-start-3 flex min-h-0 flex-col"
      >
        <dl className="mt-2.5 grid grid-cols-2 gap-3">
          <Stat name="Open pipeline" value={money(open.value)} note={counted(open.count, 'open deal')} />
          <Stat name="Expected revenue" value={money(open.expected)} note="Value times probability" />
        </dl>
        <StageChart stages={stages} />
      </Panel>

      <Panel
        title="Sales funnel"
        note={<Hint>Value that reached each stage</Hint>}
        className="row-start-3 flex min-h-0 flex-col"
      >
        <FunnelChart funnel={funnel} />
      </Panel>
    </div>
  );
}

const hasNothing = ({ recent, funnel, follow_ups }: Dashboard) =>
  recent.length + follow_ups.overdue.length + follow_ups.upcoming.length === 0 && funnel[0]?.value === 0;

export function DashboardPage() {
  const query = useDashboard();
  const today = useToday();
  const { refetch } = query;
  // Its figures depend on the date, so they're loaded again when a new day starts.
  const loadedFor = query.data?.today;
  useEffect(() => {
    if (loadedFor !== undefined && loadedFor !== today) void refetch();
  }, [loadedFor, today, refetch]);

  return (
    <>
      <title>Dashboard · Accountable</title>
      <Loaded query={query}>
        {(dashboard) =>
          hasNothing(dashboard) ? (
            <>
              <h1 className="mb-4 font-serif text-summary leading-tight font-normal">
                {`${weekday(dashboard.today)}, ${formatDate(dashboard.today)}.`}
              </h1>
              <NothingYet />
            </>
          ) : (
            <Contents dashboard={dashboard} />
          )
        }
      </Loaded>
    </>
  );
}
