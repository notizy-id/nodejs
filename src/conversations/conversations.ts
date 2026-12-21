import type { Notizy } from '../core/notizy';
import type {
  FreeFormMessage,
  QueuedMessage,
  SendWhatsAppMessageRequestOptions,
  SendWhatsAppMessageResponse,
} from '../whatsapp/types/send-message';

export class Conversations {
  constructor(private readonly notizy: Notizy) {}

  /**
   * Replies in a conversation on any channel (`conversation_id` comes with
   * every message and webhook). WhatsApp takes every type; Telegram text,
   * media and interactive (not `location_request`); live chat text and
   * media; Messenger / Instagram text and media. Pass `idempotencyKey` to
   * retry safely.
   */
  async reply(
    id: string,
    message: FreeFormMessage,
    options: SendWhatsAppMessageRequestOptions = {},
  ): Promise<SendWhatsAppMessageResponse> {
    return this.notizy.post<QueuedMessage>(
      `/v1/conversations/${encodeURIComponent(id)}/messages`,
      message,
      options,
    );
  }
}
