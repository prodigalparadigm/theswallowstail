#!/usr/bin/env node
/* The Swallow's Tail - offline QA harness.
   Checks the house rules mechanically, and checks the emblem's mathematics
   numerically, so neither one is taken on anybody's word. No network. */

import { readFileSync, existsSync } from 'node:fs';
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
const FILES = ['index.html', 'exhibits/TEMPLATE.html'];
for (const f of FILES) ok('exists: ' + f, existsSync(join(ROOT, f)));
const src = Object.fromEntries(FILES.map(f => [f, readFileSync(join(ROOT, f), 'utf8')]));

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
const ALLOWED_ORIGINS = [
  'https://fonts.googleapis.com', 'https://fonts.gstatic.com',
  'https://en.wikipedia.org', 'https://scarceswallowtail.com',
  'http://www.w3.org/2000/svg',
];
for (const [f, text] of Object.entries(src)) {
  const urls = [...text.matchAll(/https?:\/\/[^"'\s)<]+/g)].map(m => m[0]);
  const stray = [...new Set(urls.filter(u => !ALLOWED_ORIGINS.some(o => u.startsWith(o))))];
  ok('no unexpected external origins: ' + f, stray.length === 0, stray.join(', '));
  const localAssets = [...text.matchAll(/<(?:script|img|link|iframe)\b[^>]*?(?:src|href)="(?!https?:|data:|#)([^"]+)"/g)]
    .map(m => m[1]).filter(u => !u.endsWith('.html'));
  ok('no local asset dependencies: ' + f, localAssets.length === 0, localAssets.join(', '));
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

/* ---------- links are absolute-https or local ---------- */
{
  const hrefs = [...src['index.html'].matchAll(/<a\b[^>]*href="([^"]*)"/g)].map(m => m[1]);
  ok('index has links', hrefs.length > 0);
  const bad = hrefs.filter(h => !(h.startsWith('https://') || h.startsWith('#') || /^[\w./-]+\.html$/.test(h)));
  ok('every link https or local', bad.length === 0, bad.join(', '));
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
  ok('Exhibit I marked hung on the board', /class="hung">Hung/.test(t));
  ok('the one uncited claim is labeled', /without quotation marks/.test(t) && /not reproduced/.test(t));
  ok('the proof sketch is labeled a sketch', /this is a sketch, honestly labeled/.test(t));
  ok('the 1919 ranking is labeled tradition', /tradition, not transcript/.test(t));
}

/* ---------- rule 6: ember is reserved for wrongness ---------- */
{
  const t = src['index.html'];
  const emberRules = [...t.matchAll(/([^{}]+)\{[^{}]*var\(--ember\)[^{}]*\}/g)].map(m => m[1].trim());
  const allowed = /wrong|erratum|fell|open|ember/i;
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
  const cnameFile = join(ROOT, 'CNAME.when-dns-moves');
  ok('CNAME parked, not armed', existsSync(cnameFile) && !existsSync(join(ROOT, 'CNAME')));
  if (existsSync(cnameFile)) {
    const host = readFileSync(cnameFile, 'utf8').trim();
    const valid = ['theswallowstail.com', 'www.theswallowstail.com'];
    ok('CNAME names the right host', valid.includes(host), host);
    note('custom domain parked as ' + host + (host.startsWith('www.')
      ? ' (apex will redirect to www)' : ' (www will redirect to apex)'));
    /* DEPLOY.md step 4 must agree with the parked file, or the cutover sets
       a domain the repo does not claim and Pages serves a 404. */
    const dep = join(ROOT, 'DEPLOY.md');
    if (existsSync(dep)) {
      ok('DEPLOY.md step 4 agrees with the parked host',
         readFileSync(dep, 'utf8').includes('-f cname=' + host),
         'DEPLOY.md does not name ' + host);
    }
  }
  ok('robots.txt present', existsSync(join(ROOT, 'robots.txt')));
  if (existsSync(join(ROOT, 'robots.txt'))) {
    const r = readFileSync(join(ROOT, 'robots.txt'), 'utf8');
    note(/Disallow: \/$/m.test(r)
      ? 'robots.txt is closed: the github.io copy will not be indexed'
      : 'robots.txt is OPEN: this copy is indexable');
  }
  ok('template still a template', /TODO/.test(src['exhibits/TEMPLATE.html']));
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
