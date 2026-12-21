# Notizy Node.js SDK

Node.js library for the Notizy API: WhatsApp messages, templates and
broadcasts, conversations, contacts, media, webhooks and plan usage. Full API reference:
https://api.notizy.id/docs

## Installation

```bash
npm install notizy
# or
pnpm add notizy
# or
yarn add notizy
```

## Setup

```ts
import { Notizy } from 'notizy';

const notizy = new Notizy(process.env.NOTIZY_API_KEY!);
```

Every method returns `{ data, error, headers }` and never throws for API
errors:

```ts
const { data, error } = await notizy.messages.get('msg_id');
if (error) {
  // error.name: 'validation_error' | 'invalid_api_key' | 'plan_limit_exceeded'
  //   | 'not_found' | 'conflict' | 'rate_limit_exceeded' | 'application_error'
  console.error(error.statusCode, error.message, error.errors);
}
```

## Send messages

```ts
const { data: accounts } = await notizy.whatsapp.accounts.list();
const accountId = accounts!.data[0].id;

// template: any time
const { data } = await notizy.whatsapp.sendTemplate(
  {
    account_id: accountId,
    to: '6281234567890',
    template: {
      name: 'order_confirmation',
      language: 'id',
      // one key per variable: {{1}} → '1', {{name}} → 'name'
      body: { '1': 'John', '2': '#1234' },
    },
  },
  { idempotencyKey: 'order-1234-confirmation' }, // safe to retry
);
console.log(data?.id, data?.status); // queued: "PENDING"

// text / media: within 24h of the contact's last message
await notizy.whatsapp.send({
  account_id: accountId,
  to: '6281234567890',
  type: 'text',
  text: { body: 'Your order has shipped' },
});

const { data: media } = await notizy.media.upload({ account_id: accountId, file });
await notizy.whatsapp.send({
  account_id: accountId,
  to: '6281234567890',
  type: 'document',
  document: { url: media!.url, media_id: media!.media_id, filename: 'invoice.pdf' },
});

// buttons (also: list, cta_url, location_request), location, contact cards
await notizy.whatsapp.send({
  account_id: accountId,
  to: '6281234567890',
  type: 'interactive',
  interactive: {
    body: 'Confirm your order?',
    action: { type: 'button', buttons: ['Yes', 'No'] },
  },
});
```

Customers who use a WhatsApp username can hide their number: their contact's
`phone` is `null`. Send to their `user_id` (on the contact, the conversation and
in `from` of their messages) with `to_user_id` instead of `to`. Store it as it
is; its format is WhatsApp's. Authentication templates need the number.

```ts
await notizy.whatsapp.send({
  account_id: accountId,
  to_user_id: contact.user_id,
  type: 'text',
  text: { body: 'Your order has shipped' },
});
```

## Reply on any channel

WhatsApp, Messenger, Instagram, Telegram or live chat: reply with the
`conversation_id` of a received message or webhook.

```ts
await notizy.conversations.reply(event.data.conversation_id, {
  type: 'text',
  text: { body: 'Thanks, we are on it' },
});
```

## Conversations

```ts
const { data: page } = await notizy.conversations.list({ status: 'UNASSIGNED' });
const conversation = await notizy.conversations.get('conversation_id');

// hand to a person: a member id from agents(), or the queue with setAI(false)
const { data: agents } = await notizy.conversations.agents('conversation_id');
await notizy.conversations.assign('conversation_id', agents!.data[0].id);
await notizy.conversations.setAI('conversation_id', true); // back to the AI

await notizy.conversations.resolve('conversation_id');
await notizy.conversations.reopen('conversation_id');
await notizy.conversations.block('conversation_id'); // block(id, false) unblocks
```

## Templates

```ts
// approved ones and the variables they need; status: ['PENDING', ...] for others
const { data } = await notizy.whatsapp.templates.list({ account_id: accountId });

// media header: upload the example WhatsApp reviews it with
const { data: example } = await notizy.whatsapp.templates.uploadExample(file, 'banner.png');

const { data: template } = await notizy.whatsapp.templates.create({
  account_id: accountId,
  name: 'order_shipped',
  language: 'id',
  category: 'UTILITY',
  header: { format: 'IMAGE', example_url: example!.example_url },
  body: { text: 'Hai {{1}}, pesanan {{2}} sudah dikirim', examples: { '1': 'Budi', '2': 'A123' } },
  buttons: [{ type: 'URL', text: 'Lacak', url: 'https://example.com/t/{{1}}', example: 'A123' }],
});
await notizy.whatsapp.templates.get(template!.id); // PENDING → APPROVED / REJECTED

await notizy.whatsapp.templates.update(template!.id, { footer: { text: 'Terima kasih' } });
await notizy.whatsapp.templates.remove(template!.id);
await notizy.whatsapp.templates.sync(); // pull templates made in WhatsApp Manager
```

