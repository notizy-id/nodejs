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
   * Ids for broadcasts: text ones go in `variables`; the rest in
   * `global_variables`: `header_media` (URL), `header_location`
   * ("lat,lng" or JSON) and `offer_expiration` (Unix ms, ISO date or
   * "+<minutes>m" after each message is sent).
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
  /** "Call on WhatsApp": the customer calls the number. Max 20 characters. */
  | { type: 'VOICE_CALL'; text: string }
  /** Authentication only. */
  | {
      type: 'OTP';
      /** COPY_CODE (default), ONE_TAP (Android autofill) or ZERO_TAP (Android, no tap). */
      otp_type?: OtpType;
      /** Copy-code label (also the fallback of ONE_TAP / ZERO_TAP). */
      text?: string;
      /** ONE_TAP / ZERO_TAP: the autofill button label. */
      autofill_text?: string;
      /** ONE_TAP / ZERO_TAP: Android apps that receive the code (1-5). */
      supported_apps?: OtpSupportedApp[];
      /** ZERO_TAP: you accept WhatsApp's zero-tap terms. */
      zero_tap_terms_accepted?: boolean;
    };

export type OtpType = 'COPY_CODE' | 'ONE_TAP' | 'ZERO_TAP';

export interface OtpSupportedApp {
  /** e.g. com.example.app */
  package_name: string;
  /** The app signing key hash, 11 characters. */
  signature_hash: string;
}

/** Carousel buttons: 1-2 per card, the same types on every card. */
export type CarouselButtonInput = Extract<
  TemplateButtonInput,
  { type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER' }
>;

export interface TemplateContentInput {
  category: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';
  /** POSITIONAL ({{1}}, the default) or NAMED ({{name}}). */
  parameter_format?: 'POSITIONAL' | 'NAMED';
  header?: {
    /** LOCATION: the place is set per message (`header.type: 'location'`). */
    format: 'NONE' | 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOCATION';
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
  /**
   * Authentication only: seconds WhatsApp keeps trying to deliver (30-900);
   * null = WhatsApp's default (10 minutes).
   */
  message_send_ttl_seconds?: number | null;
  /**
   * MARKETING only: a limited-time offer. No footer; buttons: a COPY_CODE
   * (first, required when it expires) and one URL. null = a standard template.
   */
  limited_time_offer?: {
    /** The offer line, max 16 characters. */
    text: string;
    /** Show a countdown; the end is set per message. */
    has_expiration?: boolean;
  } | null;
  /**
   * MARKETING only: 2-10 swipeable cards under the body (no header, footer
   * or buttons of its own then). null = a standard template.
   */
  carousel?: {
    format: 'IMAGE' | 'VIDEO';
    cards: {
      /** From `templates.uploadExample()`; an update keeps the card's file without it. */
      example_url?: string;
      /** Max 160 characters. */
      body?: { text: string; examples?: Examples };
      buttons: CarouselButtonInput[];
    }[];
  } | null;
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
