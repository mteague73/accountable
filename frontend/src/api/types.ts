// What the API sends and takes. The backend's side is in `backend/accountable/routes/`.

export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type Status = 'lead' | 'qualified' | 'customer';
export type ActivityType = 'note' | 'call' | 'email';

/** A linked record, with enough to show it as a link. */
export type Linked = { id: number; name: string };

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  deal_count: number;
  open_pipeline: number;
};

export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  status: Status;
  organization: Linked | null;
};

export type Deal = {
  id: number;
  name: string;
  organization: Linked;
  contact: Linked | null;
  stage: Stage;
  value: number;
  probability: number;
  /** A plain date, such as "2026-12-14". */
  close_date: string;
};

export type Activity = {
  kind: 'activity';
  id: number;
  type: ActivityType;
  description: string;
  /** A moment in time, in UTC. */
  happened_at: string;
  contact: Linked | null;
  deal: Linked | null;
  follow_up_date: string | null;
  follow_up_done: boolean;
};

export type StageChange = {
  kind: 'stage_change';
  id: number;
  from_stage: Stage;
  to_stage: Stage;
  happened_at: string;
  deal: Linked;
};

export type TimelineEntry = Activity | StageChange;

export type OrganizationPage = Organization & { contacts: Contact[]; deals: Deal[]; timeline: TimelineEntry[] };
export type ContactPage = Contact & { deals: Deal[]; timeline: Activity[] };
export type DealPage = Deal & { timeline: TimelineEntry[] };

export type Totals = { count: number; value: number; expected: number };
export type Month = { month: string; revenue: number; count: number };
export type FunnelStep = { stage: Stage; value: number; percent: number };

export type Dashboard = {
  today: string;
  late_deals: number;
  months: Month[];
  open: Totals;
  stages: (Totals & { stage: Stage })[];
  funnel: FunnelStep[];
  follow_ups: { overdue: Activity[]; upcoming: Activity[] };
  recent: TimelineEntry[];
};

export type OrganizationFields = Pick<Organization, 'name' | 'website' | 'industry' | 'notes'>;
export type ContactFields = Pick<Contact, 'name' | 'email' | 'phone' | 'job_title' | 'status'> & {
  organization_id: number | null;
};
export type DealFields = Pick<Deal, 'name' | 'stage' | 'value' | 'probability' | 'close_date'> & {
  organization_id: number;
  contact_id: number | null;
};
export type ActivityFields = Pick<
  Activity,
  'type' | 'description' | 'happened_at' | 'follow_up_date' | 'follow_up_done'
> & { contact_id: number | null; deal_id: number | null };

export type OrganizationDeletePreview = { name: string; contacts: number; deals: Linked[] };
export type ContactDeletePreview = { name: string; deals: number; activities_deleted: number; activities_kept: number };
export type DealDeletePreview = {
  name: string;
  stage_changes: number;
  activities_deleted: number;
  activities_kept: number;
};
