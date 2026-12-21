import type { Notizy } from '../core/notizy';
import type { CursorPage } from '../types/cursor-page';
import type {
  FreeFormMessage,
  QueuedMessage,
  SendWhatsAppMessageRequestOptions,
  SendWhatsAppMessageResponse,
} from '../whatsapp/types/send-message';
import type {
  Conversation,
  ConversationResponse,
  ListAgentsResponse,
  ListConversationsOptions,
  ListConversationsResponse,
  Member,
} from './types';

export class Conversations {
  constructor(private readonly notizy: Notizy) {}

  private path(id: string, action = '') {
    return `/v1/conversations/${encodeURIComponent(id)}${action}`;
  }

  private act(id: string, action: string, body?: unknown) {
    return this.notizy.post<Conversation>(this.path(id, action), body);
  }

  /** Newest first, on every channel. */
  async list(
    options: ListConversationsOptions = {},
  ): Promise<ListConversationsResponse> {
    return this.notizy.get<CursorPage<Conversation>>('/v1/conversations', {
      query: options,
    });
  }

  /** Who handles it (AI or a person), its status and contact. */
  async get(id: string): Promise<ConversationResponse> {
    return this.notizy.get<Conversation>(this.path(id));
  }

  /** Members who may be assigned this conversation. */
  async agents(id: string): Promise<ListAgentsResponse> {
    return this.notizy.get<{ data: Member[] }>(this.path(id, '/agents'));
  }

  /**
   * Hands it to a member (the AI stops answering; they are notified), or
   * unassigns it with `null`.
   */
  async assign(
    id: string,
    userId: string | null,
  ): Promise<ConversationResponse> {
    return this.act(id, '/assign', { user_id: userId });
  }

  /**
   * `false`: to its assignee, else the queue (the next available member gets
   * it). `true`: back to the AI. A resolved conversation stays resolved.
   */
  async setAI(id: string, enabled: boolean): Promise<ConversationResponse> {
    return this.act(id, '/ai', { enabled });
  }

  /** Closes it; a new message from the contact reopens it. */
  async resolve(id: string): Promise<ConversationResponse> {
    return this.act(id, '/resolve');
  }

  /** Back to its assignee, or to the AI / queue when it has none. */
  async reopen(id: string): Promise<ConversationResponse> {
    return this.act(id, '/reopen');
  }

  /** Blocking resolves it; messages are still saved, Notizy stays silent. */
  async block(id: string, blocked = true): Promise<ConversationResponse> {
    return this.act(id, '/block', { blocked });
  }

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
      this.path(id, '/messages'),
      message,
      options,
    );
  }
}
