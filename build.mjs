// Builds the site from content.json into public/. Vercel runs this on every deploy;
// locally: `node build.mjs`, then serve public/.
//
// Text in content.json is plain text (HTML is escaped). The only markup is **bold**,
// allowed in experience points.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'public');
const STATIC = ['css', 'js', 'favicon.svg', 'og-image.png', 'og-image.jpg', 'Wali_Ur_Rehman_Ahmad_CV.pdf'];
export const CV_FILE = 'Wali_Ur_Rehman_Ahmad_CV.pdf';
const PREVIEW = 'og-image.jpg?v=1';

/* ---------- text helpers ---------- */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const arr = (a) => (Array.isArray(a) ? a.filter((x) => x !== null && x !== undefined && x !== '') : []);
const slug = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titled = (t = {}) => [esc(t.before), t.highlight ? `<span class="mark">${esc(t.highlight)}</span>` : '', esc(t.after)].filter(Boolean).join(' ');

/* ---------- icons ---------- */
const BROKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18.8 13.4l1.5-1.5a4.2 4.2 0 00-6-6l-1.5 1.5M5.2 10.6l-1.5 1.5a4.2 4.2 0 006 6l1.5-1.5M8 2v3M2 8h3M16 22v-3M22 16h-3"/></svg>';
const ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const TICK = '<span class="runner__icon"><span class="idle"></span><span class="spin"></span><svg class="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
const SERVICE_ICONS = [
  '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 6H14a3 3 0 013 3v6.5M16.5 18H10a3 3 0 01-3-3V8.5"/>',
  '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
];

/* ---------- shared pieces ---------- */
const bug = (id, title, style) => `<button class="bug" type="button" data-bug="${id}" data-title="${title}" aria-label="Hidden broken integration. Activate to fix it." style="${style}">
          ${BROKEN}
        </button>`;
const cta = (c = {}, href, id) => `
  <section class="section" ${id ? `aria-labelledby="${id}"` : 'aria-label="Next"'}>
    <div class="wrap">
      <div class="cta reveal">
        <div class="cta__grid" aria-hidden="true"></div>
        <div style="position:relative">
          <h2${id ? ` id="${id}"` : ''}>${esc(c.title)}</h2>
          <p>${esc(c.body)}</p>
        </div>
        <a class="btn" href="${href}" style="position:relative">
          <span>${esc(c.button)}</span>
          ${ARROW}
        </a>
      </div>
    </div>
  </section>
`;
const pageHero = (p) => `
  <section class="page-hero" aria-labelledby="page-title">
    <div class="wrap">
      <p class="eyebrow">${esc(p.eyebrow)}</p>
      <h1 id="page-title">${titled(p.title)}</h1>
      <p class="lede">${esc(p.intro)}</p>
    </div>
  </section>
`;

