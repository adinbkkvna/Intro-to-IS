// Frontend tests (static checks, no browser). Owner: Adina (Student 4, tester).
// They read the real files and the pages served by the real server.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const h = require('./helpers');
const url = (p) => `http://127.0.0.1:${h.port()}${p}`;

const PUB = path.join(__dirname, '..', 'public');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const PAGES = ['index', 'register', 'sessions', 'trainers', 'profile', 'admin', 'manage'];

test.before(h.start);
test.after(h.stop);

test('F00 the old /login.html link redirects to the login page', async () => {
  const res = await fetch(url('/login.html'));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /url=\//);
});

test('F01 every page is served with status 200 and is HTML', async () => {
  for (const p of PAGES) {
    const res = await fetch(url(p === 'index' ? '/' : `/${p}.html`));
    assert.equal(res.status, 200, p);
    assert.match(res.headers.get('content-type') || '', /text\/html/, p);
  }
});

test('F02 every page loads app.js and the stylesheet, and both files exist', () => {
  for (const p of PAGES) {
    const html = read(`${p}.html`);
    assert.match(html, /src="\/js\/app\.js"/, p);
    assert.match(html, /href="\/css\/styles\.css"/, p);
  }
  assert.ok(fs.existsSync(path.join(PUB, 'js/app.js')));
  assert.ok(fs.existsSync(path.join(PUB, 'css/styles.css')));
});

test('F03 every page has data-page, a nav container, a title and no inline script', () => {
  for (const p of PAGES) {
    const html = read(`${p}.html`);
    assert.match(html, /data-page="[a-z]+"/, p);
    assert.match(html, /id="nav"/, p);
    assert.match(html, /<title>[^<]+<\/title>/, p);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, `${p}: inline script is blocked by CSP`);
    assert.doesNotMatch(html, /\son[a-z]+="/i, `${p}: inline event handler`);
  }
});

test('F04 app.js never uses innerHTML, eval or document.write (XSS defence)', () => {
  const js = read('js/app.js').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML/);
  assert.doesNotMatch(js, /\beval\(|new Function\(|document\.write/);
});

test('F05 profile page has all blocks of the user page', () => {
  const html = read('profile.html');
  for (const id of ['level', 'points', 'attended', 'streak', 'badges', 'upcoming', 'pay-buttons',
    'payments', 'unread', 'bookings']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
});

test('F06 manager page has the create form, the class table and the attendance list', () => {
  const html = read('manage.html');
  assert.match(html, /data-page="manage"/);
  for (const id of ['form', 'class_id', 'trainer_id', 'room_id', 'start_time', 'upcoming', 'past']) assert.match(html, new RegExp(`id="${id}"`), id);
});

test('F07 manager report page has KPI blocks, by-class, by-trainer and revenue', () => {
  const html = read('admin.html');
  for (const id of ['kpis', 'kpis2', 'by-class', 'by-trainer', 'revenue']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
});

test('F08 stylesheet keeps the black and red theme', () => {
  const css = read('css/styles.css');
  assert.match(css, /--red\s*:\s*#[0-9a-f]{6}/i);
  assert.match(css, /--bg\s*:\s*#0[0-9a-f]{5}/i);
  assert.match(css, /--red\s*:\s*#e1/i);
  assert.match(css, /@media\s*\(max-width/, 'responsive rules exist');
});

test('F09 the page script has client routes for all pages', () => {
  const js = read('js/app.js');
  for (const p of ['register', 'sessions', 'trainers', 'profile', 'admin', 'manage']) {
    assert.ok(js.includes(p), `app.js mentions ${p}`);
  }
});

test('F10 login form has email and password fields with correct types', () => {
  const html = read('index.html');
  assert.match(html, /type="email"/);
  assert.match(html, /type="password"/);
  assert.match(html, /autocomplete="current-password"/);
  const reg = read('register.html');
  assert.match(reg, /autocomplete="new-password"/);
});

test('F11 server sends security headers with the pages (CSP, no sniffing)', async () => {
  const res = await fetch(url('/'));
  assert.ok(res.headers.get('content-security-policy'));
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('F12 payment UI never asks for card data', () => {
  for (const p of PAGES) {
    const html = read(`${p}.html`);
    assert.doesNotMatch(html, /card[-_ ]?number|cvv|cvc|autocomplete="cc-/i, p);
  }
  assert.doesNotMatch(read('js/app.js'), /card[-_ ]?number|cvv|cvc/i);
});

test('F13 profile page has the subscription block and the rating message area', () => {
  const html = read('profile.html');
  for (const id of ['sub-badge', 'auto-renew', 'sub-msg', 'rate-msg']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /Your rating/);
});

test('F14 manager report has the subscriptions table, its filter and the feedback table', () => {
  const html = read('admin.html');
  for (const id of ['sub-filter', 'members', 'feedback', 'low-only']) assert.match(html, new RegExp(`id="${id}"`), id);
});

test('F15 stars are drawn with text and CSS, and the rating form limits the comment to 300', () => {
  const js = read('js/app.js');
  assert.match(js, /function stars\(/);
  assert.match(js, /maxlength: '300'/);
  assert.match(read('css/styles.css'), /\.stars\s*\{/);
});

test('F16 the trainers page script loads reviews from the API', () => {
  assert.match(read('js/app.js'), /\/reviews\/trainer\//);
});

test('F17 profile has the partial payment choice and the next class card', () => {
  const html = read('profile.html');
  for (const id of ['pay-part', 'next-class', 'next-card']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /value="0\.5"/);
  assert.match(html, /value="0\.25"/);
});

test('F18 the class list has filters: class, trainer, time of day, free places', () => {
  assert.match(read('sessions.html'), /id="filters2"/);
  const js = read('js/app.js');
  for (const id of ['f-trainer', 'f-time', 'f-free']) assert.ok(js.includes(id), id);
});
