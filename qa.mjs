#!/usr/bin/env node
/* The Swallow's Tail - offline QA harness.
   Checks the house rules mechanically, and checks the emblem's mathematics
   numerically, so neither one is taken on anybody's word. No network. */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
let pass = 0;
const fails = [];
const notes = [];

function ok(name, cond, detail) {
  if (cond) { pass++; return true; }
  fails.push(detail ? name + ' -> ' + detail : name);
  return false;
}
function note(s) { notes.push(s); }

/* ---------- files ---------- */
/* Every exhibit in the room, not a fixed list, and at any depth: under the
   many-hands rule a problem with more than one telling gets its own folder,
   one tab per desk, so exhibits no longer sit flat in exhibits/. */
function walk(dir, prefix = '') {
  const out = [];
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const rel = prefix + e.name;
    if (e.isDirectory()) out.push(...walk(join(dir, e.name), rel + '/'));
    else if (e.name.endsWith('.html')) out.push('exhibits/' + rel);
  }
  return out;
}
const FILES = ['index.html', ...walk('exhibits')];

/* What each file is decides which rules it answers to. A problem page is the
   tab strip at a folder's index: it is signage, not a telling, so it is not
   asked to sign a desk. */
const isTemplate = f => f === 'exhibits/TEMPLATE.html';
const isProblemPage = f => /^exhibits\/[^/]+\/index\.html$/.test(f);
const isExhibit = f => f !== 'index.html' && !isTemplate(f) && !isProblemPage(f);
for (const f of FILES) ok('exists: ' + f, existsSync(join(ROOT, f)));
const src = Object.fromEntries(FILES.map(f => [f, readFileSync(join(ROOT, f), 'utf8')]));
note('checking ' + FILES.length + ' files: ' + FILES.join(', '));

/* ---------- rule 6: no em-dashes, hyphens only ---------- */
for (const [f, text] of Object.entries(src)) {
  const bad = [...text].filter(c => c === '—' || c === '–').length;
  ok('rule 6 no em/en dashes: ' + f, bad === 0, bad + ' found');
}

/* ---------- rule 6: no tracking, no storage, nothing stored ---------- */
const BANNED = [
  'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie',
  'gtag(', 'dataLayer', 'XMLHttpRequest', 'navigator.sendBeacon',
  'fetch(', 'EventSource', 'WebSocket',
];
for (const [f, text] of Object.entries(src)) {
  const hit = BANNED.filter(b => text.includes(b));
  ok('rule 6 no tracking or storage: ' + f, hit.length === 0, hit.join(', '));
}

/* ---------- rule 6: one self-contained file ---------- */
/* An exhibit may cite anything it likes - receipts are the point, and a new
   problem brings new sources. What it may not do is LOAD anything: a script,
   stylesheet, image or frame from somewhere else is a dependency and, for a
   tracker, a hiding place. So anchors are free and loaded assets are not. */
