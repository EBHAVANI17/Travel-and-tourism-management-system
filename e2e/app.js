// The phone app: its own layout on the site, the home screen, and the pages that live inside the app.
// Needs the demo stack; the opening pages need Node only (mobile/prepare.mjs). See e2e/README.md.
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const OUT = process.env.E2E_OUT || 'e2e-output';
fs.mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000', A = process.env.E2E_API || 'http://localhost:8081/api';
const MOBILE = path.join(__dirname, '../mobile');
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); };
  const pixel = devices['Pixel 7'];

  // an ordinary phone browser keeps the website
  const web = await browser.newContext({ ...pixel }); const w = await web.newPage(); watch(w);
  await w.goto(B + '/', { waitUntil: 'networkidle' });
  check('website: no tab bar, footer stays, home page stays', !(await w.getByRole('navigation', { name: 'App' }).isVisible()) && await w.locator('footer').isVisible() && new URL(w.url()).pathname === '/');
  await web.close();

  const ctx = await browser.newContext({ ...pixel, userAgent: pixel.userAgent + ' TravvyApp/1.0' });
  await ctx.addInitScript(() => { window.TravvyAndroid = { keepAwake: (on) => { (window.awake ??= []).push(on); } }; });
  const page = await ctx.newPage(); watch(page); page.setDefaultTimeout(12000);
  const bar = page.getByRole('navigation', { name: 'App' });
  const tab = (name) => bar.getByRole('link', { name });
  const lit = () => bar.locator('[aria-current=page]').innerText();

  // the app opens at sign-in, and nothing but the legal and help pages shows without it
  await page.goto(B + '/', { waitUntil: 'networkidle' }); await page.waitForURL(B + '/login?next=%2Fapp');
  check('app: opens at sign-in', await page.getByLabel('Username or email').isVisible());
  check('app: no tabs or menu before signing in', !(await bar.isVisible()) && !(await page.getByRole('button', { name: 'Menu' }).isVisible()) && !(await page.locator('footer').isVisible()));
  check('app: sign-in fits the screen', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.screenshot({ path: OUT + '/app-sign-in.png' });
  let shut = true;
  for (const p of ['/app', '/explore?show=food', '/packages', '/stays', '/rentals', '/guide', '/saved', '/directions', '/trips', '/account']) { await page.goto(B + p); if (page.url() !== `${B}/login?next=${encodeURIComponent(p)}`) { shut = false; console.log('  ' + p + ' -> ' + page.url()); } }
  check('app: every other page asks to sign in', shut);
  let open = true;
  for (const p of ['/privacy', '/terms', '/contact', '/register']) { await page.goto(B + p, { waitUntil: 'networkidle' }); if (new URL(page.url()).pathname !== p) { open = false; console.log('  ' + p + ' -> ' + page.url()); } }
  check('app: privacy, terms, help and sign-up are open', open);

  // a new traveller signs up in the app
  await page.goto(B + '/', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Create an account' }).click(); await page.waitForURL(/\/register\?next=%2Fapp/);
  const u = 'app' + Date.now().toString(36);
  for (const [k, v] of Object.entries({ fullName: 'Appu Tester', username: u, email: `${u}@example.com`, phone: '9811100022', password: 'Secret123', confirm: 'Secret123' })) await page.locator(`input[name=${k}]`).fill(v);
  await page.getByRole('button', { name: 'Create account' }).click(); await page.waitForURL(B + '/app'); await bar.waitFor();
  check('app: signing up opens the home', true);
  check('app: tab bar instead of the footer', await bar.isVisible() && await bar.getByRole('link').count() === 5 && !(await page.locator('footer').isVisible()) && (await lit()).trim() === 'Home');
  check('app: nothing wider than the screen', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.screenshot({ path: OUT + '/app-home.png', fullPage: true });
  await page.getByRole('link', { name: 'Travvy home' }).first().click(); await page.waitForTimeout(1200); await page.waitForURL(B + '/app'); check('app: the logo leads to the app home', true);
  await page.getByRole('button', { name: 'Menu' }).click();
  check('app: menu without the website-only links', await page.locator('header').getByRole('link', { name: 'Packages' }).isVisible() && !(await page.locator('header').getByRole('link', { name: 'For partners' }).isVisible()));
  await page.getByRole('button', { name: 'Menu' }).click();

  // take me there
  await page.getByRole('combobox', { name: 'Where do you want to go?' }).fill('Vienna');
  await page.getByRole('option', { name: /Vienna/ }).first().click(); await page.waitForURL(/\/directions\?to=48\.2/);
  check('app: a place typed at home opens directions to it', (await lit()).trim() === 'Nearby');

  // the next trip
  await page.goto(B + '/app', { waitUntil: 'networkidle' });
  check('app: greets by name, nothing booked yet', await page.getByRole('heading', { level: 1 }).innerText() === 'Hello, Appu' && await page.getByText('Nothing booked yet').isVisible());
  const pk = await (await page.request.get(A + '/packages')).json(); const id = (pk.content ?? pk.items ?? pk)[0].id;
  const day = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);
  const book = await page.request.post(B + '/api/bookings', { data: { packageId: id, travelDate: day, travelers: 1, phone: '9811100022' } });
  check('book a trip', book.ok()); if (!book.ok()) console.log(await book.text());
  await page.reload({ waitUntil: 'networkidle' });
  check('app: next trip with a countdown', await page.getByText('Your next trip').isVisible() && await page.getByText(/^In (19|20|21) days$/).isVisible());
  await page.screenshot({ path: OUT + '/app-trip.png' });
  await page.getByRole('link', { name: 'Open booking' }).click(); await page.waitForURL(/\/trips\/\d+/); await page.getByRole('heading', { level: 1 }).waitFor();
  check('app: booking page without the print button', !(await page.getByRole('button', { name: /Print/ }).isVisible()) && (await lit()).trim() === 'Trips');
  for (const [name, p] of [['Nearby', '/explore'], ['Trips', '/trips'], ['Saved', '/saved'], ['Account', '/account'], ['Home', '/app']]) {
    await tab(name).click(); await page.waitForURL(B + p); check(`app: ${name} tab`, (await lit()).trim() === name);
  }
  // the file goes to the phone's own downloads
  await tab('Account').click(); await page.waitForURL(B + '/account');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download', exact: true }).click()]);
  check('app: my data downloads as a file', dl.url().endsWith('/api/account/export') && dl.suggestedFilename().endsWith('.json'));
  // the last thing on a page can be scrolled clear of the tab bar
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(300);
  check('app: tab bar covers nothing at the end of a page', await page.evaluate(() => document.querySelector('main').getBoundingClientRect().bottom <= document.querySelector('nav[aria-label=App]').getBoundingClientRect().top + 1));

  // signing out, and a session that has run out, lead back to sign-in
  await page.getByRole('button', { name: 'Menu' }).click(); await page.locator('header').getByRole('button', { name: 'Sign out' }).click(); await page.waitForURL(/\/login/);
  check('app: signing out returns to sign-in', !(await bar.isVisible()));
  await page.getByLabel('Username or email').fill(u); await page.locator('input[name=password]').fill('Secret123'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForURL(B + '/app');
  await page.getByRole('heading', { name: 'Hello, Appu' }).waitFor(); await bar.waitFor(); check('app: signing in opens the home', true);
  const session = (await ctx.cookies()).find((c) => c.name === 'travvy_session'); await ctx.addCookies([{ ...session, value: 'expired' }]);
  await page.goto(B + '/stays'); await page.waitForURL(B + '/login?next=%2Fstays'); check('app: an expired session asks to sign in again', true);

  // the pages inside the app: they wait for the site, then open it
  execFileSync(process.execPath, [path.join(MOBILE, 'prepare.mjs')], { env: { ...process.env, TRAVVY_URL: 'https://travvy.test' } });
  const shell = await browser.newContext({ ...pixel }); let up = false;
  await shell.route('https://localhost/**', r => r.fulfill({ contentType: 'text/html', path: path.join(MOBILE, 'www', path.basename(new URL(r.request().url()).pathname)) }));
  await shell.route('https://travvy.test/**', r => !up ? r.fulfill({ status: 503, body: '' }) : new URL(r.request().url()).pathname === '/app'
    ? r.fulfill({ contentType: 'text/html', body: '<h1>site</h1>' }) : r.fulfill({ contentType: 'image/png', path: path.join(__dirname, '../frontend/public/icons/icon-192.png') }));
  const s = await shell.newPage();
  await s.goto('https://localhost/index.html');
  await s.getByText('Getting things ready').waitFor({ timeout: 8000 }); check('opening screen says why it waits', new URL(s.url()).host === 'localhost');
  await s.screenshot({ path: OUT + '/app-start.png' });
  up = true; await s.waitForURL('https://travvy.test/app', { timeout: 10000 }); check('opening screen opens the site once it answers', true);
  await s.goto('https://localhost/offline.html'); await s.getByRole('link', { name: 'Try again' }).click(); await s.waitForURL('https://travvy.test/app'); check('try again after a failed page', true);
  let refused = false;
  try { execFileSync(process.execPath, [path.join(MOBILE, 'prepare.mjs')], { env: { ...process.env, TRAVVY_URL: 'http://plain.example' }, stdio: 'ignore' }); } catch { refused = true; }
  check('an app for a site without https is refused', refused);
  execFileSync(process.execPath, [path.join(MOBILE, 'prepare.mjs')]);

  const bad = errors.filter(e => !/401|404|net::ERR|Failed to load resource/.test(e));
  check('no page errors', bad.length === 0); bad.slice(0, 5).forEach(e => console.log('  ' + e));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED'); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