function shell(c, file, title, desc, main) {
  const s = c.site;
  const base = String(s.url || '').replace(/\/$/, '');
  const route = file === 'index.html' ? '/' : `/${file.replace(/\.html$/, '')}`;
  const nav = [['index.html', 'Home'], ['about.html', 'About'], ['skills.html', 'Skills'], ['contact.html', 'Contact']]
    .map(([h, t]) => `        <li><a class="nav__link" href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a></li>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(base + route)}">
<meta name="theme-color" content="#f2f1f5">

<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(base + route)}">
<meta property="og:image" content="${esc(`${base}/${PREVIEW}`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(s.previewAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(`${base}/${PREVIEW}`)}">

<link rel="icon" href="favicon.svg" type="image/svg+xml">

<script>(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.dataset.theme=t}catch(e){}})();</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Geist+Mono:wght@400;500&family=Geist:wght@400..700&display=swap">
<link rel="stylesheet" href="css/styles.css">
<script src="js/main.js" defer></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>

<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="index.html" aria-label="${esc(s.name)}, home">
      <span class="brand__mark" aria-hidden="true">${esc(s.initials)}</span>
      <span class="brand__text">${esc(s.name)}</span>
    </a>
    <nav class="nav" aria-label="Main">
      <ul class="nav__list" id="nav-list">
${nav}
        <li class="nav__pill" aria-hidden="true"></li>
      </ul>
      <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-pressed="false" aria-label="Switch to dark theme">
        <svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>
        <svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
      <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="nav-list" aria-label="Open menu">
        <span class="bars" aria-hidden="true"><span></span><span></span></span>
      </button>
    </nav>
  </div>
</header>

<main id="main">
${main}
</main>

<footer class="site-footer">
  <div class="wrap footer-row">
    <p class="footer-note">© <span data-year>2026</span> ${esc(s.name)}</p>
    <ul class="footer-links">
      <li><a href="about.html">About</a></li>
      <li><a href="skills.html">Skills</a></li>
      <li><a href="contact.html">Contact</a></li>
      <li><a href="mailto:${esc(s.email)}">Email</a></li>
    </ul>
    <p class="bug-meter" data-bug-meter title="There is one broken integration hidden on each page. Can you fix them all?">
      ${BROKEN}
      Broken links fixed: <span data-bug-count>0/4</span>
    </p>
  </div>
</footer>
<div class="toast-region" role="status" aria-live="polite"></div>
</body>
</html>
`;
}

/* ---------- pages ---------- */
function home(c) {
  const h = c.home;
  const lines = arr(h.headline);
  const last = lines.length - 1;
  const headline = lines.map((l, i) => `          <span class="line"><span>${esc(l)}${i === last && h.highlight ? ` <span class="mark">${esc(h.highlight)}</span>` : ''}</span></span>`).join('\n');
  const steps = arr(h.sync?.steps).map((s, i) => `          <li class="runner__item" data-ms="${[318, 472, 264, 536, 391, 207][i % 6]}">${TICK}<span class="runner__name"><b>${esc(s.stage)} ›</b> ${esc(s.task)}</span><span class="runner__time"></span></li>`).join('\n');
  const tools = arr(h.tools).map((t) => `<li>${esc(t)}</li>`).join('');
  const stats = arr(h.glance?.stats).map((s, i) => `        <div class="card stat reveal" style="--i:${i}"><div class="stat__num"><span data-count="${Number(s.value) || 0}">${Number(s.value) || 0}</span>${s.unit ? `<small>${esc(s.unit)}</small>` : ''}</div><p class="stat__label">${esc(s.label)}</p></div>`).join('\n');
  const services = arr(h.services?.items).map((f, i) => `        <article class="card card--spot card--lift feature reveal" style="--i:${i % 3}">
          <div class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SERVICE_ICONS[i % SERVICE_ICONS.length]}</svg></div>
          <h3>${esc(f.title)}</h3>
          <p>${esc(f.body)}</p>
          <div class="tag-row">${arr(f.tags).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        </article>`).join('\n');
  return `
  <!-- Hero -->
  <section class="hero" aria-labelledby="hero-title">
    <div class="wrap hero__grid">
      <div>
        <p class="status-pill"><span class="pulse" aria-hidden="true"></span>${esc(h.status)}</p>
        <h1 id="hero-title">
${headline}
        </h1>
        <p class="hero__role">${esc(h.role)}</p>
        <p class="lede">${esc(h.intro)}</p>
        <div class="hero__actions">
          <a class="btn" href="about.html">
            <span>${esc(h.primaryButton)}</span>
            ${ARROW}
          </a>
          <a class="btn btn--ghost" href="${CV_FILE}" download>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 19h16"/></svg>
            <span>Download CV <span class="visually-hidden">(PDF)</span></span>
          </a>
        </div>
      </div>

      <div class="runner" data-runner role="group" aria-label="Animated integration sync showing my core skill areas">
        <div class="runner__bar">
          <span class="runner__title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l6-6-6-6M12 19h8"/></svg>
            ${esc(h.sync?.file)}
          </span>
          <button class="runner__rerun" type="button" disabled>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0115.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 01-15.5 6.2L3 16M3 21v-5h5"/></svg>
            re-sync
          </button>
        </div>
        <ul class="runner__list">
${steps}
        </ul>
        <div class="runner__foot">
          <div class="runner__meter" aria-hidden="true"><span></span></div>
          <span class="runner__summary">queued</span>
        </div>
        <p class="visually-hidden" aria-live="polite" data-runner-live></p>
      </div>
    </div>
  </section>

  <!-- Tool marquee -->
  <div class="marquee" role="region" aria-label="Tools and platforms I work with">
    <div class="marquee__track">
      <ul class="marquee__group">
        ${tools}
      </ul>
      <ul class="marquee__group" aria-hidden="true">
        ${tools}
      </ul>
    </div>
  </div>

  <!-- At a glance -->
  <section class="section" aria-labelledby="glance-title">
    <div class="wrap">
      <div class="section-head reveal">
        <div>
          <span class="section-index">01 / At a glance</span>
          <h2 id="glance-title">${esc(h.glance?.title)}</h2>
        </div>
        <p>${esc(h.glance?.intro)}</p>
      </div>
      <div class="stats">
${stats}
      </div>
    </div>
  </section>

  <!-- What I do -->
  <section class="section section--tight" aria-labelledby="do-title">
    <div class="wrap has-bug">
      ${bug('INT-101', 'Found one failing behind the service cards', 'right:4%;top:-6px')}
      <div class="section-head reveal">
        <div>
          <span class="section-index">02 / What I do</span>
          <h2 id="do-title">${esc(h.services?.title)}</h2>
        </div>
        <a class="link-arrow" href="skills.html">All skills &amp; tools
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>
        </a>
      </div>
      <div class="features">
${services}
      </div>
    </div>
  </section>

  <!-- Currently -->
  <section class="section section--tight" aria-labelledby="now-title">
    <div class="wrap">
      <div class="card card--spot now reveal">
        <div>
          <span class="section-index">${esc(h.now?.label)}</span>
          <h3 id="now-title">${esc(h.now?.title)}</h3>
          <p>${esc(h.now?.body)}</p>
        </div>
        <a class="btn btn--ghost" href="about.html#experience">
          <span>Full timeline</span>
          ${ARROW}
        </a>
      </div>
    </div>
  </section>
${cta(h.cta, 'contact.html', 'cta-title')}`;
}

function about(c) {
  const a = c.about;
  const jobs = arr(a.experience).map((j) => `
        <article class="job reveal">
          <span class="job__dot" aria-hidden="true"></span>
          <div class="card card--spot">
            <div class="job__head">
              <h3>${esc(j.role)}${j.company ? ` <span class="job__company">· ${esc(j.company)}</span>` : ''}</h3>
              <p class="job__date">${esc(j.dates)}</p>
            </div>
            <ul class="job__list">
${arr(j.points).map((p) => `              <li>${rich(p)}</li>`).join('\n')}
            </ul>
          </div>
        </article>`).join('');
  return `${pageHero(a)}
  <!-- Summary -->
  <section class="section section--tight" aria-labelledby="summary-title">
    <div class="wrap split">
      <div class="summary reveal">
        <span class="section-index">01 / Summary</span>
        <h2 id="summary-title" class="visually-hidden">Summary</h2>
${arr(a.summary).map((p) => `        <p>${esc(p)}</p>`).join('\n')}
      </div>
      <div class="card reveal" style="--i:1">
        <ul class="facts">
${arr(a.facts).map((f) => `          <li><span class="k">${esc(f.label)}</span><span class="v">${esc(f.value)}</span></li>`).join('\n')}
        </ul>
      </div>
    </div>
  </section>

  <!-- Process -->
  <section class="section" aria-labelledby="process-title">
    <div class="wrap">
      <div class="section-head reveal">
        <div>
          <span class="section-index">02 / How I work</span>
          <h2 id="process-title">${esc(a.process?.title)}</h2>
        </div>
        <p>${esc(a.process?.intro)}</p>
      </div>
      <ol class="process">
${arr(a.process?.steps).map((s, i) => `        <li class="reveal" style="--i:${i}"><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p></li>`).join('\n')}
      </ol>
    </div>
  </section>

  <!-- Experience -->
  <section class="section section--tight" id="experience" aria-labelledby="exp-title">
    <div class="wrap">
      <div class="section-head reveal">
        <div>
          <span class="section-index">03 / Experience</span>
          <h2 id="exp-title">Where I've worked.</h2>
        </div>
      </div>

      <div class="timeline has-bug">
        ${bug('INT-102', 'Caught one dropping records in the experience timeline', 'right:-4px;bottom:-34px')}
${jobs}
      </div>
    </div>
  </section>

  <!-- Education -->
  <section class="section section--tight" aria-labelledby="edu-title">
    <div class="wrap">
      <span class="section-index reveal">04 / Education</span>
      <div class="card edu reveal">
        <div class="edu__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/></svg></div>
        <div>
          <h2 id="edu-title" class="edu__title" style="font-size:var(--step-1);margin:0 0 .2rem">${esc(a.education?.degree)}</h2>
          <p>${esc(a.education?.school)}</p>
        </div>
        <p class="mono">${esc(a.education?.dates)}</p>
      </div>
    </div>
  </section>
${cta(a.cta, 'skills.html')}`;
}

function skills(c) {
  const k = c.skills;
  const filters = arr(k.areas).map((l) => `        <button class="filter" type="button" data-filter="${slug(l)}" aria-pressed="false">${esc(l)} <span class="count"></span></button>`).join('\n');
  const cards = arr(k.groups).map((g, i) => {
    const body = [];
    if (g.intro) body.push(`          <p>${esc(g.intro)}</p>`);
    if (arr(g.grid).length) body.push(`          <div class="coverage" role="list" aria-label="${esc(g.title)}">\n${arr(g.grid).map((x) => `            <div class="coverage__cell" role="listitem">${esc(x)} <span aria-hidden="true">✓</span></div>`).join('\n')}\n          </div>`);
    if (arr(g.checklist).length) body.push(`          <ul class="checklist">\n${arr(g.checklist).map((x) => `            <li>${esc(x)}</li>`).join('\n')}\n          </ul>`);
    if (arr(g.tags).length) body.push(`          <div class="tag-row">${arr(g.tags).map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>`);
    const cats = arr(g.areas).map(slug).join(' ') || 'all';
    return `
        <article class="card card--spot skill-card${g.wide ? ' skill-card--wide' : ''} reveal" data-cat="${cats}"${i % 3 ? ` style="--i:${i % 3}"` : ''}>
          <div class="skill-card__head"><h2>${esc(g.title)}</h2><span class="skill-card__badge">${esc(g.badge)}</span></div>
${body.join('\n')}
        </article>`;
  }).join('');
  return `${pageHero(k)}
  <section class="section section--tight" aria-labelledby="skills-title">
    <div class="wrap has-bug">
      <h2 id="skills-title" class="visually-hidden">Skill groups</h2>
      <div class="filters reveal" data-filters role="group" aria-label="Filter skills by area">
        <button class="filter" type="button" data-filter="all" aria-pressed="true">All <span class="count"></span></button>
${filters}
      </div>
      <p class="visually-hidden" aria-live="polite" data-filter-status></p>

      <div class="skill-grid">
${cards}
      </div>

      ${bug('INT-103', 'Patched one leaking between the skill cards', 'left:-6px;bottom:-40px')}
    </div>
  </section>
${cta(k.cta, 'contact.html')}`;
}

function contact(c) {
  const k = c.contact;
  const s = c.site;
  return `${pageHero(k)}
  <section class="section section--tight" aria-label="Contact options">
    <div class="wrap contact-grid">

      <div class="channels">
        <div class="card card--spot channel reveal" style="--i:0">
          <span class="channel__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/></svg></span>
          <span><span class="channel__k">Email</span><a class="channel__v" href="mailto:${esc(s.email)}">${esc(s.email)}</a></span>
          <button class="copy-btn" type="button" data-copy="${esc(s.email)}" aria-label="Copy email address">copy</button>
        </div>
        <div class="card card--spot channel reveal" style="--i:1">
          <span class="channel__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.1 7-12a7 7 0 00-14 0c0 5.9 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg></span>
          <span><span class="channel__k">Location</span><span class="channel__v">${esc(s.location)}</span></span>
        </div>
        <a class="card card--spot channel reveal" style="--i:2" href="${CV_FILE}" download>
          <span class="channel__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/></svg></span>
          <span><span class="channel__k">Résumé</span><span class="channel__v">Download CV (PDF)</span></span>
          <span class="channel__go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span>
        </a>
      </div>

      <div class="card reveal has-bug" style="--i:1">
        ${bug('INT-104', 'One was failing validation in the contact form', 'right:16px;top:16px')}
        <form class="form" id="contactForm" data-email="${esc(s.email)}" novalidate>
          <h2>${esc(k.formTitle)}</h2>
          <p>${esc(k.formIntro)}</p>
          <div class="field">
            <label for="name">Name</label>
            <input type="text" id="name" name="name" autocomplete="name" required aria-describedby="name-assert">
            <p class="assert" id="name-assert" aria-live="polite"></p>
          </div>
          <div class="field">
            <label for="email">Email</label>
            <input type="email" id="email" name="email" autocomplete="email" required aria-describedby="email-assert">
            <p class="assert" id="email-assert" aria-live="polite"></p>
          </div>
          <div class="field">
            <label for="message">Message</label>
            <textarea id="message" name="message" required aria-describedby="message-assert"></textarea>
            <p class="assert" id="message-assert" aria-live="polite"></p>
          </div>
          <div class="hp" aria-hidden="true"><label for="gotcha">Leave this empty</label><input type="text" id="gotcha" name="_gotcha" tabindex="-1" autocomplete="off"></div>
          <div class="form__foot">
            <button class="btn" type="submit" id="submitBtn">
              <span>Send message</span>
              <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            </button>
            <p class="form-status" id="formStatus" role="status" aria-live="polite"></p>
          </div>
        </form>
      </div>

    </div>
  </section>
`;
}

const notFound = (c) => `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found · ${esc(c.site.name)}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f2f1f5">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.dataset.theme=t}catch(e){}})();</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Geist+Mono:wght@400;500&family=Geist:wght@400..700&display=swap">
<link rel="stylesheet" href="/css/styles.css">
</head>
<body>
<main id="main" class="wrap notfound">
  <p class="eyebrow" style="justify-content:center">Error 404</p>
  <h1>No mapping found for <span class="mark is-in">this page.</span></h1>
  <p class="lede">The record you asked for doesn't exist. It's been logged for root cause analysis.</p>
  <div class="hero__actions">
    <a class="btn" href="/">Back to home</a>
    <a class="btn btn--ghost" href="/contact.html">Report it</a>
  </div>
</main>
</body>
</html>
`;

/** Renders every page from a content object. Throws on content that would break the site. */
export function render(c) {
  for (const k of ['site', 'home', 'about', 'skills', 'contact']) {
    if (!c || typeof c[k] !== 'object' || Array.isArray(c[k])) throw new Error(`content.json is missing the "${k}" section`);
  }
  if (!c.site.name) throw new Error('Site name is empty');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.site.email || '')) throw new Error('Site email is not a valid address');
  const n = c.site.name;
  return {
    'index.html': shell(c, 'index.html', `${n} · ${c.site.tagline}`, c.home.metaDescription, home(c)),
    'about.html': shell(c, 'about.html', `About · ${n}`, c.about.metaDescription, about(c)),
    'skills.html': shell(c, 'skills.html', `Skills · ${n}`, c.skills.metaDescription, skills(c)),
    'contact.html': shell(c, 'contact.html', `Contact · ${n}`, c.contact.metaDescription, contact(c)),
    '404.html': notFound(c),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8'));
  const pages = render(content);
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const [f, html] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), html);
  for (const f of STATIC) fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
  console.log(`Built ${Object.keys(pages).length} pages into public/`);
}