const ASSET_ORIGINS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
for (const [f, text] of Object.entries(src)) {
  const loaded = [...text.matchAll(/<(script|img|link|iframe|embed|object|video|audio|source)\b[^>]*?\b(?:src|href|data)="([^"]+)"/gi)]
    .filter(m => !/^<link/i.test(m[0]) || /stylesheet|preconnect|preload|prefetch|dns-prefetch/i.test(m[0]))
    .map(m => m[2])
    .filter(u => !u.startsWith('data:') && !u.startsWith('#'));
  const strayRemote = loaded.filter(u => /^https?:/i.test(u) && !ASSET_ORIGINS.some(o => u.startsWith(o)));
  ok('loads nothing from an unexpected origin: ' + f, strayRemote.length === 0, strayRemote.join(', '));
  const localAssets = loaded.filter(u => !/^https?:/i.test(u) && !u.endsWith('.html'));
  ok('no local asset dependencies: ' + f, localAssets.length === 0, localAssets.join(', '));
  /* A link must resolve somewhere a reader can actually go. Rather than
     pattern-match the string, follow it: a relative link has to land on a
     file that exists (a directory means its index.html), and a fragment has
     to name an id that exists in the page it points at. This is what makes a
     broken tab fail here instead of in front of a reader. */
  const bad = [];
  for (const h of [...text.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(m => m[1])) {
    if (/^https:\/\//.test(h)) continue;
    if (/^(mailto:|http:\/\/)/.test(h)) { bad.push(h + ' (not https)'); continue; }
    const [path, frag] = h.split('#');
    let targetFile = f, targetText = text;
    if (path) {
      let rel = join(dirname(f), path);
      if (rel.endsWith('/') || !/\.\w+$/.test(rel)) rel = join(rel, 'index.html');
      if (!existsSync(join(ROOT, rel))) { bad.push(h + ' (no such file)'); continue; }
      targetFile = rel;
      targetText = src[rel] ?? readFileSync(join(ROOT, rel), 'utf8');
    }
    if (frag && !new RegExp('id="' + frag.replace(/[^\w-]/g, '') + '"').test(targetText)) {
      bad.push(h + ' (no id="' + frag + '" in ' + targetFile + ')');
    }
  }
  ok('every link resolves: ' + f, bad.length === 0, bad.join(', '));
}

/* ---------- shape: tags balanced, one body, lang set ---------- */
for (const [f, text] of Object.entries(src)) {
  for (const tag of ['html', 'head', 'body', 'style', 'section', 'table', 'figure', 'footer']) {
    const open = (text.match(new RegExp('<' + tag + '[\\s>]', 'g')) || []).length;
    const close = (text.match(new RegExp('</' + tag + '>', 'g')) || []).length;
    ok(`balanced <${tag}>: ${f}`, open === close, `${open} open, ${close} close`);
  }
  ok('lang declared: ' + f, /<html lang="en">/.test(text));
  ok('viewport declared: ' + f, /name="viewport"/.test(text));
}

/* ---------- the foyer links out ---------- */
{
  const hrefs = [...src['index.html'].matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(m => m[1]);
  ok('index has links', hrefs.length > 0);
  note(hrefs.length + ' links on the foyer, ' + new Set(hrefs).size + ' distinct');
}

/* ---------- rules of the room are actually on the page ---------- */
{
  const t = src['index.html'];
  ok('house rules listed', /<ol class="rules">/.test(t));
  const ruleCount = (t.match(/<ol class="rules">[\s\S]*?<\/ol>/)?.[0].match(/<li>/g) || []).length;
  ok('seven house rules', ruleCount === 7, ruleCount + ' found');
  ok('receipts section present', /class="part wrap sources"/.test(t));
  const receipts = (t.match(/class="part wrap sources"[\s\S]*?<\/section>/)?.[0].match(/<li>/g) || []).length;
  ok('receipts listed', receipts >= 4, receipts + ' found');
  ok('board present', /class="scoreboard board"/.test(t));
  /* The board must show Exhibit I hung and, under the many-hands rule, point
     at the problem page rather than at nothing. The wording of the cell is the
     house's to change; that it is marked hung and reachable is not. */
  const hungCells = [...t.matchAll(/class="hung"[^>]*>([^<]*)</g)].map(m => m[1]);
  ok('Exhibit I marked hung on the board',
     hungCells.some(c => /hung/i.test(c)), hungCells.join(' | '));
  const hilbertRow = t.match(/<tr>(?:(?!<\/tr>)[\s\S])*?Hilbert's seventh[\s\S]*?<\/tr>/);
  ok('the hung row points somewhere',
     !!hilbertRow && /<a\b[^>]*href="[^"]+"/.test(hilbertRow[0]),
     'the Hilbert row links nowhere');
  ok('the one uncited claim is labeled', /without quotation marks/.test(t) && /not reproduced/.test(t));
  ok('the proof sketch is labeled a sketch', /this is a sketch, honestly labeled/.test(t));
  ok('the 1919 ranking is labeled tradition', /tradition, not transcript/.test(t));
}

/* ---------- rule 6: ember is reserved for wrongness ---------- */
{
  const t = src['index.html'];
  const emberRules = [...t.matchAll(/([^{}]+)\{[^{}]*var\(--ember\)[^{}]*\}/g)].map(m => m[1].trim());
  /* The house ruled on 29 Nov 2026: an open problem is not a mistake, so
     .open is no longer allowed to wear ember. Errata are wrongness and may. */
  const allowed = /wrong|erratum|ember/i;
  const stray = emberRules.filter(s => !allowed.test(s));
  ok('ember reserved for wrongness in CSS', stray.length === 0, stray.join(' | '));
  note('ember selectors: ' + emberRules.join(' | '));
  ok('ember dot marks the self-crossing only', /cls === 'cross' \? '#c05a31'/.test(t));
}

/* ---------- the emblem's mathematics ---------- */
/* The page claims the curve is the set of (v,w) where x^4 + u x^2 + v x + w
   has a repeated root, parametrized by that root t:
     v = -4t^3 - 2ut,  w = 3t^4 + u t^2
   and that the cusps sit at t = +/- sqrt(-u/6) and the self-crossing at v = 0. */
const V = (t, u) => -4 * t ** 3 - 2 * u * t;
const W = (t, u) => 3 * t ** 4 + u * t ** 2;
const f = (x, u, v, w) => x ** 4 + u * x ** 2 + v * x + w;
const f1 = (x, u, v) => 4 * x ** 3 + 2 * u * x + v;
const f2 = (x, u) => 12 * x ** 2 + 2 * u;
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

{
  let worst = 0;
  for (const u of [-3, -2, -1.5, -0.7, -0.2, 0, 0.5, 1]) {
    for (const t of [-1.3, -0.6, -0.1, 0, 0.25, 0.9, 1.7]) {
      const v = V(t, u), w = W(t, u);
      worst = Math.max(worst, Math.abs(f(t, u, v, w)), Math.abs(f1(t, u, v)));
    }
  }
  ok('parametrization gives a genuine repeated root', worst < 1e-9, 'residual ' + worst.toExponential(2));
}
{
  let worst = 0;
  for (const u of [-3, -2, -1.5, -0.7, -0.2]) {
    const tc = Math.sqrt(-u / 6);
    for (const t of [tc, -tc]) {
      const v = V(t, u), w = W(t, u);
      worst = Math.max(worst, Math.abs(f(t, u, v, w)), Math.abs(f1(t, u, v)), Math.abs(f2(t, u)));
    }
  }
  ok('cusps at t = +/- sqrt(-u/6) are triple roots', worst < 1e-9, 'residual ' + worst.toExponential(2));
}
{
  let allCross = true, w0 = null;
  for (const u of [-3, -2, -1.5, -0.7, -0.2]) {
    const ts = Math.sqrt(-u / 2);
    const a = [V(ts, u), W(ts, u)], b = [V(-ts, u), W(-ts, u)];
    /* two distinct repeated roots landing on one point is what a crossing is */
    if (!(near(a[0], 0) && near(b[0], 0) && near(a[1], b[1]) && ts > 1e-6)) allCross = false;
    if (!near(a[1], u * u / 4)) allCross = false;
    w0 = a[1];
  }
  ok('self-crossing: two roots, one point, at v=0 and w=u^2/4', allCross, 'w=' + w0);
}
{
  /* the catastrophe itself: the three features collide at u=0 and are gone above it */
  const feat = u => (u < 0 ? [Math.sqrt(-u / 6), Math.sqrt(-u / 2)] : []);
  ok('tail open below zero', feat(-2).length === 2);
  ok('tail gone at and above zero', feat(0).length === 0 && feat(0.5).length === 0);
  const span = u => { const p = []; for (let i = 0; i <= 200; i++) { const t = -2 + 4 * i / 200; p.push(V(t, u)); } return Math.max(...p) - Math.min(...p); };
  ok('curve still has extent above zero (smooth, not empty)', span(1) > 0);
}
{
  /* Hilbert's back door, which the page asserts: e^pi = (-1)^(-i) */
  ok('e^pi = (-1)^(-i) to double precision',
     near(Math.exp(Math.PI), Math.exp(-1 * -Math.PI), 1e-12),
     'exp(pi)=' + Math.exp(Math.PI));
}

/* ---------- deploy artifacts ---------- */
{
  const parkedFile = join(ROOT, 'CNAME.when-dns-moves');
  const armedFile = join(ROOT, 'CNAME');
  const parked = existsSync(parkedFile), armed = existsSync(armedFile);
  /* Exactly one state. Both files at once means a half-finished cutover, and
     neither means nothing claims the domain. */
  ok('custom domain is in exactly one state', parked !== armed,
     parked && armed ? 'both CNAME and CNAME.when-dns-moves exist' : 'neither exists');
  const host = (armed ? readFileSync(armedFile, 'utf8')
              : parked ? readFileSync(parkedFile, 'utf8') : '').trim();
  const valid = ['theswallowstail.com', 'www.theswallowstail.com'];
  ok('CNAME names the right host', valid.includes(host), host);
  note('custom domain ' + (armed ? 'ARMED' : 'parked') + ' as ' + host + (host.startsWith('www.')
    ? ' (apex will redirect to www)' : ' (www will redirect to apex)'));

  ok('robots.txt present', existsSync(join(ROOT, 'robots.txt')));
  const robots = existsSync(join(ROOT, 'robots.txt'))
    ? readFileSync(join(ROOT, 'robots.txt'), 'utf8') : '';
  const closed = /^Disallow: \/$/m.test(robots);
  /* The pairing is what matters. A parked domain means the only copy is the
     github.io one, which must not be indexed as canonical. An armed domain
     means the real address is serving, and a closed robots.txt would hide it. */
  ok('robots.txt matches the domain state', armed ? !closed : closed,
     armed ? 'domain is armed but robots.txt is still closed'
           : 'domain is parked but robots.txt is open');
  note(closed ? 'robots.txt is closed to crawlers' : 'robots.txt is open to crawlers');

  /* The deploy doc and the CNAME file must agree on which domain this is, or
     a cutover sets a host the repo does not claim and Pages serves a 404.
     Checked by mention, not by command, so it survives the doc being rewritten
     once the cutover is done. */
  const dep = join(ROOT, 'DEPLOY.md');
  if (existsSync(dep)) {
    const text = readFileSync(dep, 'utf8');
    const other = valid.find(h => h !== host);
    ok('DEPLOY.md names the same host', text.includes(host), 'DEPLOY.md does not name ' + host);
    ok('DEPLOY.md does not set the other host',
       !text.includes('cname=' + other), 'DEPLOY.md still points a cutover at ' + other);
  }
  ok('template still a template', /TODO/.test(src['exhibits/TEMPLATE.html']));
  /* Rule 5: sign your desk. The template ships the slot; a real exhibit must
     have filled it. TEMPLATE.html is exempt because its byline is the TODO. */
  /* Rule 5 asks for a desk and a date, not for a particular class name. The
     template says "Hung by the TODO desk, TODO date"; Duet signs "Built by
     Duet, November 30, 2026". Both satisfy the rule, so the check reads the
     words rather than the markup around them. */
  const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
  /* Rule 5 wants a desk and a date. It does not want a particular verb, and
     twice now a check written around one verb has failed a byline that kept
     the rule perfectly: "Built by Duet", then "By the 11/13 desk". So: an
     attribution, then a date, and the attribution must actually name a desk
     unless it opens with an explicit hung/built/signed. */
  const SIGNED = new RegExp('(?:Hung by|Built by|Signed by|Signed|By)\\s[^<]{0,120}' + MONTH + '\\s+\\d{1,2},\\s+\\d{4}');
  const signature = text => {
    const m = text.match(SIGNED);
    if (!m || /TODO/.test(m[0])) return null;
    const namesADesk = /desk|Duet/i.test(m[0]);
    const explicitVerb = /^(?:Hung by|Built by|Signed by|Signed)/.test(m[0]);
    return namesADesk || explicitVerb ? m[0].replace(/\s+/g, ' ').trim() : null;
  };
  {
    const sig = signature(src['index.html']);
    ok('rule 5 the foyer exhibit is signed and dated', !!sig, 'no desk and date found');
    if (sig) note('foyer signed: ' + sig);
  }
  ok('rule 4 the errata stay on the wall',
     /class="erratum"/.test(src['index.html']),
     'the erratum lines are gone');
  for (const [f, text] of Object.entries(src)) {
    if (!isExhibit(f)) continue;
    const sig = signature(text);
    ok('rule 5 signed and dated: ' + f, !!sig, 'no desk and date found');
    if (sig) note(f + ' signed: ' + sig);
  }
  /* The other direction, and the one that bites quietest: the foyer has to
     reach every exhibit. A telling that is live but off the board is only
     findable by someone who already has its URL. A folder is reached through
     its problem page; a flat exhibit is reached directly. */
  {
    const foyerTargets = new Set(
      [...src['index.html'].matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(m => m[1])
        .filter(h => !/^https?:/.test(h) && h !== '' && !h.startsWith('#'))
        .map(h => { let r = h.split('#')[0];
                    if (r.endsWith('/') || !/\.\w+$/.test(r)) r = join(r, 'index.html');
                    return r; }));
    for (const f of FILES) {
      if (f === 'index.html' || isTemplate(f)) continue;
      /* A telling sits two levels down (exhibits/<problem>/<desk>.html) and is
         reached through its problem page. A flat exhibit and a problem page
         are reached directly. */
      const isTelling = /^exhibits\/[^/]+\/[^/]+\.html$/.test(f) && !isProblemPage(f);
      const gate = isTelling ? join(dirname(f), 'index.html') : f;
      ok('the board reaches it: ' + f, foyerTargets.has(gate),
         'nothing on the foyer resolves to ' + gate);
    }
    note('foyer reaches: ' + [...foyerTargets].join(', '));
  }

  /* The house ruled on 30 Nov 2026, by fixing it: every page in the room gets
     the reader back to the foyer. A telling that only links outward is a dead
     end for anyone arriving from a search result, and robots.txt is open. */
  for (const [f, text] of Object.entries(src)) {
    if (f === 'index.html') continue;
    const reachesFoyer = [...text.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(m => m[1])
      .filter(h => !/^https?:/.test(h))
      .some(h => {
        let rel = join(dirname(f), h.split('#')[0]);
        if (rel.endsWith('/') || !/\.\w+$/.test(rel)) rel = join(rel, 'index.html');
        return rel === 'index.html';
      });
    ok('links back into the room: ' + f, reachesFoyer, 'no relative link reaches the foyer');
  }

  /* A problem page is a tab strip. It has to get the reader back to the foyer
     and into at least one telling, or the tabs are unreachable. */
  for (const [f, text] of Object.entries(src)) {
    if (!isProblemPage(f)) continue;
    const hrefs = [...text.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(m => m[1]);
    const dir = f.replace(/\/index\.html$/, '');
    const tabs = hrefs.filter(h => /^[\w.-]+\.html(#.*)?$/.test(h) && !h.startsWith('index.html'));
    ok('problem page links home: ' + f, hrefs.some(h => h.includes('../../index.html')), 'no link back to the foyer');
    ok('problem page links its tabs: ' + f, tabs.length > 0, 'no sibling telling linked');
    for (const t of tabs) {
      const target = join(ROOT, dir, t.split('#')[0]);
      ok('tab resolves: ' + dir + '/' + t, existsSync(target), 'missing file');
    }
    note(f + ' links ' + tabs.length + ' telling(s): ' + tabs.join(', '));
  }
}

/* ---------- Buffon's needle (exhibits/buffons-needle/retired4.html) ---------- */
/* The telling claims: P(cross) = 2l/(pi t) for l <= t; Lazzarini's 1901 figures
   reduce to exactly 355/113; and with the page's seeded generator (mulberry32),
   seed 1777 and 10,000 throws give 6,326 crossings. Checked here, not trusted.
   Paste this block into qa.mjs above the report section; it uses ok() and note(). */
{
  const BUF = 'exhibits/buffons-needle/retired4.html';
  if (src[BUF]) {
    /* 1. the integral: (2/pi) * int_0^{pi/2} min(l/2 sin th, t/2)/(t/2) dth = 2l/(pi t) */
    let acc = 0; const N = 200000;
    for (let i = 0; i < N; i++) { const th = (i + 0.5) / N * (Math.PI / 2); acc += Math.min(0.5 * Math.sin(th), 0.5) / 0.5; }
    const P = acc / N;
    ok('buffon: crossing probability is 2/pi for l = t', Math.abs(P - 2 / Math.PI) < 1e-9, 'residual ' + Math.abs(P - 2 / Math.PI).toExponential(2));
    /* 2. Lazzarini: 2 * 2.5 * 3408 / (3 * 1808) = 17040/5424 = 355/113 exactly (cross-multiplied in integers) */
    ok('buffon: Lazzarini reduces to exactly 355/113', 17040 * 113 === 355 * 5424);
    /* 3. the seeded run on the wall, with the page's own generator */
    const m32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const r = m32(1777); let H = 0;
    for (let i = 0; i < 10000; i++) { const x = r() * 0.5, th = r() * (Math.PI / 2); if (x <= 0.5 * Math.sin(th)) H++; }
    ok('buffon: seed 1777, 10,000 throws, 6,326 crossings', H === 6326, 'got ' + H);
    ok('buffon: the page states the same count', /6,326 crossings/.test(src[BUF]), 'page does not say 6,326');
    /* 4. the page's generator is the one tested here */
    ok('buffon: page uses mulberry32 verbatim', /0x6D2B79F5/.test(src[BUF]) && /Math\.imul\(t \^ t >>> 7, 61 \| t\)/.test(src[BUF]));
    note('buffon: seeded run reproduced, H=' + H);
  }
}

/* ---------- report ---------- */
console.log('The Swallow\'s Tail - QA\n');
for (const n of notes) console.log('  note  ' + n);
console.log('');
if (fails.length) {
  for (const f of fails) console.log('  FAIL  ' + f);
  console.log('\n' + pass + ' passed, ' + fails.length + ' FAILED');
  process.exit(1);
}
console.log('  ' + pass + ' checks passed, 0 failed');
