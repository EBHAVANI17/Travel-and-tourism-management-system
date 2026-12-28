// Phase 6: legal pages, contact, PWA/offline, account export/delete/sign-out-everywhere, admin operations.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000', A = process.env.E2E_API || 'http://localhost:8081/api';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };

async function login(page, user, pw = 'Demo@1234') {
  await page.goto(B + '/login');
  await page.getByLabel('Username or email').fill(user);
  await page.getByLabel('Password').fill(pw);
  await page.getByRole('button', { name: /^Sign in$/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); };

  // 1. legal pages and footer
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage(); watch(page);
  for (const [path, h] of [['/privacy', 'Privacy policy'], ['/terms', 'Terms of use'], ['/refunds', 'Cancellation and refund policy'], ['/contact', /here to help/]]) {
    const r = await page.goto(B + path, { waitUntil: 'networkidle' });
    check(`${path} loads`, r.status() === 200 && await page.getByRole('heading', { level: 1, name: h }).isVisible());
  }
  check('privacy: grievance officer section', await page.goto(B + '/privacy') && await page.locator('#grievance').isVisible());
  check('refunds: free cancellation times', await (await page.goto(B + '/refunds')) && await page.getByText('until the pick-up time').isVisible());
  await page.goto(B + '/', { waitUntil: 'networkidle' });
  const footer = page.locator('footer');
  for (const l of ['Privacy', 'Terms', 'Cancellations & refunds', 'Contact us']) check(`footer link ${l}`, await footer.getByRole('link', { name: l, exact: true }).isVisible());
  await page.goto(B + '/contact', { waitUntil: 'networkidle' });
  await page.getByLabel('Your name').fill('Launch Test');
  await page.getByLabel('Email').fill('launch@example.com');
  await page.getByLabel('Your plan').fill('A weekend in Coorg for two people');
  await page.getByRole('button', { name: /Send/ }).click();
  await page.locator('[role=status], .text-navy, [class*=success]').filter({ hasText: /./ }).first().waitFor().catch(() => {});
  check('contact form sends', await page.getByText(/reply|thank/i).first().isVisible());

  // 2. PWA: manifest, service worker, offline page
  check('manifest linked', (await page.locator('link[rel=manifest]').count()) === 1);
  await page.goto(B + '/', { waitUntil: 'networkidle' });
  const swReady = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  check('service worker active', swReady);
  await page.reload({ waitUntil: 'networkidle' });
  await ctx.setOffline(true);
  await page.goto(B + '/packages').catch(() => {});
  check('offline page when no connection', await page.getByRole('heading', { name: "You're offline" }).isVisible().catch(() => false));
  await ctx.setOffline(false);

  // 3. account: details, export, sign out others, delete
  const u = 'launch' + Date.now().toString(36);
  const reg = await page.request.post(A + '/auth/register', { data: { fullName: 'Launch Tester', username: u, email: `${u}@example.com`, phone: '9811100011', password: 'Secret123' } });
  check('register test traveller', reg.ok());
  await page.request.post(A + '/auth/logout');
  await ctx.clearCookies();
  await login(page, u, 'Secret123');
  const other = await browser.newContext(); const op = await other.newPage();
  await login(op, u, 'Secret123');
  await page.goto(B + '/account', { waitUntil: 'networkidle' });
  check('account page shows details', await page.getByText(`${u}@example.com`).isVisible() && await page.getByText('Traveller', { exact: true }).isVisible());
  check('navbar avatar links to account', (await page.locator('header').getByRole('link', { name: 'Your account' }).getAttribute('href')) === '/account');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download', exact: true }).click()]);
  const data = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  check('export downloads my data', data.profile.username === u && Array.isArray(data.packageBookings) && dl.suggestedFilename().startsWith('travvy-my-data-'));
  await page.waitForTimeout(1100);
  await page.getByRole('button', { name: 'Sign out others' }).click();
  await page.getByText(/signed out on every other device/).waitFor();
  await page.waitForTimeout(300);
  const otherMe = await op.request.get(A + '/auth/me');
  check('other device signed out', otherMe.status() === 204);
  check('this device still signed in', (await page.request.get(A + '/auth/me')).status() === 200);
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.getByLabel('Enter your password to confirm').fill('wrong-pass');
  await page.getByRole('button', { name: 'Delete for good' }).click();
  await page.getByText("That password isn't right.").waitFor();
  check('wrong password refused', true);
  await page.getByLabel('Enter your password to confirm').fill('Secret123');
  await page.getByRole('button', { name: 'Delete for good' }).click();
  await page.getByRole('heading', { name: 'Your account is deleted' }).waitFor();
  check('account deleted and signed out', (await page.request.get(A + '/auth/me')).status() === 204 && await page.getByRole('link', { name: 'Sign in' }).first().isVisible());
  await page.screenshot({ path: OUT + '/acc-deleted.png' });

  // partner: no self-delete, told to write in
  const pctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const pp = await pctx.newPage(); watch(pp);
  await login(pp, 'stays');
  await pp.goto(B + '/account', { waitUntil: 'networkidle' });
  check('partner sees contact-us for closing', await pp.getByText(/our team closes them/).isVisible() && !(await pp.getByRole('button', { name: 'Delete my account' }).count()));

  // 4. admin operations
  const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const ap = await actx.newPage(); watch(ap);
  await login(ap, 'admin');
  await ap.goto(B + '/admin', { waitUntil: 'networkidle' });
  await ap.getByRole('tab', { name: /Operations/ }).click();
  check('ops: setup cards', await ap.getByText('Demo checkout: no real money').isVisible() && await ap.getByText(/emails are only written to the log/).isVisible());
  check('ops: nothing failed', await ap.getByText('Nothing failed. Every message went out.').isVisible());
  await ap.screenshot({ path: OUT + '/admin-ops.png', fullPage: true });

  // 5. navbar never wraps; legal pages fit on a phone
  for (const w of [1024, 1280, 1440]) {
    await ap.setViewportSize({ width: w, height: 800 });
    await ap.goto(B + '/', { waitUntil: 'networkidle' });
    const h = await ap.locator('header').first().evaluate(el => el.getBoundingClientRect().height);
    check(`admin navbar one line at ${w}px (${Math.round(h)}px)`, h < 100);
  }
  const m = await browser.newContext({ ...devices['iPhone 13'] }); const mp = await m.newPage(); watch(mp);
  for (const path of ['/privacy', '/terms', '/refunds', '/contact']) {
    await mp.goto(B + path, { waitUntil: 'networkidle' });
    const over = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`mobile ${path} no sideways scroll`, over <= 1);
  }

  const real = errors.filter(e => !/tile\.openstreetmap|Failed to load resource|ERR_|403|401|net::|status of 4/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 5).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
})().catch(e => { console.error(e.message.slice(0, 1500)); console.log('SOME FAILED'); process.exit(1); });
