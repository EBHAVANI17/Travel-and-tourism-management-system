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

  const pick = async (name) => { await page.getByRole('combobox', { name: 'Place' }).fill(name); await page.getByRole('option', { name }).first().click(); };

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
  await pick('Orion Mall');
  await page.getByLabel('From date').fill(plus(10)); await page.getByLabel('To date').fill(plus(13));
  await page.getByRole('combobox', { name: 'Travellers' }).selectOption('3');
  await search();
  await page.waitForURL(/\/stays\?guests=3/);
  await page.getByText(/stays? within 5 km of Orion Mall/).waitFor();
  check('stays: dates and guests carried over', await page.getByLabel('Check-in').inputValue() === plus(10) && await page.getByLabel('Check-out').inputValue() === plus(13) && await page.getByText('3 people').first().isVisible());

  await home();
  await page.getByRole('tab', { name: 'Rentals' }).first().click();
  await pick('Orion Mall');
  await page.getByLabel('From date').fill(plus(5)); await page.getByLabel('To date').fill(plus(6));
  await search();
  await page.waitForURL(/\/rentals$/);
  check('rentals: times carried over', await page.getByLabel('Pick-up').inputValue() === `${plus(5)}T09:00` && await page.getByLabel('Return').inputValue() === `${plus(6)}T18:00`);

  await home();
  await page.getByRole('tab', { name: 'Nearby' }).click();
  await pick('Orion Mall');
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

  // city frames: scrolling down slides them right to left while the section holds still
  await home();
  const frames = page.getByRole('group', { name: 'Cities to explore' });
  const paris = frames.getByRole('link', { name: /Paris/ }), lastCity = frames.getByRole('link').last();
  const at = (l) => l.evaluate(e => e.getBoundingClientRect().left);
  const goTo = (px) => page.evaluate(px => scrollTo({ top: document.querySelector('#explore').getBoundingClientRect().top + scrollY + px, behavior: 'instant' }), px).then(() => page.waitForTimeout(250));
  await goTo(0); const x0 = await at(paris);
  await goTo(600); const x1 = await at(paris);
  check('frames: scrolling slides them to the left', x0 > 200 && Math.abs(x0 - x1 - 600) < 20);
  check('frames: section holds still', Math.abs(await page.locator('#explore > div').evaluate(e => e.getBoundingClientRect().top)) < 2);
  await page.screenshot({ path: OUT + '/city-frames.png' });
  await goTo(100000); await page.evaluate(() => { const s = document.querySelector('#explore'); scrollTo({ top: s.offsetTop + s.offsetHeight - innerHeight, behavior: 'instant' }); }); await page.waitForTimeout(250);
  const box = await lastCity.boundingBox();
  check('frames: the last one ends fully in view', box.x > 0 && box.x + box.width <= 1440);
  await goTo(0); await frames.getByRole('combobox').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await page.waitForTimeout(250);
  const f = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { city: document.activeElement.innerText, l: r.left, r: r.right }; });
  check('frames: Tab brings a frame into view', /Cape Town/.test(f.city) && f.l >= 0 && f.r <= 1440);

  // cursor arc: drawn while the mouse moves, gone when it rests
  const ink = () => page.locator('canvas[data-cursor-arc]').evaluate(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v > 0));
  await page.mouse.move(200, 300); await page.mouse.move(700, 450, { steps: 12 }); await page.mouse.move(900, 250, { steps: 8 });
  check('cursor arc follows the mouse', await ink());
  await page.screenshot({ path: OUT + '/cursor-arc.png' });
  await page.waitForTimeout(1800); check('cursor arc fades at rest', !(await ink()));
  await goTo(0); await frames.getByRole('link', { name: /Kyoto/ }).click();
  await page.waitForURL(/\/explore\?lat=.*Kyoto/); check('frames: click opens the city (the arc is not in the way)', true);

  // rentals tabs, reviews
  await home();
  const rentals = page.locator('#rentals');
  await rentals.getByRole('tab', { name: 'Cars' }).click();
  await rentals.getByText('Honda Activa 6G').waitFor({ state: 'detached' });
  check('rental tabs', await rentals.getByText(/self-drive/).first().waitFor({ timeout: 5000 }).then(() => true, () => false));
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

  await calm.mouse.move(100, 100); await calm.mouse.move(500, 300, { steps: 6 });
  check('reduced motion: no pinning, no cursor arc', await calm.evaluate(() => document.querySelector('#explore').offsetHeight < innerHeight * 1.5 && !document.querySelector('canvas[data-cursor-arc]').getContext('2d').getImageData(0, 0, innerWidth, innerHeight).data.some(v => v > 0)));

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
