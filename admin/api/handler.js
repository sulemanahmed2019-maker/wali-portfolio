// Admin dashboard API (Vercel serverless function).
//
// Secrets live only in the Vercel project's environment variables:
//   ADMIN_PASSWORD   dashboard password (min 16 chars)
//   SESSION_SECRET   random string that signs the login cookie (min 32 chars)
//   GITHUB_TOKEN     fine-grained token: wali-portfolio repo only,
//                    Contents read & write, Commit statuses read, Checks read
// Optional: GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH, SITE_ORIGIN.
// For local testing, LOCAL_ROOT points at a checkout and GITHUB_TOKEN is not needed.

import crypto from 'node:crypto';
import { makeStore, CONTENT, CV } from '../lib/store.mjs';

const env = process.env;
const SITE = (env.SITE_ORIGIN || 'https://wali-ur-rehman-ahmad.vercel.app').replace(/\/$/, '');
const SESSION_MS = 12 * 60 * 60 * 1000;
const MAX_CONTENT = 256 * 1024;
const MAX_CV = 3.5 * 1024 * 1024; // Vercel caps request bodies at 4.5 MB; base64 adds a third

/* ---------- auth ---------- */
function configError() {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 16) return 'ADMIN_PASSWORD is missing or shorter than 16 characters.';
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return 'SESSION_SECRET is missing or shorter than 32 characters.';
  if (!env.LOCAL_ROOT && !env.GITHUB_TOKEN) return 'GITHUB_TOKEN is missing.';
  return null;
}
// Changing the password signs everyone out.
const key = () => `${env.SESSION_SECRET}:${crypto.createHash('sha256').update(env.ADMIN_PASSWORD).digest('hex')}`;
const mac = (s) => crypto.createHmac('sha256', key()).update(s).digest();
const makeToken = () => { const exp = String(Date.now() + SESSION_MS); return `${exp}.${mac(exp).toString('hex')}`; };
function validToken(tok) {
  const [exp, sig] = String(tok || '').split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const got = Buffer.from(sig, 'hex');
  const want = mac(exp);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
const samePassword = (a) => crypto.timingSafeEqual(
  crypto.createHash('sha256').update(String(a)).digest(),
  crypto.createHash('sha256').update(env.ADMIN_PASSWORD).digest(),
);
const cookieOf = (req, name) => (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))?.[1];
const COOKIE = (v, maxAge) => `wa_sid=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;

/* ---------- content checks (mirror build.mjs) ---------- */
function checkContent(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return 'Content must be an object.';
  for (const k of ['site', 'home', 'about', 'skills', 'contact']) {
    if (!c[k] || typeof c[k] !== 'object' || Array.isArray(c[k])) return `The "${k}" section is missing.`;
  }
  if (!String(c.site.name || '').trim()) return 'Full name is empty.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.site.email || '')) return 'Email is not a valid address.';
  return null;
}

/* ---------- request helpers ---------- */
async function body(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
    try { return JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}
function send(res, status, data, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
}

/* ---------- routes ---------- */
export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const route = (url.searchParams.get('route') || url.pathname.replace(/^\/api\/?/, '')).replace(/\/$/, '');

    // CSRF guard: anything that changes state must come from this same site.
    if (req.method !== 'GET') {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const origin = req.headers.origin || '';
      if (!origin || origin.replace(/^https?:\/\//, '') !== host) return send(res, 403, { error: 'Bad origin' });
    }
    const cfg = configError();
    if (cfg) return send(res, 500, { error: `Not configured: ${cfg}` });

    if (route === 'login' && req.method === 'POST') {
      const { password } = await body(req);
      if (!password || !samePassword(password)) {
        await new Promise((r) => setTimeout(r, 1500)); // slows down guessing
        return send(res, 401, { error: 'Wrong password' });
      }
      return send(res, 200, { ok: true }, { 'Set-Cookie': COOKIE(makeToken(), SESSION_MS / 1000) });
    }
    if (route === 'logout' && req.method === 'POST') return send(res, 200, { ok: true }, { 'Set-Cookie': COOKIE('', 0) });

    if (!validToken(cookieOf(req, 'wa_sid'))) return send(res, 401, { error: 'login' });
    const store = makeStore(env);

    if (route === 'state' && req.method === 'GET') {
      const { text, sha, cv } = await store.read();
      return send(res, 200, { mode: store.mode, site: SITE, content: JSON.parse(text), sha, cv: { ...cv, url: `${SITE}/${CV}` } });
    }

    if (route === 'save' && req.method === 'POST') {
      const { content, baseSha, message } = await body(req);
      const problem = checkContent(content);
      if (problem) return send(res, 400, { error: problem });
      const text = `${JSON.stringify(content, null, 2)}\n`;
      if (Buffer.byteLength(text) > MAX_CONTENT) return send(res, 413, { error: 'Content is too large.' });
      const title = String(message || '').trim().slice(0, 100) || 'Update site content';
      const done = await store.write([{ path: CONTENT, buf: Buffer.from(text) }], `${title}\n\nSaved from the admin dashboard.`, { [CONTENT]: baseSha });
      if (!done) return send(res, 409, { error: 'conflict' });
      return send(res, 200, { ok: true, sha: done.shas[CONTENT], commit: done.url });
    }

    if (route === 'cv' && req.method === 'POST') {
      const { data } = await body(req);
      const buf = Buffer.from(String(data || ''), 'base64');
      if (buf.length > MAX_CV) return send(res, 413, { error: 'The PDF is over 3.5 MB.' });
      if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') return send(res, 415, { error: 'That is not a PDF file.' });
      const done = await store.write([{ path: CV, buf }], 'Replace CV\n\nUploaded from the admin dashboard.');
      if (!done) return send(res, 409, { error: 'The site changed while uploading. Try again.' });
      return send(res, 200, { ok: true, cv: { size: buf.length, sha: done.shas[CV], url: `${SITE}/${CV}` }, commit: done.url });
    }

    if (route === 'deploys' && req.method === 'GET') {
      return send(res, 200, { mode: store.mode, commits: await store.history() });
    }

    return send(res, 404, { error: 'No such route' });
  } catch (err) {
    return send(res, err.status && err.status < 600 ? err.status : 500, { error: err.message || 'Server error' });
  }
}
