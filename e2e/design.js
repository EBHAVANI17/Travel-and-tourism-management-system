// Home page design: hero search (all tabs, phone sheet), filters, ovals, saved list, review rows, reduced motion.
// Needs the demo stack; see e2e/README.md.
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, v) => { console.log(`${v ? 'PASS' : 'FAIL'} ${n}`); if (!v) ok = false; };
const errors = [];
const watch = (p) => { p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', e => errors.push(e.message)); };
const plus = (n) => new Date(Date.now() + 330 * 60000 + n * 86400000).toISOString().slice(0, 10);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); watch(page);
  const home = () => page.goto(B + '/', { waitUntil: 'networkidle' });
  const search = () => page.locator('main').getByRole('button', { name: 'Search', exact: true }).click();

  await home();
  const h1 = page.getByRole('heading', { level: 1 });
  const lines = await h1.evaluate(e => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
  check('headline is two lines', lines === 2);
  check('headline uses the serif', (await h1.evaluate(e => getComputedStyle(e).fontFamily)).includes('DM_Serif'));

  // packages: destination, date and group size reach the results and the booking form
  const day = plus(30);
  await page.getByRole('textbox', { name: 'Destination' }).fill('goa');
  await page.getByLabel('Travel date').fill(day);
  await page.getByRole('combobox', { name: 'Travellers' }).selectOption('4');
  await search();
  await page.waitForURL(/packages\?q=goa&date=.*&people=4/);
  check('package search by date and group', await page.getByText('1 trip found').isVisible());
  await page.getByRole('link', { name: 'Goa Beach Escape', exact: true }).click();
  await page.waitForURL(/packages\/\d+\?/);
  check('booking form keeps the date and group', await page.locator('input[name=travelDate]').inputValue() === day && (await page.locator('#book output').innerText()) === '4');
  await page.goto(B + '/packages?date=2001-01-01', { waitUntil: 'networkidle' });
  check('no trips on a past date', await page.getByText('No trips match those filters').isVisible());
  await page.goto(B + '/packages?date=2026-99-99&people=abc', { waitUntil: 'networkidle' });
  check('a broken link still lists trips', await page.getByText(/[1-9]\d* trips found/).isVisible());

  // stays, rentals, nearby
  await home();
  await page.getByRole('tab', { name: 'Stays' }).click();
  await page.getByRole('combobox', { name: 'Place' }).selectOption({ label: 'Orion Mall' });
  await page.getByLabel('From date').fill(plus(10)); await page.getByLabel('To date').fill(plus(13));
  await page.getByRole('combobox', { name: 'Travellers' }).selectOption('3');
  await search();
  await page.waitForURL(/\/stays\?guests=3/);
  await page.getByText(/stays? within 5 km of Orion Mall/).waitFor();
  check('stays: dates and guests carried over', await page.getByLabel('Check-in').inputValue() === plus(10) && await page.getByLabel('Check-out').inputValue() === plus(13) && await page.getByText('3 people').first().isVisible());

  await home();
  await page.getByRole('tab', { name: 'Rentals' }).first().click();
  await page.getByRole('combobox', { name: 'Place' }).selectOption({ label: 'Orion Mall' });
  await page.getByLabel('From date').fill(plus(5)); await page.getByLabel('To date').fill(plus(6));
  await search();
  await page.waitForURL(/\/rentals$/);
  check('rentals: times carried over', await page.getByLabel('Pick-up').inputValue() === `${plus(5)}T09:00` && await page.getByLabel('Return').inputValue() === `${plus(6)}T18:00`);

  await home();
  await page.getByRole('tab', { name: 'Nearby' }).click();
  await page.getByRole('combobox', { name: 'Place' }).selectOption({ label: 'Orion Mall' });
  await page.getByRole('combobox', { name: 'Travellers' }).selectOption('5');
  await search();
  await page.waitForURL(/\/explore\?people=5/);
  await page.getByText('ISKCON Temple Bangalore').first().waitFor();
  check('nearby: group size carried over', await page.getByText('5 people').first().isVisible());

  // filters and saved list
  await home();
  const trips = page.locator('#trips');
  await trips.getByRole('button', { name: 'Heritage' }).click();
  await trips.getByText('Goa Beach Escape').waitFor({ state: 'detached' });
  check('filter pills', await trips.getByText('Royal Rajasthan Circuit').isVisible());
  await trips.getByRole('button', { name: 'Save Royal Rajasthan Circuit' }).click();
  await page.locator('#stays').getByRole('button', { name: /^Save / }).first().click();
  await page.locator('header').getByRole('link', { name: 'Saved trips and stays' }).click();
  await page.waitForURL(/\/saved/);
  const cards = page.locator('main li');
  check('saved list shows both', await cards.count() === 2 && await page.getByText('Royal Rajasthan Circuit').isVisible());
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Save Royal Rajasthan Circuit' }).click();
  check('saved after reload, and removable', await cards.count() === 1);

  // ovals: arrow button, keyboard, mouse drag (a drag must not open the place)
  await home();
  const row = page.getByRole('group', { name: 'Places nearby, scrollable' });
  await row.scrollIntoViewIfNeeded();
  const left = () => row.evaluate(e => e.scrollLeft);
  await page.getByRole('button', { name: 'Next places' }).click(); await page.waitForTimeout(700);
  const a = await left(); check('ovals: arrow button', a > 100);
  await row.focus(); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(700);
  const b = await left(); check('ovals: arrow keys', b < a);
  const box = await row.boundingBox();
  await page.mouse.move(box.x + 500, box.y + 150); await page.mouse.down(); await page.mouse.move(box.x + 250, box.y + 150, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(300);
  check('ovals: mouse drag scrolls and stays on the page', await left() > b + 150 && new URL(page.url()).pathname === '/');
  await row.getByRole('link', { name: /Orion Mall/ }).evaluate(e => e.click());
  await page.waitForURL(/\/explore\/\d+/); check('ovals: click opens the place', true);

  // rentals tabs, reviews
  await home();
  const rentals = page.locator('#rentals');
  await rentals.getByRole('tab', { name: 'Cars' }).click();
  await rentals.getByText('Honda Activa 6G').waitFor({ state: 'detached' });
  check('rental tabs', await rentals.getByText(/Swift/).waitFor({ timeout: 5000 }).then(() => true, () => false));
  const reviews = page.locator('#reviews');
  const state = () => reviews.locator('.animate-marquee').first().evaluate(e => getComputedStyle(e).animationPlayState);
  check('reviews drift', await state() === 'running');
  await reviews.getByRole('button', { name: 'Pause' }).click(); await page.mouse.move(5, 5);
  check('reviews pause button', await state() === 'paused');
  check('sample reviews are labelled', await reviews.getByText('(sample)').count() > 0);

  // reduced motion
  const calm = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })).newPage(); watch(calm);
  await calm.goto(B + '/', { waitUntil: 'networkidle' });
  const opacity = await calm.locator('#stays h2').evaluate(e => { let o = 1; for (let n = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; });
  check('reduced motion: content is simply there', opacity === 1 && !(await calm.getByRole('button', { name: 'Pause' }).isVisible()));

  // phone: one field opens a full-screen form
  const m = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage(); watch(m);
  await m.goto(B + '/', { waitUntil: 'networkidle' });
  await m.screenshot({ path: OUT + '/home-mobile.png' });
  await m.getByRole('button', { name: /Where to/ }).click();
  const sheet = m.getByRole('dialog');
  check('phone: search sheet opens', await sheet.isVisible());
  await m.waitForTimeout(300); await m.screenshot({ path: OUT + '/search-sheet.png' });
  await m.keyboard.press('Escape');
  check('phone: Escape closes it', await sheet.count() === 0);
  await m.getByRole('button', { name: /Where to/ }).click();
  await sheet.getByRole('textbox', { name: 'Destination' }).fill('kerala');
  await sheet.getByRole('button', { name: 'Search', exact: true }).click();
  await m.waitForURL(/packages\?q=kerala/);
  await m.getByText('1 trip found').waitFor();
  check('phone: search works and the page scrolls again', await m.evaluate(() => document.body.style.overflow) === '');
  for (const w of [360, 768, 1024, 1920]) {
    await m.setViewportSize({ width: w, height: 800 }); await m.goto(B + '/', { waitUntil: 'networkidle' });
    check(`home fits at ${w}px`, await m.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1);
  }

  const real = errors.filter(e => !/tile\.openstreetmap|Failed to load resource|ERR_|net::/.test(e));
  check('no console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 4).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
})().catch(e => { console.error('Error', e.message.slice(0, 1200)); console.log('SOME FAILED'); process.exit(1); });
