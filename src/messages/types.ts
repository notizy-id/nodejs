import type { CursorOptions, CursorPage } from '../types/cursor-page';
import type { Response } from '../types/http';

export type MessageStatus =
  | 'PENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED'
  /**
   * Meta did not answer: the message may or may not have been sent. Not
   * retried; settles when Meta reports a status.
   */
  | 'UNKNOWN';

/** Who sent an outbound message. */
export type SentBy =
  | { type: 'api_key'; id: string }
  /** `id` is null for messages sent before it was recorded. */
  | { type: 'user'; id: string | null; name: string | null }
  | { type: 'broadcast'; id: string }
  | { type: 'ai' }
  /** Sent from the WhatsApp Business app. */
  | { type: 'business_app' };

export interface Message {
  id: string;
  channel: 'whatsapp' | 'messenger' | 'instagram' | 'webchat' | 'telegram';
  direction: 'outbound' | 'inbound';
  /** null for inbound messages. */
  status: MessageStatus | null;
  type: string;
  text?: string;
  media_url?: string;
  /** The account: WhatsApp number, Page, Instagram account, widget or bot. */
  account_id: string;
  /**
   * The business side for outbound, the contact for inbound. WhatsApp: phone
   * number, digits only, or the contact's user id while WhatsApp hides their
   * number (anything that is not digits only). Messenger / Instagram: Page / IG account id, or the
   * contact's PSID / IGSID. Webchat: widget key (`wc_…`), or visitor session
   * id (`s_…`). Telegram: bot key (`tg_…`), or the contact's chat id.
   */
  from: string;
  /** Same format as `from`, the other side. */
  to: string;
  /** Outbound only. */
  sent_by?: SentBy;
  conversation_id: string;
  created_at: string;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
  failed_at?: string;
  error?: { code: string | null; message: string | null };
}

export type ListMessagesOptions = CursorOptions & {
  conversation_id?: string;
  status?: MessageStatus;
  direction?: 'inbound' | 'outbound';
  /** ISO 8601, inclusive. */
  since?: string;
  /** ISO 8601, exclusive. */
  until?: string;
};

export type ListMessagesResponse = Response<CursorPage<Message>>;
export type GetMessageResponse = Response<Message>;
