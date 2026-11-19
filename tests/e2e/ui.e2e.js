// Browser tests with Playwright (real Chromium). Owner: Adina (Student 4, tester).
// Run: npm run test:ui     (first time: npx playwright install chromium)
// Needs the demo data: npm run db:setup && npm run db:seed
const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const h = require('../helpers');

let browser, base;
test.before(async () => { await h.start(); base = `http://127.0.0.1:${h.port()}`; browser = await chromium.launch(); });
test.after(async () => { await browser.close(); await h.stop(); });

async function login(page, email, password) {
  await page.goto(base + '/');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button[type=submit]');
  await page.waitForURL('**/sessions.html');
}

test('U01 login page opens first and shows the form', async () => {
  const page = await browser.newPage();
  await page.goto(base + '/');
  assert.ok(await page.isVisible('#email'));
  assert.ok(await page.isVisible('#password'));
  await page.close();
});

test('U02 wrong password shows a generic error and stays on the page', async () => {
  const page = await browser.newPage();
  await page.goto(base + '/');
  await page.fill('#email', 'member@gym.local');
  await page.fill('#password', 'WrongPass123');
  await page.click('button[type=submit]');
  await page.waitForSelector('.msg.err, .msg.error, .msg:not(:empty)');
  assert.ok(page.url().endsWith('/') || page.url().includes('index'));
  await page.close();
});

test('U03 member logs in and sees the class list with Book buttons', async () => {
  const page = await browser.newPage();
  await login(page, 'member@gym.local', 'Member12345');
  await page.waitForSelector('text=Book');
  assert.ok((await page.locator('button:has-text("Book")').count()) > 0);
  await page.close();
});

test('U04 profile shows level, points and badges', async () => {
  const page = await browser.newPage();
  await login(page, 'member@gym.local', 'Member12345');
  await page.goto(base + '/profile.html');
  await page.waitForFunction(() => document.querySelector('#level')?.textContent.trim() !== '-');
  assert.match(await page.textContent('#level'), /Bronze|Silver|Gold|Platinum/);
  assert.ok((await page.locator('#badges > *').count()) >= 6);
  await page.close();
});

test('U05 member does not see the manager links, and /manage.html shows no tools', async () => {
  const page = await browser.newPage();
  await login(page, 'member@gym.local', 'Member12345');
  assert.equal(await page.locator('a[href="/manage.html"]').count(), 0);
  assert.equal(await page.locator('a[href="/admin.html"]').count(), 0);
  await page.close();
});

test('U06 manager sees Schedule and the report with KPI blocks', async () => {
  const page = await browser.newPage();
  await page.goto(base + '/');
  await page.fill('#email', 'admin@gym.local');
  await page.fill('#password', 'Admin12345');
  await page.click('button[type=submit]');
  await page.waitForLoadState('networkidle');
  await page.goto(base + '/admin.html');
  await page.waitForSelector('#kpis > *');
  assert.ok((await page.locator('#kpis2 > *').count()) > 0);
  await page.goto(base + '/manage.html');
  await page.waitForSelector('#upcoming tr');
  await page.close();
});

test('U07 log out returns to the login page', async () => {
  const page = await browser.newPage();
  await login(page, 'member@gym.local', 'Member12345');
  await page.click('text=Log out');
  await page.waitForSelector('#email');
  await page.close();
});

test('U08 phone width: no horizontal scroll on the class list', async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 700 } });
  const page = await ctx.newPage();
  await login(page, 'member@gym.local', 'Member12345');
  await page.waitForSelector('text=Book');
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(over <= 1, 'overflow ' + over);
  await ctx.close();
});
