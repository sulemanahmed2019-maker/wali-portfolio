// Local test server for the dashboard: serves admin/public and the API, reading and
// writing the files of this checkout instead of GitHub.
//   node admin/dev.mjs          (password: ADMIN_PASSWORD from admin/.env, else "local-test-password")
// Then open http://localhost:4790. Rebuild the site with `node build.mjs` to see saves.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
try {
  for (const line of fs.readFileSync(path.join(here, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* no .env */ }
process.env.LOCAL_ROOT ||= path.join(here, '..');
process.env.ADMIN_PASSWORD ||= 'local-test-password';
process.env.SESSION_SECRET ||= 'local-session-secret-for-testing-only-0123456789';
process.env.SITE_ORIGIN ||= 'https://wali-ur-rehman-ahmad.vercel.app';
const { default: handler } = await import('./api/handler.js');

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
const PORT = Number(process.env.PORT || 4790);
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    req.url = `/api/handler?route=${encodeURIComponent(u.pathname.slice(5))}`;
    // Vercel sends https; locally the Secure cookie still works on localhost.
    return handler(req, res);
  }
  const file = path.join(here, 'public', u.pathname === '/' ? 'index.html' : u.pathname);
  if (!file.startsWith(path.join(here, 'public')) || !fs.existsSync(file)) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`Admin (local mode) on http://localhost:${PORT}`));
