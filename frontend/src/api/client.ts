import type { Linked } from './types';

export const CANT_REACH = "Can't reach Accountable. Check it's still running, then try again.";

type Details = { status?: number; errors?: Record<string, string>; deals?: Linked[] };

/** A request that didn't work, with a message for the person using the app. */
export class ApiError extends Error {
  /** The HTTP status, or undefined if nothing answered. */
  readonly status: number | undefined;
  /** What's wrong with each field, beside which the form shows it. */
  readonly errors: Record<string, string>;
  /** The deals that stop an organization from being deleted. */
  readonly deals: Linked[];

  constructor(message: string, { status, errors = {}, deals = [] }: Details = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.deals = deals;
  }

  get isGone(): boolean {
    return this.status === 404;
  }
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : CANT_REACH);

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/** Asks the API for something, or gives it something to save. */
export async function request<Reply>(method: Method, path: string, body?: object): Promise<Reply> {
  let reply: Response;
  let content: unknown;
  try {
    reply = await fetch(`/api${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    content = reply.status === 204 ? null : await reply.json();
  } catch {
    // Nothing answered, or Vite answered for a backend that has stopped, which isn't JSON.
    throw new ApiError(CANT_REACH);
  }
  if (reply.ok) return content as Reply;

  const { message, errors, deals } = (content ?? {}) as { message?: string } & Details;
  const fallback = errors ? 'Check the highlighted fields, then save again.' : CANT_REACH;
  throw new ApiError(message ?? fallback, { status: reply.status, errors, deals });
}
