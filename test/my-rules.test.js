
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { slotAt, startServer } from './helpers/server.js';

let app;

beforeEach(async () => {
  app = await startServer('2026-12-17T10:00:00+05:30');
});

afterEach(async () => {
  await app.close();
});

const hold = (slotId, phone = '9000012345', name = 'Arjun') =>
  app.post('/api/holds', { slotId, phone, name });

// 1. Health check
test('the health check answers successfully', async () => {
  const res = await app.get('/api/health');

  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

// 2. Phone normalization: 12-digit number starting with 91
test('a 12-digit phone number starting with 91 is accepted', async () => {
  const res = await hold(
    'VN-C1-2026-12-17-18',
    '919000012345'
  );

  assert.equal(res.status, 201);
});

// 3. Minimum notice: exactly 60 minutes
test('a hold exactly 60 minutes before the slot is allowed', async () => {
  const res = await hold('VN-C1-2026-12-17-11');

  assert.equal(res.status, 201);
});

// 4. Friday late closing versus Thursday
test('Vijay Nagar has a 23:00 slot on Friday but not Thursday', async () => {
  const friday = await app.get(
    '/api/slots?pitch=VN-C1&date=2026-12-18'
  );

  const thursday = await app.get(
    '/api/slots?pitch=VN-C1&date=2026-12-17'
  );

  assert.equal(slotAt(friday.body, '23:00').end, '24:00');
  assert.equal(slotAt(thursday.body, '23:00'), undefined);
});

// 5. Releasing a hold twice is safe
test('releasing the same hold twice returns 204 both times', async () => {
  const created = await hold('VN-C1-2026-12-17-18');

  assert.equal(created.status, 201);

  const first = await app.del(
    `/api/holds/${created.body.holdId}`
  );

  const second = await app.del(
    `/api/holds/${created.body.holdId}`
  );

  assert.equal(first.status, 204);
  assert.equal(second.status, 204);
});

// 6. Expired holds no longer count towards the phone hold limit
test('an expired hold frees up the phone hold limit', async () => {
  const first = await hold('VN-C1-2026-12-17-18');
  const second = await hold('VN-C1-2026-12-17-19');

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);

  // Both holds expire exactly 10 minutes after creation.
  app.setNow('2026-12-17T10:10:00+05:30');

  const third = await hold('VN-C1-2026-12-17-20');

  assert.equal(third.status, 201);
});
