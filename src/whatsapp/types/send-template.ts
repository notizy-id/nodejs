import type { Response } from '../../types/http';
import type { IdempotentRequest } from '../../types/idempotent-request';
import type { PostOptions } from '../../types/post-options';
import type { QueuedMessage } from './send-message';

/**
 * One value per template variable: `{ '1': 'John' }` for {{1}},
 * `{ name: 'John' }` for {{name}}. An array in variable order also works.
 */
export type TemplateValues = Record<string, string> | string[];

type HeaderText = {
  type: 'text';
  values?: TemplateValues;
};
type HeaderImage = {
  type: 'image';
  url: string;
};
type HeaderVideo = {
  type: 'video';
  url: string;
};
type HeaderDocument = {
  type: 'document';
  url: string;
  filename?: string;
};
type HeaderLocation = {
  type: 'location';
  url: string;
};

type Header =
  | HeaderText
  | HeaderImage
  | HeaderVideo
  | HeaderDocument
  | HeaderLocation;

type Button = {
  /** Quick reply payload. */
  payload?: string;
  /** Dynamic URL suffix. */
  url?: string;
  /** Copy-code (coupon) button, max 15 characters. */
  coupon_code?: string;
};

type CarouselCard = {
  header?: { type: 'image' | 'video'; url: string };
  body?: TemplateValues;
  buttons?: Button[];
};

export type TemplatePayload = {
  name: string;
  language: string;
  header?: Header;
  /** Body variables, e.g. `{ '1': 'John', '2': '#1234' }`. */
  body?: TemplateValues;
  buttons?: Array<Button>;
  cards?: CarouselCard[];
};

export interface SendWhatsAppTemplateMessageOptions {
  account_id: string;
  to: string;
  template: TemplatePayload;
}

export interface SendWhatsAppTemplateMessageRequestOptions
  extends PostOptions,
    IdempotentRequest {}

export type SendWhatsAppTemplateMessageResponseSuccess = QueuedMessage;

export type SendWhatsAppTemplateMessageResponse =
  Response<SendWhatsAppTemplateMessageResponseSuccess>;
