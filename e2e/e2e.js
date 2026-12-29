// Core journeys: landing, package search, booking, My trips, reviews, partner console, admin.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };
const day = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));

  // landing
  await page.goto(B, { waitUntil: 'networkidle' });
  check('hero headline', await page.getByRole('heading', { name: /Explore the world/ }).isVisible());
  check('featured trips shown', await page.locator('#trips article, #trips a[href^="/packages/"]').first().isVisible());
  await page.screenshot({ path: OUT + '/landing-top.png' });

  // search from hero
  await page.getByRole('textbox', { name: 'Destination' }).fill('kerala');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForURL(/packages\?q=kerala/);
  check('hero search -> results', (await page.getByText('1 trip found').count()) === 1);

  // filters (plain GET form)
  await page.goto(B + '/packages?category=Heritage', { waitUntil: 'networkidle' });
  check('category filter', await page.getByText('Royal Rajasthan Circuit').isVisible() && (await page.getByText('Goa Beach Escape').count()) === 0);
  await page.screenshot({ path: OUT + '/packages.png', fullPage: true });

  // private page redirects
  await page.goto(B + '/trips');
  await page.waitForURL(/login\?next=%2Ftrips/);
  check('trips requires login', true);

  // login as traveller
  await page.getByLabel('Username or email').fill('asha');
  await page.locator('input[name=password]').fill('wrong-pass');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByText("don't match").waitFor();
  check('bad password message', true);
  await page.locator('input[name=password]').fill('Demo@1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/trips$/);
  await page.getByRole('tab', { name: /Past/ }).click(); // the sample trip is over
  await page.getByText('Goa Beach Escape').first().waitFor();
  check('login -> my trips', true);

  // book Kerala
  await page.goto(B + '/packages/2', { waitUntil: 'networkidle' });
  await page.screenshot({ path: OUT + '/detail.png' });
  await page.getByLabel('Travel date').fill(day(45));
  await page.getByLabel('More travellers').click();
  await page.getByText('₹82,497').waitFor();
  check('live total for 3', true);
  await page.getByLabel('Contact phone').fill('9876543210');
  await page.getByRole('button', { name: 'Reserve now' }).click();
  await page.waitForURL(/\/trips\/\d+\?new=1/);
  await page.waitForSelector('text=TRV-');
  check('confirmation page', await page.getByText("You’re going to Kerala!").isVisible());
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/confirmation.png' });

  // review
  await page.goto(B + '/packages/2', { waitUntil: 'networkidle' });
  await page.getByText('How was your trip?').waitFor();
  await page.getByRole('radio', { name: '5 stars' }).click();
  await page.getByPlaceholder('What did you love?').fill('Wonderful houseboat stay and very kind guide.');
  await page.getByRole('button', { name: 'Post review' }).click();
  await page.getByText('Thank you for sharing').waitFor();
  check('review posted', true);

  // cancel
  page.on('dialog', d => d.accept());
  await page.goto(B + '/trips', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Cancel' }).first().click();
  await page.getByText(/was cancelled/).waitFor();
  check('cancel booking', (await page.locator('article').getByText('CANCELLED').count()) >= 1);
  await page.screenshot({ path: OUT + '/trips.png' });

  // traveller cannot use partner console
  await page.goto(B + '/partner', { waitUntil: 'networkidle' });
  await page.getByText('Partners only').waitFor();
  check('partner forbidden for traveller', true);

  // sign out and sign in as agency
  await page.getByRole('button', { name: /Sign out/ }).click();
  await page.waitForURL(B + '/');
  await page.goto(B + '/login?next=/partner');
  await page.getByLabel('Username or email').fill('coastal');
  await page.locator('input[name=password]').fill('Demo@1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/partner$/);
  await page.getByText('Confirmed revenue').waitFor();
  await page.getByText('Asha Traveller').first().waitFor();
  check('dashboard lists booking', true);
  await page.getByLabel(/Status for TRV-000001/).selectOption('CONFIRMED');
  await page.getByText(/marked confirmed/).waitFor();
  check('status updated', true);
  await page.screenshot({ path: OUT + '/partner.png', fullPage: true });

  // create package
  await page.getByRole('link', { name: 'New package' }).click();
  await page.getByLabel('Package name').fill('Hampi Ruins Walk');
  await page.getByLabel('Location (state / region)').fill('Karnataka');
  await page.getByLabel('Category').selectOption('Heritage');
  await page.getByLabel('One-line summary').fill('Boulders, temples and coracle rides.');
  await page.getByLabel('Description').fill('Explore the UNESCO-listed ruins of Vijayanagara with an expert historian guide.');
  await page.getByLabel('Price per person (₹)').fill('12999');
  await page.getByLabel('Available from').fill(day(1));
  await page.getByLabel('Available to').fill(day(400));
  await page.getByLabel(/Image link/).fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Save package' }).click();
  await page.getByText(/Image must be under/).waitFor();
  check('bad image rejected', true);
  await page.getByLabel(/Image link/).fill('https://images.unsplash.com/photo-1599661046289-e31897846e41');
  await page.getByRole('button', { name: 'Save package' }).click();
  await page.waitForURL(/\/partner$/);
  await page.getByText('Hampi Ruins Walk').first().waitFor();
  check('package created', true);

  // register a new traveller
  const p2 = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p2.goto(B + '/register', { waitUntil: 'networkidle' });
  await p2.getByLabel('Full name').fill('Ravi Kumar');
  await p2.getByLabel('Username').fill('ravi' + Date.now() % 100000);
  await p2.getByLabel('Email').fill(`ravi${Date.now()}@example.com`);
  await p2.getByLabel('Password', { exact: true }).fill('Secret123');
  await p2.getByLabel('Confirm').fill('Secret123');
  await p2.getByRole('button', { name: 'Create account' }).click();
  await p2.waitForURL(/\/packages$/);
  await p2.getByRole('button', { name: /Sign out/ }).waitFor();
  check('register -> packages, signed in', true);
  await p2.goto(B + '/trips/1');
  await p2.getByText('Booking not found').waitFor();
  check('cannot view others booking', true);

  // mobile
  const m = await (await browser.newContext({ ...require('playwright').devices['iPhone 13'] })).newPage();
  await m.goto(B, { waitUntil: 'networkidle' });
  await m.getByLabel('Menu').click();
  await m.getByRole('link', { name: /guide/i }).first().waitFor();
  check('mobile menu opens', true);
  await m.getByLabel('Menu').click();
  for (let y = 0; y < 9000; y += 600) { await m.evaluate(v => window.scrollTo({ top: v, behavior: 'instant' }), y); await m.waitForTimeout(120); }
  await m.screenshot({ path: OUT + '/mobile.png', fullPage: true });

  // full landing after reveals
  const full = await ctx.newPage();
  await full.goto(B, { waitUntil: 'networkidle' });
  for (let y = 0; y < 9000; y += 500) { await full.evaluate(v => window.scrollTo({ top: v, behavior: 'instant' }), y); await full.waitForTimeout(150); }
  await full.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await full.waitForTimeout(800);
  await full.screenshot({ path: OUT + '/landing-full.png', fullPage: true });

  const real = errors.filter(e => !/401|Unauthorized|status of 40[0134]/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
