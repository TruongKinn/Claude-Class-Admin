import { FakeBackend, classRoom, student } from '../../testing/backend';

const order = (change: object = {}) => ({
  id: '11111111-2222-3333-4444-555555555555',
  kind: 'TUITION',
  amount: 1_200_000,
  status: 'PENDING',
  provider: 'sandbox',
  payUrl: null,
  qrContent: 'SANDBOX|1',
  expiresAt: '2026-12-31T00:00:00Z',
  ...change,
});
const ID = order().id;

describe('Thanh toán', () => {
  let backend: FakeBackend;

  beforeEach(async () => {
    backend = await FakeBackend.create({
      'GET /students': [student('1')],
      'GET /classes': [classRoom('A')],
    });
    await backend.signIn('parent');
  });

  it('mất mạng rồi bấm lại dùng cùng Idempotency-Key; giả lập thì nạp lại học phí', async () => {
    await backend.open('/parent/fee');
    backend.routes['POST /payments/tuition'] = 'offline';
    backend.button('Thanh toán bằng QR').click();
    await backend.settle();
    backend.routes['POST /payments/tuition'] = order();
    backend.button('Thanh toán bằng QR').click();
    await backend.settle();
    const [first, second] = backend.calls('POST /payments/tuition');
    expect(first.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f]{32}$/);
    expect(second.headers.get('Idempotency-Key')).toBe(first.headers.get('Idempotency-Key'));
    expect(second.body).toEqual({ studentId: '1' });
    expect(backend.page.textContent).toContain('Chờ thanh toán');

    backend.routes[`POST /payments/${ID}/sandbox-complete`] = null;
    backend.routes[`GET /payments/${ID}`] = order({ status: 'PAID' });
    backend.button('Giả lập thanh toán').click();
    await backend.settle();
    expect(backend.page.textContent).toContain('Thanh toán thành công');
    expect(backend.calls('GET /students')).toHaveLength(2);
  });

  it('trang trở về từ VNPay ghép lại mã đơn và không tự xác nhận', async () => {
    backend.routes[`GET /payments/${ID}`] = order({ provider: 'vnpay' });
    await backend.open('/payment/result?vnp_TxnRef=' + ID.replaceAll('-', ''));
    expect(backend.calls(`GET /payments/${ID}`)).toHaveLength(1);
    expect(backend.log.some((r) => r.method === 'POST')).toBe(false);
  });
});
