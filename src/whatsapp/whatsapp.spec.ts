import createFetchMock from 'vitest-fetch-mock';
import { Notizy } from '../core/notizy';

const fetchMocker = createFetchMock(vi);
fetchMocker.enableMocks();

const notizy = new Notizy('nzy_test', { baseUrl: 'https://api.test' });
const queued = {
  id: 'm1',
  status: 'PENDING',
  account_id: 'acc',
  from: '6281100000000',
  to: '6281234567890',
  created_at: '2026-10-11T00:00:00.000Z',
  conversation_id: 'c1',
};

const lastRequest = () => {
  const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1]!;
  return {
    url: String(url),
    method: init?.method,
    headers: new Headers(init?.headers),
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
};

describe('WhatsApp', () => {
  afterEach(() => fetchMock.resetMocks());
  afterAll(() => fetchMocker.disableMocks());

  it('send() to a contact whose number WhatsApp hides: to_user_id, sent as it is', async () => {
    fetchMock.mockOnce(JSON.stringify(queued), { status: 201 });
    const { error } = await notizy.whatsapp.send({
      account_id: 'acc',
      to_user_id: 'ID.1639153214650848',
      type: 'text',
      text: { body: 'hi' },
    });
    expect(error).toBeNull();
    expect(lastRequest().body).toEqual({
      account_id: 'acc',
      to_user_id: 'ID.1639153214650848',
      type: 'text',
      text: { body: 'hi' },
    });
  });

  it('send() takes to or to_user_id, never both (types)', () => {
    // @ts-expect-error both given
    const both: Parameters<typeof notizy.whatsapp.send>[0] = {
      account_id: 'acc',
      to: '62812',
      to_user_id: 'ID.1',
      type: 'text',
      text: { body: 'hi' },
    };
    // @ts-expect-error neither given
    const neither: Parameters<typeof notizy.whatsapp.send>[0] = {
      account_id: 'acc',
      type: 'text',
      text: { body: 'hi' },
    };
    expect([both, neither]).toHaveLength(2);
  });

  it('send() posts the message with the Idempotency-Key', async () => {
    fetchMock.mockOnce(JSON.stringify(queued), { status: 201 });
    const { data, error } = await notizy.whatsapp.send(
      {
        account_id: 'acc',
        to: '6281234567890',
        type: 'text',
        text: { body: 'hi' },
      },
      { idempotencyKey: 'order-1' },
    );
    expect(error).toBeNull();
    expect(data).toEqual(queued);
    const req = lastRequest();
    expect(req.url).toBe('https://api.test/v1/whatsapp/messages');
    expect(req.method).toBe('POST');
    expect(req.headers.get('Idempotency-Key')).toBe('order-1');
    expect(req.headers.get('X-Api-Key')).toBe('nzy_test');
    expect(req.body).toEqual({
      account_id: 'acc',
      to: '6281234567890',
      type: 'text',
      text: { body: 'hi' },
    });
  });

  it('sendTemplate() adds type: template', async () => {
    fetchMock.mockOnce(JSON.stringify(queued), { status: 201 });
    await notizy.whatsapp.sendTemplate({
      account_id: 'acc',
      to: '6281234567890',
      template: { name: 'otp', language: 'id', body: ['123456'] },
    });
    expect(lastRequest().body).toEqual({
      account_id: 'acc',
      to: '6281234567890',
      type: 'template',
      template: { name: 'otp', language: 'id', body: ['123456'] },
    });
  });

  it('sendTemplate(): a location header, an offer end and carousel cards go as given', async () => {
    fetchMock.mockOnce(JSON.stringify(queued), { status: 201 });
    const template = {
      name: 'flash_store',
      language: 'id',
      header: {
        type: 'location' as const,
        latitude: -6.2088,
        longitude: 106.8456,
        name: 'Toko',
      },
      limited_time_offer: { expiration_time_ms: 1767225600000 },
      cards: [{ body: ['30%'], buttons: [{}, { url: 'a1' }] }],
    };
    await notizy.whatsapp.sendTemplate({
      account_id: 'acc',
      to: '6281234567890',
      template,
    });
    expect(lastRequest().body.template).toEqual(template);
  });

  it('templates.create(): one-tap OTP, call button, offer and carousel go as given', async () => {
    const created = {
      id: 't1',
      name: 'x',
      language: 'id',
      status: 'PENDING',
      broadcast_variables: [],
    };
    const send = async (
      body: Parameters<typeof notizy.whatsapp.templates.create>[0],
    ) => {
      fetchMock.mockOnce(JSON.stringify(created), { status: 201 });
      await notizy.whatsapp.templates.create(body);
      expect(lastRequest()).toMatchObject({ method: 'POST', body });
    };
    await send({
      account_id: 'acc',
      name: 'login_code',
      language: 'id',
      category: 'AUTHENTICATION',
      message_send_ttl_seconds: 300,
      buttons: [
        {
          type: 'OTP',
          otp_type: 'ONE_TAP',
          autofill_text: 'Isi otomatis',
          supported_apps: [
            { package_name: 'com.example.app', signature_hash: 'K8a/AINcGX7' },
          ],
        },
      ],
    });
    await send({
      account_id: 'acc',
      name: 'flash_sale',
      language: 'id',
      category: 'MARKETING',
      limited_time_offer: { text: 'Flash sale!', has_expiration: true },
      body: { text: 'Diskon 50%' },
      buttons: [
        { type: 'COPY_CODE', example: 'FLASH50' },
        { type: 'URL', text: 'Beli', url: 'https://shop.id' },
      ],
    });
    await send({
      account_id: 'acc',
      name: 'picks',
      language: 'id',
      category: 'MARKETING',
      header: { format: 'NONE' },
      body: { text: 'Pilihan minggu ini' },
      carousel: {
        format: 'IMAGE',
        cards: [
          {
            example_url: 'https://x/1.jpg',
            buttons: [{ type: 'QUICK_REPLY', text: 'Mau' }],
          },
          {
            example_url: 'https://x/2.jpg',
            buttons: [{ type: 'QUICK_REPLY', text: 'Mau' }],
          },
        ],
      },
    });
    await send({
      account_id: 'acc',
      name: 'call_us',
      language: 'id',
      category: 'UTILITY',
      header: { format: 'LOCATION' },
      body: { text: 'Pesanan siap diambil' },
      buttons: [{ type: 'VOICE_CALL', text: 'Telepon kami' }],
    });
  });

  it('templates.list() and accounts.list() GET their endpoints', async () => {
    fetchMock.mockOnce(JSON.stringify({ data: [] }));
    await notizy.whatsapp.templates.list({ account_id: 'acc 1' });
    expect(lastRequest()).toMatchObject({
      method: 'GET',
      url: 'https://api.test/v1/whatsapp/templates?account_id=acc+1',
    });

    fetchMock.mockOnce(JSON.stringify({ data: [] }));
    await notizy.whatsapp.accounts.list();
    expect(lastRequest().url).toBe('https://api.test/v1/whatsapp/accounts');
  });
});
