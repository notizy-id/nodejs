import type { Response } from '../../types/http';

export interface Template {
  id: string;
  name: string;
  language: string;
  /** PENDING (in review), APPROVED, REJECTED, PAUSED, DISABLED… */
  status: string;
  rejection_reason: string | null;
  /** GREEN, YELLOW, RED or UNKNOWN. */
  quality_score: string | null;
  category: string;
  header?: { format: string; text?: string; variables: number };
  /** `variables` = how many values `template.body` needs. */
  body?: { text: string; variables: number };
  footer?: string;
  buttons?: { type: string; text: string; url?: string; variables: number }[];
  /** Carousel: number of cards. */
  cards?: number;
  /**
   * Ids for broadcasts: text ones go in `variables`, media (header_media)
   * in `global_variables`.
   */
  broadcast_variables: { id: string; type: string }[];
}

export interface ListTemplatesOptions {
  account_id: string;
  /** Default `['APPROVED']`. */
  status?: TemplateStatus[];
}

export type TemplateStatus =
  | 'APPROVED'
  | 'PENDING'
  | 'SUBMITTED'
  | 'REJECTED'
  | 'PAUSED'
  | 'DISABLED';

/** Variable → example value for Meta's review: `{ '1': 'Budi' }` or `{ name: 'Budi' }`. */
type Examples = Record<string, string>;

export type TemplateButtonInput =
  | { type: 'QUICK_REPLY'; text: string }
  /** `url` may end in {{1}}; `example` is its value for the review. */
  | { type: 'URL'; text: string; url: string; example?: string }
  | { type: 'PHONE_NUMBER'; text: string; phone_number: string }
  /** Coupon code button; `example` is a sample code. */
  | { type: 'COPY_CODE'; example: string }
  /** Authentication only. */
  | { type: 'OTP'; text: string; otp_type?: 'COPY_CODE' };

export interface TemplateContentInput {
  category: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';
  /** POSITIONAL ({{1}}, the default) or NAMED ({{name}}). */
  parameter_format?: 'POSITIONAL' | 'NAMED';
  header?: {
    format: 'NONE' | 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
    text?: string;
    examples?: Examples;
    /** Media headers: from `templates.uploadExample()`. */
    example_url?: string;
  };
  /** Required, except on AUTHENTICATION (Meta writes it). */
  body?: {
    text: string;
    examples?: Examples;
    /** Authentication only (default true). */
    add_security_recommendation?: boolean;
  };
  footer?: {
    text?: string;
    /** Authentication only: 1-90, null = no expiry line. */
    code_expiration_minutes?: number | null;
  };
  buttons?: TemplateButtonInput[];
  /** Ask the customer to allow calls (not on AUTHENTICATION). */
  call_permission?: boolean;
}

export interface CreateTemplateOptions extends TemplateContentInput {
  /** Created in this number's WhatsApp Business Account. */
  account_id: string;
  /** Lowercase letters, digits and underscores. */
  name: string;
  language: string;
}

export interface TemplateExample {
  /** Pass as `header.example_url`. */
  example_url: string;
  format: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
}

export type TemplateResponse = Response<Template>;

export type ListTemplatesResponse = Response<{ data: Template[] }>;

export interface WhatsappAccount {
  /** Use as `account_id`. */
  id: string;
  phone_number_id: string;
  display_phone_number: string;
  display_name: string | null;
  quality_rating: string | null;
  status: string | null;
  name_status: string | null;
  messaging_limit_tier: string | null;
}

export type ListAccountsResponse = Response<{ data: WhatsappAccount[] }>;
