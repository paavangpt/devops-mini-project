const express = require('express');
const client = require('prom-client');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const VERSION = process.env.APP_VERSION || 'dev';
const TEAM = process.env.TEAM_NAME || 'Team';

// prometheus metrics: default node metrics + request counter and latency
client.collectDefaultMetrics();
const requests = new client.Counter({ name: 'http_requests_total', help: 'Total HTTP requests', labelNames: ['method', 'path', 'status'] });
const latency = new client.Histogram({ name: 'http_request_duration_seconds', help: 'Request latency', labelNames: ['path'], buckets: [0.005, 0.01, 0.05, 0.1, 0.5, 1] });
const taskGauge = new client.Gauge({ name: 'tasks_open', help: 'Number of open tasks' });

app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const end = latency.startTimer({ path: req.path });
  res.on('finish', () => { requests.inc({ method: req.method, path: req.path, status: res.statusCode }); end(); });
  next();
});

// tasks are kept in memory (simple demo app)
let tasks = [{ id: 1, text: 'Set up CI/CD pipeline', done: true }, { id: 2, text: 'Deploy to Kubernetes', done: false }];
let nextId = 3;
const updateGauge = () => taskGauge.set(tasks.filter(t => !t.done).length);
updateGauge();

app.get('/', (req, res) => {
  const rows = tasks.map(t => `<li class="${t.done ? 'done' : ''}">${t.text} ${t.done ? '' : `<a href="/tasks/${t.id}/done">mark done</a>`}</li>`).join('');
  res.send(`<!DOCTYPE html><html><head><title>Task Board</title>
<style>body{font-family:Arial;max-width:640px;margin:50px auto;background:#f4f6fb}li{background:#fff;margin:8px 0;padding:12px;border-radius:8px;list-style:none}
.done{text-decoration:line-through;color:#888}a{color:#2563eb;margin-left:10px}input{padding:8px;width:70%}button{padding:8px 16px}</style></head>
<body><h1>${TEAM} Task Board</h1><h3>${tasks.filter(t => !t.done).length} open tasks</h3><p>Version: <b>${VERSION}</b> | Pod: ${os.hostname()}</p>
<form method="post" action="/tasks"><input name="text" placeholder="New task"> <button>Add</button></form><ul>${rows}</ul>
<footer style="color:#777">Made by Paavan Gupta (2547238)</footer></body></html>`);
});

app.get('/api/tasks', (req, res) => res.json(tasks));
app.post('/tasks', (req, res) => {
  if (!req.body.text) return res.status(400).send('text is required');
  tasks.push({ id: nextId++, text: req.body.text, done: false });
  updateGauge();
  res.redirect('/');
});
app.get('/tasks/:id/done', (req, res) => {
  const t = tasks.find(x => x.id == req.params.id);
  if (!t) return res.status(404).send('not found');
  t.done = true; updateGauge();
  res.redirect('/');
});

app.get('/health', (req, res) => res.json({ status: 'ok', version: VERSION }));
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

if (require.main === module) app.listen(PORT, () => console.log(`Task Board ${VERSION} running on port ${PORT}`));
module.exports = app;
