import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from './client';
import type {
  Activity,
  ActivityFields,
  Contact,
  ContactDeletePreview,
  ContactFields,
  ContactPage,
  Dashboard,
  Deal,
  DealDeletePreview,
  DealFields,
  DealPage,
  Organization,
  OrganizationDeletePreview,
  OrganizationFields,
  OrganizationPage,
} from './types';

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      // "always" because everything is on this computer. Otherwise, with the internet off, it would wait.
      queries: { networkMode: 'always', retry: false },
      mutations: { networkMode: 'always', retry: false },
    },
  });

/** Where the list of deals is kept. The Deals table and the pipeline share it. */
export const DEALS_KEY = ['deals'];

const useList = <Row>(kind: string) =>
  useQuery({ queryKey: [kind], queryFn: () => request<Row[]>('GET', `/${kind}`) });
const usePage = <Page>(kind: string, id: number) =>
  useQuery({ queryKey: [kind, id], queryFn: () => request<Page>('GET', `/${kind}/${id}`) });
const usePreview = <Preview>(kind: string, id: number) =>
  useQuery({
    queryKey: [kind, id, 'delete-preview'],
    queryFn: () => request<Preview>('GET', `/${kind}/${id}/delete-preview`),
    // Always worked out afresh, because the person is about to rely on it.
    gcTime: 0,
  });

export const useOrganizations = () => useList<Organization>('organizations');
export const useContacts = () => useList<Contact>('contacts');
export const useDeals = () => useList<Deal>('deals');
export const useOrganization = (id: number) => usePage<OrganizationPage>('organizations', id);
export const useContact = (id: number) => usePage<ContactPage>('contacts', id);
export const useDeal = (id: number) => usePage<DealPage>('deals', id);
export const useOrganizationDeletePreview = (id: number) => usePreview<OrganizationDeletePreview>('organizations', id);
export const useContactDeletePreview = (id: number) => usePreview<ContactDeletePreview>('contacts', id);
export const useDealDeletePreview = (id: number) => usePreview<DealDeletePreview>('deals', id);
export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => request<Dashboard>('GET', '/dashboard') });

/**
 * Saves something, then marks all the loaded data out of date, so what's on screen reloads. That's
 * simpler than working out what each change affects, and quick because the data is on this computer.
 */
function useSave<Input, Reply>(save: (input: Input) => Promise<Reply>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: save, onSuccess: () => void client.invalidateQueries() });
}

/** Adds a record, or changes the one whose id is given. */
const useSaveRecord = <Fields extends object, Row>(kind: string) =>
  useSave(({ id, fields }: { id?: number; fields: Partial<Fields> }) =>
    id === undefined
      ? request<Row>('POST', `/${kind}`, fields)
      : request<Row>('PATCH', `/${kind}/${id}`, fields),
  );

export const useSaveOrganization = () => useSaveRecord<OrganizationFields, Organization>('organizations');
export const useSaveContact = () => useSaveRecord<ContactFields, Contact>('contacts');
export const useSaveDeal = () => useSaveRecord<DealFields, Deal>('deals');
export const useSaveActivity = () => useSaveRecord<ActivityFields, Activity>('activities');

export type RecordKind = 'organizations' | 'contacts' | 'deals' | 'activities';

/** Deletes a record, and forgets its page, so that nothing tries to load it again. */
export function useDelete(kind: RecordKind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request<null>('DELETE', `/${kind}/${id}`),
    onSuccess: (_reply, id) => {
      client.removeQueries({ queryKey: [kind, id] });
      void client.invalidateQueries();
    },
  });
}

