import type { Response } from '../../types/http';
import type { IdempotentRequest } from '../../types/idempotent-request';
import type { PostOptions } from '../../types/post-options';
import type { TemplatePayload } from './send-template';

type Base = {
  /** WhatsApp number to send from (`notizy.whatsapp.accounts.list()`). */
  account_id: string;
} & (
  | {
      /** International format, digits only, e.g. `6281234567890`. */
      to: string;
      to_user_id?: never;
    }
  | {
      /**
       * Instead of `to`: the contact's WhatsApp user id (`user_id` of a contact
       * or conversation), for one whose number WhatsApp hides. Sent as it is.
       * Authentication templates need the number.
       */
      to_user_id: string;
      to?: never;
    }
);

type Media = {
  /** Shown in the inbox, and sent when there is no `media_id`. */
  url: string;
  /** From `notizy.media.upload()`: Meta doesn't download the file again. */
  media_id?: string;
};

/** Buttons, a list menu, a link button or a location request. */
export type InteractiveAction =
  /** Up to 3 unique titles (≤ 20 chars); a tap comes back as a text message. */
  | { type: 'button'; buttons: string[] }
  /** Up to 10 rows in all; every section needs a title when there are several. */
  | {
      type: 'list';
      /** The button that opens the menu (≤ 20 chars). */
      button: string;
      sections: {
        title?: string;
        rows: { title: string; description?: string }[];
      }[];
    }
  | { type: 'cta_url'; button: string; url: string }
  /** Asks the contact to share their location (WhatsApp only). */
  | { type: 'location_request' };

export type Interactive = {
  header?:
    | { type: 'text'; text: string }
    | { type: 'image' | 'video' | 'document'; url: string; filename?: string };
  /** ≤ 1024 characters. */
  body: string;
  /** ≤ 60 characters. */
  footer?: string;
  action: InteractiveAction;
};

/**
 * Any message but a template: needs the contact's reply window (24h on
 * WhatsApp, Messenger and Instagram). See `conversations.reply()` for what
 * each channel takes.
 */
export type FreeFormMessage =
  | { type: 'text'; text: { body: string } }
  | { type: 'image'; image: Media & { caption?: string } }
  | { type: 'video'; video: Media & { caption?: string } }
  | { type: 'audio'; audio: Media }
  | {
      type: 'document';
      document: Media & { caption?: string; filename?: string };
    }
  | { type: 'interactive'; interactive: Interactive }
  | {
      type: 'location';
      location: {
        latitude: number;
        longitude: number;
        name?: string;
        address?: string;
      };
    }
  /** Contact cards (1-10). */
  | { type: 'contacts'; contacts: { name: string; phone: string }[] };

/**
 * `template` can be sent any time; every other type only within 24h of the
 * contact's last message to that number (otherwise a 422).
 */
export type SendWhatsAppMessageOptions = Base &
  ({ type: 'template'; template: TemplatePayload } | FreeFormMessage);

export interface SendWhatsAppMessageRequestOptions
  extends PostOptions,
    IdempotentRequest {}

/** Accepted and queued, not delivered yet: follow it with messages.get(). */
export interface QueuedMessage {
  id: string;
  status: 'PENDING';
  account_id: string;
  /** The business side: the number (digits only), Page, widget or bot. */
  from: string;
  to: string;
  created_at: string;
  conversation_id: string;
}

export type SendWhatsAppMessageResponse = Response<QueuedMessage>;
