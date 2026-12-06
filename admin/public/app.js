/* Site admin: edits content.json for Wali's portfolio. Each save is one commit; Vercel then rebuilds the site. */
(() => {
  'use strict';

  /* ---------- What can be edited ----------
     Field kinds: text, area (multi-line), number, bool, list (list of short texts),
     paras (list of longer texts), items (list of objects), areas (checkboxes from skills.areas),
     group (a titled box of fields). Keys are dotted paths inside the section. */
  const T = (key, label, hint) => ({ kind: 'text', key, label, hint });
  const A = (key, label, hint) => ({ kind: 'area', key, label, hint });
  const N = (key, label, hint) => ({ kind: 'number', key, label, hint });
  const L = (key, label, hint, add = 'Add') => ({ kind: 'list', key, label, hint, add });
  const P = (key, label, hint, add = 'Add') => ({ kind: 'paras', key, label, hint, add });
  const I = (key, label, opts) => ({ kind: 'items', key, label, ...opts });
  const G = (label, fields, hint) => ({ kind: 'group', label, fields, hint });
  const HEAD = (k = 'title') => G('Page heading', [
    T(`${k}.before`, 'Text before the highlight'),
    T(`${k}.highlight`, 'Highlighted words'),
    T(`${k}.after`, 'Text after the highlight', 'Optional.'),
  ], 'The highlighted words get the yellow marker.');
  const CTA = (k = 'cta') => G('Call to action at the bottom', [T(`${k}.title`, 'Heading'), A(`${k}.body`, 'Text'), T(`${k}.button`, 'Button label')]);
  const SEO = (k = 'metaDescription') => G('Search & link previews', [A(k, 'Page description', 'Shown by Google and in link previews. Keep it under about 160 characters.')]);

  const SECTIONS = [
    { id: 'site', title: 'Name & contact', lead: 'Used on every page: the header, footer, contact page and browser tab.', path: 'site', fields: [
      G('Identity', [
        T('name', 'Full name'),
        T('initials', 'Initials', 'The 2–3 letters in the logo badge.'),
        T('tagline', 'Tagline', 'Shown after the name in the home page tab title.'),
      ]),
      G('Contact', [
        T('email', 'Email', 'Shown on the contact page and used by the contact form.'),
        T('location', 'Location'),
      ]),
      G('Advanced', [
        T('url', 'Site address', 'Change only if the site moves to a new domain.'),
        A('previewAlt', 'Preview image description', 'Read aloud by screen readers for the link preview image.'),
      ]),
    ] },
    { id: 'home', title: 'Home page', lead: 'The first page visitors see.', path: 'home', fields: [
      G('Hero', [
        T('status', 'Status badge', 'The small pill above the headline, e.g. current role.'),
        L('headline', 'Headline lines', 'Each line is shown on its own row.', 'Add line'),
        T('highlight', 'Highlighted ending', 'Added to the last headline line with the yellow marker.'),
        T('role', 'Role line'),
        A('intro', 'Introduction'),
        T('primaryButton', 'Main button label'),
      ]),
      G('Animated sync log', [
        T('sync.file', 'File name in the title bar'),
        I('sync.steps', 'Steps', { add: 'Add step', title: (s) => `${s.stage || '…'} › ${s.task || '…'}`, blank: { stage: '', task: '' }, fields: [T('stage', 'Stage'), T('task', 'Task')] }),
      ]),
      L('tools', 'Scrolling tools strip', 'Tools and platforms shown in the moving strip.', 'Add tool'),
      G('At a glance', [
        T('glance.title', 'Heading'),
        A('glance.intro', 'Text'),
        I('glance.stats', 'Numbers', { add: 'Add number', title: (s) => `${s.value ?? ''}${s.unit ? ` ${s.unit}` : ''} · ${s.label || ''}`, blank: { value: 0, unit: '', label: '' },
          fields: [N('value', 'Number', 'Counts up from 0 when it scrolls into view.'), T('unit', 'Unit', 'Optional, e.g. "yrs".'), T('label', 'Label')] }),
      ]),
      G('What I do', [
        T('services.title', 'Heading'),
        I('services.items', 'Cards', { add: 'Add card', title: (s) => s.title, blank: { title: '', body: '', tags: [] },
          fields: [T('title', 'Title'), A('body', 'Text'), L('tags', 'Tags', '', 'Add tag')] }),
      ]),
      G('Currently', [T('now.label', 'Small label'), T('now.title', 'Heading'), A('now.body', 'Text')]),
      CTA(),
      SEO(),
    ] },
    { id: 'about', title: 'About page', lead: 'Summary, how Wali works, experience and education.', path: 'about', fields: [
      G('Top of page', [T('eyebrow', 'Small label above the heading')]),
      HEAD(),
      A('intro', 'Introduction'),
      G('Summary', [
        P('summary', 'Paragraphs', '', 'Add paragraph'),
        I('facts', 'Quick facts', { add: 'Add fact', title: (f) => `${f.label || '…'}: ${f.value || ''}`, blank: { label: '', value: '' }, fields: [T('label', 'Label'), T('value', 'Value')] }),
      ]),
      G('How I work', [
        T('process.title', 'Heading'),
        A('process.intro', 'Text'),
        I('process.steps', 'Steps', { add: 'Add step', title: (s) => s.title, blank: { title: '', body: '' }, fields: [T('title', 'Step'), A('body', 'Description')] }),
      ]),
      CTA(),
      SEO(),
    ] },
    { id: 'experience', title: 'Experience', lead: 'The timeline on the About page, newest first.', path: 'about', fields: [
      I('experience', 'Roles and projects', { add: 'Add role', open: true, title: (j) => `${j.role || 'New role'}${j.company ? ` · ${j.company}` : ''}`, blank: { role: '', company: '', dates: '', points: [] },
        fields: [T('role', 'Role or project'), T('company', 'Company'), T('dates', 'Dates', 'e.g. "June 2026 – Present".'),
          P('points', 'Bullet points', 'Wrap words in **double asterisks** to make them bold.', 'Add bullet')] }),
      G('Education', [T('education.degree', 'Degree'), T('education.school', 'University'), T('education.dates', 'Years')]),
    ] },
    { id: 'skills', title: 'Skills page', lead: 'Skill groups and the filter buttons above them.', path: 'skills', fields: [
      G('Top of page', [T('eyebrow', 'Small label above the heading')]),
      HEAD(),
      A('intro', 'Introduction'),
      L('areas', 'Filter buttons', 'Each skill group below is tagged with one or more of these.', 'Add filter'),
      I('groups', 'Skill groups', { add: 'Add group', title: (g) => g.title, blank: { title: '', badge: '', areas: [], wide: false, intro: '', grid: [], checklist: [], tags: [] },
        fields: [T('title', 'Title'), T('badge', 'Badge', 'The small label in the corner.'),
          { kind: 'areas', key: 'areas', label: 'Shows under filters' },
          { kind: 'bool', key: 'wide', label: 'Wide card (spans two columns)' },
          A('intro', 'Intro text', 'Optional.'),
          L('grid', 'Tick grid', 'Optional. Short items shown as a grid of ticks.', 'Add item'),
          L('checklist', 'Checklist', 'Optional. Longer items shown as a ticked list.', 'Add item'),
          L('tags', 'Tags', 'Optional.', 'Add tag')] }),
      CTA(),
      SEO(),
    ] },
    { id: 'contact', title: 'Contact page', lead: 'Email and location come from Name & contact.', path: 'contact', fields: [
      G('Top of page', [T('eyebrow', 'Small label above the heading')]),
      HEAD(),
      A('intro', 'Introduction'),
      G('Message form', [T('formTitle', 'Heading'), A('formIntro', 'Text')]),
      SEO(),
    ] },
  ];

  /* ---------- helpers ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el && k !== 'list') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
    return el;
  };
  const get = (obj, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  const set = (obj, key, val) => {
    const ks = key.split('.');
    let o = obj;
    for (const k of ks.slice(0, -1)) o = o[k] ??= {};
    o[ks.at(-1)] = val;
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  let uid = 0;
  const id = () => `f${++uid}`;
  const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

  async function api(route, opts = {}) {
    const r = await fetch(`/api/${route}`, {
      method: opts.body ? 'POST' : 'GET',
      headers: opts.body ? { 'Content-Type': 'application/json' } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
    });
    const data = await r.json().catch(() => ({ error: `Server error (${r.status})` }));
    if (r.status === 401 && route !== 'login') { showLogin(); throw new Error('Signed out'); }
    if (!r.ok) throw Object.assign(new Error(data.error || `Error ${r.status}`), { status: r.status });
    return data;
  }

  /* ---------- state ---------- */
  let state = null;   // { mode, site, content, sha, cv }
  let saved = '';     // JSON of the last saved content
  let current = 'site';
  const dirty = () => state && JSON.stringify(state.content) !== saved;

  function setStatus(text, cls = '') {
    const el = $('#status');
    el.textContent = text;
    el.className = `savebar__status ${cls}`;
  }
  function refreshDirty() {
    const d = dirty();
    $('#save').disabled = !d;
    $('#discard').disabled = !d;
    if (d) setStatus('Unsaved changes.', 'is-dirty');
    else if ($('#status').classList.contains('is-dirty')) setStatus('All changes saved.');
    renderNav();
  }

  /* ---------- field renderers ---------- */
  function fieldWrap(f, control, forId) {
    return h('div', { class: 'field' },
      forId ? h('label', { htmlFor: forId }, f.label) : h('span', { class: 'label' }, f.label),
      f.hint ? h('p', { class: 'hint' }, f.hint) : null,
      control);
  }

  function rowTools(list, i, rerender) {
    const move = (d) => { const [x] = list.splice(i, 1); list.splice(i + d, 0, x); rerender(); refreshDirty(); };
    return h('span', { class: 'row__tools' },
      h('button', { class: 'icon', type: 'button', title: 'Move up', 'aria-label': 'Move up', disabled: i === 0, onclick: () => move(-1) }, '↑'),
      h('button', { class: 'icon', type: 'button', title: 'Move down', 'aria-label': 'Move down', disabled: i === list.length - 1, onclick: () => move(1) }, '↓'),
      h('button', { class: 'icon icon--danger', type: 'button', title: 'Remove', 'aria-label': 'Remove', onclick: () => { list.splice(i, 1); rerender(); refreshDirty(); } }, '✕'));
  }

  function render(f, obj) {
    switch (f.kind) {
      case 'group':
        return h('section', { class: 'group' }, h('h2', {}, f.label), f.hint ? h('p', { class: 'hint' }, f.hint) : null, f.fields.map((x) => render(x, obj)));
      case 'text':
      case 'number': {
        const fid = id();
        const input = h('input', {
          id: fid, type: f.kind === 'number' ? 'number' : 'text', value: get(obj, f.key) ?? '',
          oninput: (e) => { set(obj, f.key, f.kind === 'number' ? Number(e.target.value || 0) : e.target.value); refreshDirty(); },
        });
        return fieldWrap(f, input, fid);
      }
      case 'area': {
        const fid = id();
        const ta = h('textarea', { id: fid, rows: 3, value: get(obj, f.key) ?? '', oninput: (e) => { set(obj, f.key, e.target.value); refreshDirty(); } });
        return fieldWrap(f, ta, fid);
      }
      case 'bool':
        return h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: !!get(obj, f.key), onchange: (e) => { set(obj, f.key, e.target.checked); refreshDirty(); } }), f.label);
      case 'areas': {
        const options = state.content.skills.areas || [];
        const chosen = () => get(obj, f.key) || [];
        const box = h('div', { class: 'checks' }, options.map((opt) => h('label', {},
          h('input', { type: 'checkbox', checked: chosen().includes(opt), onchange: (e) => {
            const now = new Set(chosen());
            e.target.checked ? now.add(opt) : now.delete(opt);
            set(obj, f.key, options.filter((o) => now.has(o)));
            refreshDirty();
          } }), opt)));
        return fieldWrap(f, options.length ? box : h('p', { class: 'hint' }, 'Add filter buttons first.'));
      }
      case 'list':
      case 'paras': {
        if (!Array.isArray(get(obj, f.key))) set(obj, f.key, []);
        const list = get(obj, f.key);
        const holder = h('div', { class: 'rows' });
        const draw = () => {
          holder.replaceChildren(...list.map((v, i) => {
            const control = f.kind === 'paras'
              ? h('textarea', { rows: 2, value: v, 'aria-label': `${f.label} ${i + 1}`, oninput: (e) => { list[i] = e.target.value; refreshDirty(); } })
              : h('input', { type: 'text', value: v, 'aria-label': `${f.label} ${i + 1}`, oninput: (e) => { list[i] = e.target.value; refreshDirty(); } });
            return h('div', { class: 'row' }, control, rowTools(list, i, draw));
          }), h('button', { class: 'btn btn--small add', type: 'button', onclick: () => { list.push(''); draw(); refreshDirty(); holder.querySelector('.row:last-of-type input, .row:last-of-type textarea')?.focus(); } }, `+ ${f.add}`));
        };
        draw();
        return fieldWrap(f, holder);
      }
      case 'items': {
        if (!Array.isArray(get(obj, f.key))) set(obj, f.key, []);
        const list = get(obj, f.key);
        const holder = h('div', { class: 'items' });
        const draw = (openIndex) => {
          holder.replaceChildren(...list.map((item, i) => {
            const label = h('span', { class: 't' }, f.title(item) || 'Untitled');
            const details = h('details', { class: 'item', open: openIndex === i || (f.open && openIndex === undefined && i === 0) },
              h('summary', {}, h('span', { class: 'chev', 'aria-hidden': 'true' }, '›'), label, rowTools(list, i, draw)),
              h('div', { class: 'item__body', oninput: () => { label.textContent = f.title(item) || 'Untitled'; } }, f.fields.map((x) => render(x, item))));
            return details;
          }), h('button', { class: 'btn btn--small add', type: 'button', onclick: () => { list.push(clone(f.blank)); draw(list.length - 1); refreshDirty(); } }, `+ ${f.add}`));
        };
        draw();
        return fieldWrap(f, holder);
      }
      default:
        return h('p', {}, `Unknown field ${f.kind}`);
    }
  }

  /* ---------- panels ---------- */
  function renderNav() {
    const nav = $('#nav');
    const btn = (sid, label) => h('button', { type: 'button', 'aria-current': String(current === sid), onclick: () => { current = sid; renderNav(); renderPanel(); } }, label);
    nav.replaceChildren(...SECTIONS.map((s) => btn(s.id, s.title)), h('hr'), btn('files', 'CV file'), btn('deploys', 'Publishing history'));
  }

  function renderPanel() {
    const panel = $('#panel');
    const s = SECTIONS.find((x) => x.id === current);
    if (s) {
      const obj = state.content[s.path];
      panel.replaceChildren(h('h1', {}, s.title), h('p', { class: 'lead' }, s.lead), ...s.fields.map((f) => render(f, obj)));
    } else if (current === 'files') renderFiles(panel);
    else renderDeploys(panel);
    window.scrollTo(0, 0);
  }

  function renderFiles(panel) {
    const cv = state.cv;
    const input = h('input', { type: 'file', accept: 'application/pdf,.pdf', hidden: true, onchange: async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (file.size > 3.5 * 1024 * 1024) { setStatus('That PDF is over 3.5 MB.', 'is-err'); return; }
      setStatus(`Uploading ${file.name}…`);
      try {
        const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });
        const out = await api('cv', { body: { data } });
        state.cv = out.cv;
        setStatus('CV replaced. The site will serve it within a minute or two.', 'is-ok');
        renderPanel();
      } catch (err) { setStatus(`Upload failed: ${err.message}`, 'is-err'); }
    } });
    panel.replaceChildren(
      h('h1', {}, 'CV file'),
      h('p', { class: 'lead' }, 'The PDF behind every “Download CV” button. Uploading replaces it straight away and publishes the site.'),
      h('section', { class: 'group' }, h('div', { class: 'filecard' },
        h('div', { class: 'meta' }, h('strong', {}, 'Wali_Ur_Rehman_Ahmad_CV.pdf'), h('p', { class: 'hint' }, cv.size ? `${kb(cv.size)} · version ${cv.sha.slice(0, 7)}` : 'Not uploaded yet')),
        h('a', { class: 'btn btn--ghost', href: cv.url, target: '_blank', rel: 'noopener' }, 'Open current ↗'),
        h('button', { class: 'btn btn--primary', type: 'button', onclick: () => input.click() }, 'Upload new PDF…'), input),
      h('p', { class: 'hint' }, 'PDF only, up to 3.5 MB. The file name stays the same, so existing links keep working.')),
    );
  }

  async function renderDeploys(panel) {
    const body = h('div', { class: 'group' }, h('p', { class: 'muted' }, 'Loading…'));
    panel.replaceChildren(h('h1', {}, 'Publishing history'), h('p', { class: 'lead' }, 'Each save is a new version of the site. It goes live once its build succeeds, usually within a minute.'), body);
    try {
      const { mode, commits } = await api('deploys');
      if (mode === 'local') { body.replaceChildren(h('p', { class: 'muted' }, 'Local test mode: saves are written to the files on this computer, so there is no publishing history.')); return; }
      const label = { success: 'live', pending: 'building', failure: 'failed', error: 'failed', unknown: '—' };
      body.replaceChildren(h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Change'), h('th', {}, 'When'), h('th', {}, 'Build'))),
        h('tbody', {}, commits.map((c) => h('tr', {},
          h('td', {}, h('a', { href: c.url, target: '_blank', rel: 'noopener' }, c.title), ' ', h('span', { class: 'mono muted' }, c.sha)),
          h('td', {}, new Date(c.date).toLocaleString()),
          h('td', {}, h('span', { class: `pill pill--${c.state}` }, label[c.state] || c.state)))))),
      h('button', { class: 'btn btn--small', type: 'button', onclick: () => renderDeploys(panel) }, 'Refresh'));
    } catch (err) { body.replaceChildren(h('p', { class: 'error' }, err.message)); }
  }

  /* ---------- save ---------- */
  async function save() {
    const btn = $('#save');
    btn.disabled = true;
    setStatus('Publishing…');
    try {
      const out = await api('save', { body: { content: state.content, baseSha: state.sha, message: $('#saveMessage').value } });
      state.sha = out.sha;
      saved = JSON.stringify(state.content);
      $('#saveMessage').value = '';
      refreshDirty();
      setStatus(state.mode === 'local' ? 'Saved to content.json on this computer.' : 'Published. The live site updates in about a minute.', 'is-ok');
    } catch (err) {
      if (err.status === 409) setStatus('Someone else changed the site since you opened it. Copy your edits, reload, and apply them again.', 'is-err');
      else setStatus(`Not saved: ${err.message}`, 'is-err');
      btn.disabled = !dirty();
    }
  }

  /* ---------- boot ---------- */
  function showLogin() {
    $('#boot').hidden = true;
    $('#app').hidden = true;
    $('#login').hidden = false;
    $('#password').focus();
  }
  async function load() {
    state = await api('state');
    saved = JSON.stringify(state.content);
    $('#viewSite').href = state.site;
    $('#mode').hidden = state.mode !== 'local';
    $('#boot').hidden = true;
    $('#login').hidden = true;
    $('#app').hidden = false;
    renderNav();
    renderPanel();
    refreshDirty();
  }

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#loginError');
    err.textContent = '';
    const btn = e.submitter || $('#loginForm button');
    btn.disabled = true;
    try {
      await api('login', { body: { password: $('#password').value } });
      $('#password').value = '';
      await load();
    } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
  });
  $('#logout').addEventListener('click', async () => {
    if (dirty() && !confirm('You have unsaved changes. Sign out anyway?')) return;
    await api('logout', { body: {} }).catch(() => {});
    state = null;
    showLogin();
  });
  $('#save').addEventListener('click', save);
  $('#discard').addEventListener('click', () => {
    if (!confirm('Discard all unsaved changes?')) return;
    state.content = JSON.parse(saved);
    refreshDirty();
    renderPanel();
    setStatus('Changes discarded.');
  });
  window.addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  load().catch((err) => { if (err.message !== 'Signed out') { $('#boot').textContent = err.message; } });
})();
