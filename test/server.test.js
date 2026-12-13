const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');

test('admin can safely update persistent clinic information', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'clinic-test-'));
  const server = createApp({ password: 'test-password', dataDir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const auth = { Authorization: `Basic ${Buffer.from('admin:test-password').toString('base64')}` };

  assert.match(await (await fetch(base)).text(), /The Foot Clinic/);
  assert.equal((await fetch(`${base}/admin`)).status, 401);
  assert.equal((await fetch(`${base}/admin`, { headers: { Authorization: 'Basic d3Jvbmc6d3Jvbmc=' } })).status, 401);
  const admin = await (await fetch(`${base}/admin`, { headers: auth })).text();
  const token = admin.match(/name="token" value="([^"]+)"/)[1];
  const values = {
    token, name: '<Clinic & Co>', tagline: 'Moving well', welcome: 'Hello',
    services: 'Foot care', phone: '123', address: 'Main Street', hours: 'Monday',
  };
  const post = data => fetch(`${base}/admin`, {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data), redirect: 'manual',
  });
  assert.equal((await post({ ...values, token: 'wrong' })).status, 403);
  assert.equal((await post({ ...values, name: '' })).status, 400);
  assert.equal((await post(values)).status, 303);
  const frontPage = await (await fetch(base)).text();
  assert.match(frontPage, /&lt;Clinic &amp; Co&gt;/);
  assert.doesNotMatch(frontPage, /<Clinic & Co>/);
  assert.match(frontPage, /Main Street/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dataDir, 'clinic.json'))).name, '<Clinic & Co>');
  assert.match(await (await fetch(`${base}/admin`, { headers: auth })).text(), /&lt;Clinic &amp; Co&gt;/);
});

test('requires a configured admin password', () => {
  assert.throws(() => createApp({ dataDir: os.tmpdir() }), /ADMIN_PASSWORD/);
});
