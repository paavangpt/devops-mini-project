// simple tests using node's built in test runner, no extra packages
const test = require('node:test');
const assert = require('node:assert');
const app = require('./app');

let server, base;
test.before(() => new Promise(r => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); }));
test.after(() => server.close());

test('health returns ok', async () => {
  const r = await fetch(base + '/health');
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await r.json()).status, 'ok');
});

test('can add a task', async () => {
  await fetch(base + '/tasks', { method: 'POST', body: new URLSearchParams({ text: 'write tests' }), redirect: 'manual' });
  const tasks = await (await fetch(base + '/api/tasks')).json();
  assert.ok(tasks.some(t => t.text === 'write tests'));
});

test('metrics endpoint works', async () => {
  const body = await (await fetch(base + '/metrics')).text();
  assert.match(body, /http_requests_total/);
  assert.match(body, /tasks_open/);
});
