import type { Broadcast } from '../broadcasts/types';
import type { Contact } from '../contacts/types';
import type { Conversation, Member } from '../conversations/types';
import type { Notizy } from '../core/notizy';
import type { Message } from '../messages/types';
import type { Response } from '../types/http';

/** A WhatsApp call, as `call.started` / `call.ended` send it. */
export interface Call {
  id: string;
  account_id: string;
  conversation_id: string | null;
  direction: 'inbound' | 'outbound';
  /** RINGING at `call.started`; ENDED or FAILED (never connected) at `call.ended`. */
  status: 'RINGING' | 'AI' | 'WAITING_AGENT' | 'AGENT' | 'ENDED' | 'FAILED';
  contact: { phone: string; name: string | null };
  /** Who picked up, or who dialed an outbound call. */
  agent: Member | null;
  created_at: string;
  answered_at: string | null;
  agent_answered_at: string | null;
  ended_at: string | null;
  /** caller_hangup, ai_hangup, agent_hangup, no_agent, max_duration, lost, rejected, no_answer */
  end_reason: string | null;
  ai_seconds: number | null;
  human_seconds: number | null;
}

type EventBase = {
  /** Delivery id; the same across retries of one delivery. */
  id: string;
  created_at: string;
};

/** Body of a Notizy webhook request, discriminated by `event`. */
export type NotizyWebhookEvent = EventBase &
  (
    | {
        event:
          | 'message.received'
          | 'message.sent'
          | 'message.delivered'
          | 'message.read'
          | 'message.failed';
        data: Message;
      }
    | { event: 'broadcast.completed'; data: Broadcast }
    | {
        event:
          | 'conversation.assigned'
          | 'conversation.unassigned'
          | 'conversation.ai_enabled'
          | 'conversation.ai_disabled'
          | 'conversation.resolved'
          | 'conversation.reopened';
        /** Same JSON as `conversations.get()`, after the change. */
        data: Conversation;
      }
    | { event: 'contact.created' | 'contact.updated'; data: Contact }
    /** The contact as it was before it was deleted. */
    | { event: 'contact.deleted'; data: Contact & { deleted: true } }
    | { event: 'call.started' | 'call.ended'; data: Call }
    | { event: 'webhook.test'; data: { message: string } }
  );

export class WebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookVerificationError';
  }
}

export interface VerifyWebhookOptions {
  /** The raw request body, exactly as received (not re-serialized JSON). */
  payload: string;
  /** The `X-Notizy-Signature` header. */
  signature: string | null | undefined;
  /** The endpoint's signing secret (`whsec_…`). */
  secret: string;
  /** Reject events signed longer ago than this (default 300; 0 = off). */
  toleranceSeconds?: number;
}

const hex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

// constant time: don't leak how many leading characters matched
const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

/**
 * Checks `X-Notizy-Signature` (`t=<unix>,v1=<HMAC-SHA256 of "<t>.<body>">`)
 * and returns the parsed event. Throws WebhookVerificationError otherwise.
 * Uses Web Crypto, so it runs on Node 20+, Bun, Deno and edge runtimes.
 */
export async function verifyWebhook(
  options: VerifyWebhookOptions,
): Promise<NotizyWebhookEvent> {
  const parts = Object.fromEntries(
    (options.signature ?? '').split(',').map((part) => {
      const i = part.indexOf('=');
      return [part.slice(0, i).trim(), part.slice(i + 1).trim()];
    }),
  );
  const timestamp = Number(parts.t);
  if (!parts.t || !parts.v1 || !Number.isInteger(timestamp)) {
    throw new WebhookVerificationError('Missing or malformed signature header');
  }

  const tolerance = options.toleranceSeconds ?? 300;
  if (tolerance > 0 && Math.abs(Date.now() / 1000 - timestamp) > tolerance) {
    throw new WebhookVerificationError('Signature timestamp is too old');
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(options.secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const expected = hex(
    await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(`${parts.t}.${options.payload}`),
    ),
  );
  if (!safeEqual(expected, parts.v1)) {
    throw new WebhookVerificationError('Signature does not match');
  }

  return JSON.parse(options.payload) as NotizyWebhookEvent;
}

/** Events an endpoint can subscribe to (`webhook.test` is sent on request). */
export type WebhookEventName = Exclude<
  NotizyWebhookEvent['event'],
  'webhook.test'
>;

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: WebhookEventName[];
  active: boolean;
  /** Signing secret: pass to `verifyWebhook`. */
  secret: string;
  created_at: string;
}

export interface WebhookEndpointInput {
  /** Public http(s) URL; private and local addresses are refused. */
  url: string;
  events: WebhookEventName[];
  active?: boolean;
}

export interface WebhookDelivery {
  id: string;
  event: string;
  attempts: number;
  status_code: number | null;
  last_error: string | null;
  created_at: string;
  delivered_at: string | null;
  /** Every retry used up. */
  failed_at: string | null;
}

export type WebhookEndpointResponse = Response<WebhookEndpoint>;
export type QueuedDeliveryResponse = Response<{ delivery_id: string }>;

const endpointPath = (id: string) => `/v1/webhooks/${encodeURIComponent(id)}`;

export class Webhooks {
  constructor(private readonly notizy: Notizy) {}

  /** See {@link verifyWebhook}. */
  verify(options: VerifyWebhookOptions): Promise<NotizyWebhookEvent> {
    return verifyWebhook(options);
  }

  async list(): Promise<Response<{ data: WebhookEndpoint[] }>> {
    return this.notizy.get<{ data: WebhookEndpoint[] }>('/v1/webhooks');
  }

  async get(id: string): Promise<WebhookEndpointResponse> {
    return this.notizy.get<WebhookEndpoint>(endpointPath(id));
  }

  /** The response carries the signing `secret`. */
  async create(input: WebhookEndpointInput): Promise<WebhookEndpointResponse> {
    return this.notizy.post<WebhookEndpoint>('/v1/webhooks', input);
  }

  /** Changes only the fields sent; `events` replaces the list. */
  async update(
    id: string,
    changes: Partial<WebhookEndpointInput>,
  ): Promise<WebhookEndpointResponse> {
    return this.notizy.patch<WebhookEndpoint>(endpointPath(id), changes);
  }

  async remove(id: string): Promise<Response<{ id: string; deleted: true }>> {
    return this.notizy.delete<{ id: string; deleted: true }>(endpointPath(id));
  }

  /** New signing secret; the old one stops working at once. */
  async rotateSecret(id: string): Promise<WebhookEndpointResponse> {
    return this.notizy.post<WebhookEndpoint>(
      `${endpointPath(id)}/rotate-secret`,
    );
  }

  /** Sends a `webhook.test` event to the endpoint. */
  async test(id: string): Promise<QueuedDeliveryResponse> {
    return this.notizy.post<{ delivery_id: string }>(
      `${endpointPath(id)}/test`,
    );
  }

  /** Recent deliveries, newest first (max 100). */
  async deliveries(
    id: string,
    options: { limit?: number } = {},
  ): Promise<Response<{ data: WebhookDelivery[] }>> {
    return this.notizy.get<{ data: WebhookDelivery[] }>(
      `${endpointPath(id)}/deliveries`,
      { query: options },
    );
  }

  /** Sends a delivery's payload again, as a new delivery. */
  async redeliver(deliveryId: string): Promise<QueuedDeliveryResponse> {
    return this.notizy.post<{ delivery_id: string }>(
      `/v1/webhooks/deliveries/${encodeURIComponent(deliveryId)}/redeliver`,
    );
  }
}
