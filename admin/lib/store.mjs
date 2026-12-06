// Where the dashboard reads and writes the site's files.
//
// Hosted (default): the GitHub repo. Every save is one commit on the branch, which
// Vercel then builds and deploys to the live site.
// Local (LOCAL_ROOT set): files in a checkout on disk, for testing the dashboard.

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export const CONTENT = 'content.json';
export const CV = 'Wali_Ur_Rehman_Ahmad_CV.pdf';

const blobSha = (buf) => crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');

export function makeStore(env) {
  return env.LOCAL_ROOT ? localStore(env.LOCAL_ROOT) : githubStore(env);
}

function githubStore(env) {
  const OWNER = env.GITHUB_OWNER || 'sulemanahmed2019-maker';
  const REPO = env.GITHUB_REPO || 'wali-portfolio';
  const BRANCH = env.GITHUB_BRANCH || 'main';

  async function gh(p, opts = {}) {
    const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${p}`, {
      method: opts.method || 'GET',
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'wali-portfolio-admin',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok && !opts.allowFail) {
      const hint = r.status === 401 || r.status === 403 || r.status === 404 ? ' (check that GITHUB_TOKEN can read and write this repo)' : '';
      throw Object.assign(new Error(`GitHub ${r.status}: ${data.message || 'request failed'}${hint}`), { status: 502 });
    }
    return { ok: r.ok, data };
  }

  async function head() {
    const ref = await gh(`/git/ref/heads/${BRANCH}`);
    const commit = await gh(`/git/commits/${ref.data.object.sha}`);
    const tree = await gh(`/git/trees/${commit.data.tree.sha}`);
    return { sha: ref.data.object.sha, commit: commit.data, entries: Object.fromEntries(tree.data.tree.map((e) => [e.path, e])) };
  }

  return {
    mode: 'github',
    async read() {
      const h = await head();
      const e = h.entries[CONTENT];
      if (!e) throw Object.assign(new Error(`${CONTENT} is not in the repo`), { status: 500 });
      const blob = await gh(`/git/blobs/${e.sha}`);
      return {
        text: Buffer.from(blob.data.content, 'base64').toString('utf8'),
        sha: e.sha,
        cv: { size: h.entries[CV]?.size || 0, sha: h.entries[CV]?.sha || '' },
      };
    },
    /** Commits files on top of the branch head. Returns null when baseSha for a file is stale. */
    async write(files, message, baseShas = {}) {
      const h = await head();
      for (const [p, sha] of Object.entries(baseShas)) if (h.entries[p]?.sha !== sha) return null;
      const blobs = await Promise.all(files.map((f) => gh('/git/blobs', { method: 'POST', body: { content: f.buf.toString('base64'), encoding: 'base64' } })));
      const tree = await gh('/git/trees', { method: 'POST', body: { base_tree: h.commit.tree.sha, tree: files.map((f, i) => ({ path: f.path, mode: '100644', type: 'blob', sha: blobs[i].data.sha })) } });
      const commit = await gh('/git/commits', { method: 'POST', body: { message, tree: tree.data.sha, parents: [h.sha] } });
      const upd = await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: commit.data.sha, force: false }, allowFail: true });
      if (!upd.ok) return null;
      return { commit: commit.data.sha, url: commit.data.html_url, shas: Object.fromEntries(files.map((f, i) => [f.path, blobs[i].data.sha])) };
    },
    async history() {
      const list = await gh(`/commits?sha=${BRANCH}&per_page=8`);
      return Promise.all(list.data.map(async (c) => {
        const st = await gh(`/commits/${c.sha}/status`, { allowFail: true });
        const checks = await gh(`/commits/${c.sha}/check-runs`, { allowFail: true });
        let state = 'unknown';
        if (st.ok && st.data.statuses?.length) state = st.data.state;
        else if (checks.ok && checks.data.check_runs?.length) {
          const runs = checks.data.check_runs;
          state = runs.some((r) => r.status !== 'completed') ? 'pending'
            : runs.every((r) => ['success', 'neutral', 'skipped'].includes(r.conclusion)) ? 'success' : 'failure';
        }
        return { sha: c.sha.slice(0, 7), url: c.html_url, title: c.commit.message.split('\n')[0], date: c.commit.committer.date, state };
      }));
    },
  };
}

function localStore(root) {
  const abs = (p) => path.join(root, p);
  const stat = (p) => fs.readFile(abs(p)).then((b) => ({ size: b.length, sha: blobSha(b) }), () => ({ size: 0, sha: '' }));
  return {
    mode: 'local',
    async read() {
      const buf = await fs.readFile(abs(CONTENT));
      return { text: buf.toString('utf8'), sha: blobSha(buf), cv: await stat(CV) };
    },
    async write(files, _message, baseShas = {}) {
      for (const [p, sha] of Object.entries(baseShas)) if ((await stat(p)).sha !== sha) return null;
      for (const f of files) await fs.writeFile(abs(f.path), f.buf);
      return { commit: 'local', url: '', shas: Object.fromEntries(files.map((f) => [f.path, blobSha(f.buf)])) };
    },
    async history() { return []; },
  };
}
