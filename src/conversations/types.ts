import type { Message } from '../messages/types';
import type { CursorOptions, CursorPage } from '../types/cursor-page';
import type { Response } from '../types/http';

/**
 * UNASSIGNED: with the AI, or waiting in the queue for a person
 * (`ai_enabled` false). ASSIGNED: with `assigned_to`. RESOLVED: closed; a new
 * message from the contact reopens it.
 */
export type ConversationStatus = 'UNASSIGNED' | 'ASSIGNED' | 'RESOLVED';

export interface Member {
  id: string;
  name: string | null;
  email: string;
}

export interface Conversation {
  id: string;
  channel: Message['channel'];
  account_id: string;
  contact: {
    /** The saved contact (`contacts.get()`), if any. */
    id: string | null;
    name: string | null;
    /**
     * `from` of their messages: WhatsApp phone (or their user id while
     * WhatsApp hides the number), PSID / IGSID, chat id or session.
     */
    address: string | null;
    /** WhatsApp: their number, digits only; null while WhatsApp hides it and on other channels. */
    phone: string | null;
    /** WhatsApp's id for them (opaque, store it as it is); null until known and on other channels. */
    user_id: string | null;
    /** WhatsApp or Telegram username, without the @. */
    username: string | null;
  };
  status: ConversationStatus;
  /** The AI agent answers. */
  ai_enabled: boolean;
  assigned_to: Member | null;
  /** Messages are still saved; no AI, notification or follow-up. */
  blocked: boolean;
  created_at: string;
  assigned_at: string | null;
  resolved_at: string | null;
}

export type ListConversationsOptions = CursorOptions & {
  account_id?: string;
  contact_id?: string;
  status?: ConversationStatus;
};

export type ListConversationsResponse = Response<CursorPage<Conversation>>;
export type ConversationResponse = Response<Conversation>;
export type ListAgentsResponse = Response<{ data: Member[] }>;
