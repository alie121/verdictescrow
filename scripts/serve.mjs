// Static server for the VerdictEscrow frontend. Usage: npm run serve
// Serves app/index.html at / and state.json (public on-chain proof data).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const port = Number(process.env.PORT || 4173);
const routes = {
  '/': ['app/index.html', 'text/html'],
  '/index.html': ['app/index.html', 'text/html'],
  '/state.json': ['state.json', 'application/json'],
  '/bundle.js': ['app/bundle.js', 'text/javascript'],
};
http.createServer((req, res) => {
  const route = routes[req.url.split('?')[0]];
  if (!route) { res.writeHead(404); return res.end('not found'); }
  const file = path.join(ROOT, route[0]);
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': route[1], 'cache-control': 'no-store' });
  res.end(fs.readFileSync(file));
}).listen(port, () => console.log(`VerdictEscrow app at http://localhost:${port}`));
