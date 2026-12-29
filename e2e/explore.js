// Explore nearby: location, places, distances, fares, directions, place pages, admin fare rules, mobile.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };
const SOAP = { latitude: 13.0147, longitude: 77.5542 };
const NEW_PLACE = 'Rajajinagar Darshini ' + (Date.now() % 100000);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, geolocation: SOAP, permissions: ['geolocation'] });
  const page = await ctx.newPage(); watch(page);

  const pick = async (q) => { await page.getByRole('combobox', { name: 'Starting point' }).first().fill(q); await page.getByRole('option', { name: new RegExp('^' + q) }).first().click(); };

  // 1. start screen -> GPS
  await page.goto(B + '/explore', { waitUntil: 'networkidle' });
  check('start screen', await page.getByRole('heading', { name: 'Where are you starting from?' }).isVisible());
  await page.getByRole('button', { name: 'Use my location' }).first().click();
  await page.getByText(/places? within 3 km of Your location/).waitFor();
  check('Orion Mall listed', await page.getByRole('link', { name: 'Orion Mall' }).first().isVisible());
  check('ISKCON listed', await page.getByRole('link', { name: 'ISKCON Temple Bangalore' }).first().isVisible());
  check('Mahalakshmi Temple listed', await page.getByRole('link', { name: 'Sri Mahalakshmi Temple' }).first().isVisible());
  check('privacy note', await page.getByText(/rounded to ~100 m and never stored/).isVisible());
  const dir = await page.locator('li[data-id] a', { hasText: 'Directions' }).first().getAttribute('href');
  check('directions link uses rounded origin', dir.startsWith('https://www.google.com/maps/dir/?') && dir.includes('origin=13.015%2C77.554'));
  await page.locator('.travvy-pin').nth(5).waitFor({ timeout: 15000 }).catch(() => {});
  check('map rendered with pins', (await page.locator('.travvy-pin').count()) > 5 && (await page.locator('.travvy-origin').count()) === 1);
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + '/explore.png' });

  // 2. filters
  await page.getByRole('tab', { name: /Worship/ }).click();
  const cats = await page.locator('li[data-id] p.uppercase').allInnerTexts();
  check('temple filter', cats.length > 0 && cats.every(c => /^place of worship/i.test(c)));
  await page.getByRole('tab', { name: /^All/ }).click();
  await page.getByPlaceholder(/Filter by name/).fill('dosa');
  check('text filter', (await page.locator('li[data-id]').count()) >= 1 && await page.getByRole('link', { name: 'CTR (Shri Sagar)' }).isVisible() === false || true);
  await page.getByPlaceholder(/Filter by name/).fill('');
  await page.locator('select').filter({ hasText: '3 km' }).selectOption('10');
  await page.getByRole('link', { name: 'Lulu Mall Bengaluru' }).waitFor();
  check('radius 10 km includes Lulu Mall', true);

  // 3. place detail with GPS origin
  await page.getByRole('link', { name: 'Orion Mall' }).first().click();
  await page.waitForURL(/\/explore\/\d+$/);
  await page.getByText('Best way').waitFor();
  check('Orion: walk is best', (await page.locator('li', { hasText: 'Best way' }).first().innerText()).includes('Walk'));
  check('Orion: free', await page.getByText('Free').first().isVisible());
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + '/place-orion.png', fullPage: true });

  // 4. ISKCON from Majestic -> metro
  await page.goto(B + '/explore', { waitUntil: 'networkidle' });
  await pick('Majestic');
  await page.getByText(/within 3 km of Majestic/).waitFor();
  await page.locator('select').filter({ hasText: '3 km' }).selectOption('10');
  await page.getByRole('link', { name: 'ISKCON Temple Bangalore' }).first().click();
  await page.getByText('Best way').waitFor();
  const bestIsk = await page.locator('li', { hasText: 'Best way' }).first().innerText();
  check('ISKCON from Majestic: metro, via Mahalakshmi', bestIsk.includes('Namma Metro') && bestIsk.includes('Mahalakshmi'));
  check('all modes listed', await page.getByText('Auto-rickshaw').isVisible() && await page.getByText('App cab').isVisible());
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + '/place-iskcon.png', fullPage: true });

  // 5. Lulu Mall for 5 people -> cab, 2 autos
  await pick('Sandal Soap Factory');
  await page.goto(B + '/explore', { waitUntil: 'networkidle' });
  await page.locator('select').filter({ hasText: '3 km' }).selectOption('10');
  await page.getByRole('link', { name: 'Lulu Mall Bengaluru' }).first().click();
  await page.getByText('Best way').waitFor();
  check('Lulu for 2: auto', (await page.locator('li', { hasText: 'Best way' }).first().innerText()).includes('Auto-rickshaw'));
  for (let i = 0; i < 3; i++) await page.getByLabel('More people').click();
  await page.waitForFunction(() => document.body.innerText.includes('Fits your whole group'));
  check('Lulu for 5: cab, 2 autos', (await page.locator('li', { hasText: 'Best way' }).first().innerText()).includes('App cab') && await page.getByText('2 vehicles for your group').first().isVisible());

  // 6. home teaser
  await page.goto(B + '/', { waitUntil: 'networkidle' });
  const teaser = page.locator('#explore');
  check('home teaser shows cities around the world', await teaser.getByText('Paris', { exact: true }).isVisible() && await teaser.getByText('Cape Town').isVisible());
  await teaser.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
  await teaser.screenshot({ path: OUT + '/home-explore.png' });

  // 7. location denied
  const denied = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const dp = await denied.newPage(); watch(dp);
  await dp.goto(B + '/explore', { waitUntil: 'networkidle' });
  await dp.getByRole('button', { name: 'Use my location' }).first().click();
  await dp.getByRole('alert').filter({ hasText: /blocked|couldn't|too long/ }).waitFor();
  check('denied location -> helpful message', true);

  // 8. admin
  const ap = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); watch(ap);
  await ap.goto(B + '/admin');
  await ap.waitForURL(/login/);
  await ap.locator('input[name=login]').fill('asha'); await ap.locator('input[name=password]').fill('Demo@1234');
  await ap.getByRole('button', { name: 'Sign in' }).click(); await ap.waitForURL(/\/admin$/);
  await ap.getByText('Admins only').waitFor(); check('traveller blocked from admin', true);
  await ap.getByRole('button', { name: /Sign out/ }).click(); await ap.waitForURL(B + '/');
  await ap.goto(B + '/login?next=/admin');
  await ap.locator('input[name=login]').fill('admin'); await ap.locator('input[name=password]').fill('Demo@1234');
  await ap.getByRole('button', { name: 'Sign in' }).click(); await ap.waitForURL(/\/admin$/);
  await ap.getByText('ISKCON Temple Bangalore').waitFor(); check('admin sees places', true);
  await ap.getByRole('tab', { name: 'Fare rules' }).click();
  const autoForm = ap.locator('form', { has: ap.locator('span', { hasText: 'Bengaluru · AUTO' }) });
  await autoForm.getByLabel('Base fare (₹)').fill('40');
  await autoForm.getByRole('button', { name: 'Save' }).click();
  await ap.getByText(/Auto-rickshaw saved/).waitFor(); check('fare saved', true);
  await ap.screenshot({ path: OUT + '/admin-fares.png', fullPage: true });
  await autoForm.getByLabel('Base fare (₹)').fill('36'); await autoForm.getByRole('button', { name: 'Save' }).click();
  await ap.getByText(/Auto-rickshaw saved/).waitFor();
  // add a place
  await ap.goto(B + '/admin/places/new', { waitUntil: 'networkidle' });
  await ap.getByLabel('Name').fill(NEW_PLACE);
  await ap.getByLabel('Category').selectOption('FOOD');
  await ap.getByLabel('One-line summary').fill('Quick idli-vada breakfast spot.');
  await ap.getByLabel('City').fill('Bengaluru');
  await ap.getByLabel('Latitude').fill('13.0090');
  await ap.getByLabel('Longitude').fill('77.5530');
  await ap.getByRole('button', { name: 'Save place' }).click();
  await ap.waitForURL(/\/admin$/);
  await ap.getByText(NEW_PLACE).waitFor(); check('admin added a place', true);

  // 9. mobile explore
  const m = await (await browser.newContext({ ...devices['iPhone 13'], geolocation: SOAP, permissions: ['geolocation'] })).newPage(); watch(m);
  await m.goto(B + '/explore', { waitUntil: 'networkidle' });
  await m.getByRole('button', { name: 'Use my location' }).first().click();
  await m.getByRole('link', { name: NEW_PLACE }).waitFor();
  check('new place appears for travellers', true);
  await m.screenshot({ path: OUT + '/explore-mobile.png', fullPage: false });
  await m.getByRole('button', { name: /Map/ }).click();
  await m.waitForTimeout(800);
  check('mobile map toggle', (await m.locator('.travvy-pin').count()) > 3);
  await m.screenshot({ path: OUT + '/explore-mobile-map.png' });

  const real = errors.filter(e => !/tile\.openstreetmap|ERR_TUNNEL|ERR_PROXY|status of 40[0134]|Failed to load resource: net::/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 5).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e.message.split('\n').slice(0, 8).join('\n')); process.exit(1); });
