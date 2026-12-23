import { FakeBackend, tenant } from '../../testing/backend';

describe('Phân hệ trung tâm', () => {
  let backend: FakeBackend;

  beforeEach(async () => {
    backend = await FakeBackend.create();
  });

  it('chưa có Pro thì tuyển sinh bị khóa và không gọi API trả phí', async () => {
    await backend.signIn('owner');
    backend.routes['GET /classes'] = [];
    await backend.open('/owner/leads');
    expect(backend.page.textContent).toContain('Chức năng trả phí');
    expect(backend.calls('GET /leads')).toHaveLength(0);
  });

  it('có Pro thì ghi khoản chi, số có dấu chấm bị từ chối', async () => {
    backend.routes['GET /tenant'] = tenant({ pro: true });
    backend.routes['GET /cashflow'] = { income: 0, expense: 0, balance: 0, expenses: [] };
    backend.routes['POST /expenses'] = {};
    await backend.signIn('owner');
    await backend.open('/owner/cash');
    backend.type('[formControlName=name]', 'Phấn');
    backend.type('[formControlName=amount]', '200.000');
    await backend.submit();
    expect(backend.calls('POST /expenses')).toHaveLength(0);
    expect(backend.page.querySelector('[role=alert]')).not.toBeNull();
    backend.type('[formControlName=amount]', '200000');
    await backend.submit();
    expect(backend.calls('POST /expenses')[0].body).toEqual({ name: 'Phấn', amount: 200000 });
    expect(backend.calls('GET /cashflow')).toHaveLength(2);
  });
});
