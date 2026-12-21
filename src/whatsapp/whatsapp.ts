import type { Notizy } from '../core/notizy';
import type { Response } from '../types/http';
import { withQuery } from '../utils/build-query';
import type {
  QueuedMessage,
  SendWhatsAppMessageOptions,
  SendWhatsAppMessageRequestOptions,
  SendWhatsAppMessageResponse,
} from './types/send-message';
import type {
  SendWhatsAppTemplateMessageOptions,
  SendWhatsAppTemplateMessageRequestOptions,
  SendWhatsAppTemplateMessageResponse,
} from './types/send-template';
import type {
  CreateTemplateOptions,
  ListAccountsResponse,
  ListTemplatesOptions,
  ListTemplatesResponse,
  Template,
  TemplateContentInput,
  TemplateExample,
  TemplateResponse,
  WhatsappAccount,
} from './types/templates';

const templatePath = (id: string) =>
  `/v1/whatsapp/templates/${encodeURIComponent(id)}`;

export class Whatsapp {
  constructor(private readonly notizy: Notizy) {}

  /**
   * Queues a message (template, text, image, video, audio or document).
   * Pass `idempotencyKey` to retry safely without sending twice.
   */
  async send(
    payload: SendWhatsAppMessageOptions,
    options: SendWhatsAppMessageRequestOptions = {},
  ): Promise<SendWhatsAppMessageResponse> {
    return this.notizy.post<QueuedMessage>(
      '/v1/whatsapp/messages',
      payload,
      options,
    );
  }

  /** Shorthand for `send({ type: 'template', ... })`. */
  async sendTemplate(
    payload: SendWhatsAppTemplateMessageOptions,
    options: SendWhatsAppTemplateMessageRequestOptions = {},
  ): Promise<SendWhatsAppTemplateMessageResponse> {
    return this.send({ ...payload, type: 'template' }, options);
  }

  readonly templates = {
    /** Approved ones unless `status` says otherwise, with how many variables each part needs. */
    list: (options: ListTemplatesOptions): Promise<ListTemplatesResponse> =>
      this.notizy.get<{ data: Template[] }>(
        withQuery('/v1/whatsapp/templates', {
          account_id: options.account_id,
          status: options.status?.join(','),
        }),
      ),

    /** Poll `status` after creating or editing one. */
    get: (id: string): Promise<TemplateResponse> =>
      this.notizy.get<Template>(templatePath(id)),

    /** Submits it for WhatsApp's review: PENDING until APPROVED or REJECTED. */
    create: (options: CreateTemplateOptions): Promise<TemplateResponse> =>
      this.notizy.post<Template>('/v1/whatsapp/templates', options),

    /**
     * Approved, rejected or paused ones; each section sent replaces the old
     * one. Goes back to review.
     */
    update: (
      id: string,
      changes: Partial<TemplateContentInput>,
    ): Promise<TemplateResponse> =>
      this.notizy.patch<Template>(templatePath(id), changes),

    /** This language only, on WhatsApp too. */
    remove: (id: string): Promise<Response<{ id: string; deleted: true }>> =>
      this.notizy.delete<{ id: string; deleted: true }>(templatePath(id)),

    /** Pulls every template from WhatsApp (also ones made in WhatsApp Manager). */
    sync: (): Promise<Response<{ synced: number; removed: number }>> =>
      this.notizy.post<{ synced: number; removed: number }>(
        '/v1/whatsapp/templates/sync',
      ),

    /** Header example (JPEG/PNG 5 MB, MP4/3GP 16 MB, PDF 20 MB) for media headers. */
    uploadExample: (
      file: Blob,
      filename?: string,
    ): Promise<Response<TemplateExample>> => {
      const form = new FormData();
      form.set(
        'file',
        file,
        filename ?? ('name' in file ? (file as File).name : 'file'),
      );
      return this.notizy.postForm<TemplateExample>(
        '/v1/whatsapp/templates/media',
        form,
      );
    },
  };

  readonly accounts = {
    /** Connected WhatsApp numbers; `id` is the `account_id` to send from. */
    list: (): Promise<ListAccountsResponse> =>
      this.notizy.get<{ data: WhatsappAccount[] }>('/v1/whatsapp/accounts'),
  };
}