Other kinds, created the same way:

```ts
// authentication: copy code, or Android one-tap / zero-tap autofill
buttons: [{ type: 'OTP', otp_type: 'ONE_TAP', supported_apps: [{ package_name: 'com.example.app', signature_hash: 'K8a/AINcGX7' }] }]

// "Call on WhatsApp" button
buttons: [{ type: 'VOICE_CALL', text: 'Telepon kami' }]

// location header: the place is set per message
header: { format: 'LOCATION' }

// limited-time offer (marketing): COPY_CODE first, one URL, no footer
limited_time_offer: { text: 'Flash sale!', has_expiration: true }

// carousel (marketing): 2-10 cards with the same button types
carousel: { format: 'IMAGE', cards: [{ example_url, body: { text: 'Sepatu lari' }, buttons: [{ type: 'QUICK_REPLY', text: 'Mau' }] } /* , ... */] }
```

Sending them:

```ts
template: {
  name: 'flash_store',
  language: 'id',
  header: { type: 'location', latitude: -6.2088, longitude: 106.8456, name: 'Toko' },
  limited_time_offer: { expiration_time_ms: Date.now() + 24 * 3600_000 }, // expiring offers
  cards: [{ body: ['30%'] } /* , ... */], // carousel: a card left out keeps its own file
}
```

## Messages

```ts
const page = await notizy.messages.list({ direction: 'inbound', limit: 50 });
const next = await notizy.messages.list({ cursor: page.data?.next_cursor ?? undefined });
const message = await notizy.messages.get('msg_id'); // status, delivered_at, read_at…
```

## Contacts

```ts
await notizy.contacts.upsert({ phone: '081234567890', name: 'John', tags: ['customer'] });
await notizy.contacts.list({ tags: ['customer'], subscribed: true });
await notizy.contacts.update(id, { attributes: { plan: 'gold' } });
await notizy.contacts.updateTags(id, { add: ['vip'], remove: ['trial'] });
await notizy.contacts.optOut(id); // optOut(id, false) to resubscribe
await notizy.contacts.remove(id);
```

Tags live on contacts; list, rename or delete them across all contacts:

```ts
const { data: tags } = await notizy.tags.list(); // [{ tag: 'vip', contacts: 42 }]
await notizy.tags.rename('vip', 'VIP'); // renaming to an existing tag merges them
await notizy.tags.remove('trial');
```

## Usage

```ts
const { data: usage } = await notizy.usage.get();
usage?.quotas.ai_credits; // { used: 1200, limit: 50000, per_cycle: true }; limit null = unlimited
```

## Broadcasts

```ts
const { data } = await notizy.broadcasts.create({
  account_id: accountId,
  template: { name: 'promo_october', language: 'id' },
  audience: { tags_any: ['customer'] },
  variables: {
    body_1: { source: 'contact', field: 'name', fallback: 'there' },
    body_2: { source: 'static', value: '20%' },
  },
  scheduled_at: '2026-10-12T09:00:00+07:00', // omit to send now
});

await notizy.broadcasts.get(data!.id); // live stats
await notizy.broadcasts.cancel(data!.id);
```

## Webhooks

Verify the `X-Notizy-Signature` header with the endpoint's signing secret,
using the raw request body:

```ts
import { verifyWebhook } from 'notizy';

app.post('/webhooks/notizy', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const event = await verifyWebhook({
      payload: req.body.toString(),
      signature: req.header('X-Notizy-Signature'),
      secret: process.env.NOTIZY_WEBHOOK_SECRET!,
    });
    if (event.event === 'message.received') console.log(event.data.text);
    res.sendStatus(200);
  } catch {
    res.sendStatus(400);
  }
});
```

Events: `message.received`, `message.sent`, `message.delivered`,
`message.read`, `message.failed`, `broadcast.completed`,
`conversation.assigned`, `conversation.unassigned`, `conversation.ai_enabled`,
`conversation.ai_disabled`, `conversation.resolved`, `conversation.reopened`
(data: the conversation), `contact.created`, `contact.updated`,
`contact.deleted` (data: the contact) and `call.started`, `call.ended`
(WhatsApp calls). `event.event` narrows `event.data`.

Delivery is at-least-once: deduplicate on `event.id` (the same across
retries of one delivery).

Manage endpoints from code:

```ts
const { data: endpoint } = await notizy.webhooks.create({
  url: 'https://example.com/webhooks/notizy',
  events: ['message.received', 'contact.created'],
});
endpoint?.secret; // signing secret for verifyWebhook
await notizy.webhooks.test(endpoint!.id);
await notizy.webhooks.deliveries(endpoint!.id); // status_code, last_error…
await notizy.webhooks.rotateSecret(endpoint!.id);
```
