// Travvy anywhere on earth: city search, live places, local money, the visitor's own position, long journeys.
// Plays the part of OpenStreetMap and of the exchange-rate service itself, so start the API with
// LIVE_PLACES_URL=http://127.0.0.1:9099/ and FX_URL=http://127.0.0.1:9098/ (see e2e/README.md).
const http = require('http');
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, v) => { console.log(`${v ? 'PASS' : 'FAIL'} ${n}`); if (!v) ok = false; };

// Lisbon answers; anywhere else the service is "busy"
let asked = [];
const el = (id, name, lat, lon, tags) => ({ type: 'node', id, lat, lon, tags: { name, ...tags } });
const osm = http.createServer((req, res) => {
  let body = ''; req.on('data', d => body += d);
  req.on('end', () => {
    const q = decodeURIComponent(body); asked.push(q);
    const [, lat, lon] = q.match(/around:7000,(-?[\d.]+),(-?[\d.]+)/).map(Number);
    if (Math.abs(lat - 38.72) > 0.1 || Math.abs(lon + 9.14) > 0.1) { res.writeHead(504); return res.end('busy'); }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ elements: [
      el(1, 'Castelo de São Jorge', 38.7139, -9.1335, { 'name:en': 'Saint George Castle', tourism: 'attraction', fee: 'yes', opening_hours: '09:00-18:00' }),
      el(2, 'Rossio Market', 38.7139, -9.1394, { amenity: 'marketplace' }),
      el(3, 'Café Teste', 38.7120, -9.1420, { amenity: 'cafe', cuisine: 'portuguese' }),
      el(4, 'Rossio', 38.7138, -9.1390, { railway: 'station', station: 'subway' }),
      el(5, 'Edward Park', 38.7362, -9.1520, { leisure: 'park' }),
    ] }));
  });
});

// one rupee buys a round 0.0125 dollars (₹80 = $1), so sums are easy to check
const fx = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ base: 'INR', date: new Date().toISOString().slice(0, 10), rates: { USD: 0.0125, EUR: 0.01, JPY: 1.8 } }));
});

(async () => {
  await new Promise(r => osm.listen(9099, '127.0.0.1', r));
  await new Promise(r => fx.listen(9098, '127.0.0.1', r));
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', e => errors.push(e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); watch(page);

  // type a city, choose it with the keyboard
  await page.goto(B + '/explore', { waitUntil: 'networkidle' });
  const start = page.getByRole('combobox', { name: 'Starting point' });
  await start.fill('zzqqxx'); await page.getByText('No match.').waitFor(); check('search: no match says so', true);
  await start.fill('lisb');
  await page.getByRole('option', { name: /Lisbon Portugal|LisbonPortugal/ }).waitFor();
  await start.press('Enter');
  await page.getByText(/5 places within 3 km of Lisbon/).waitFor();
  check('live places load for a new city', await page.getByRole('link', { name: 'Saint George Castle' }).first().isVisible());
  check('station named like a landmark is kept', await page.getByRole('link', { name: 'Rossio', exact: true }).first().isVisible());
  check('prices are in euros', await page.getByText(/€/).first().isVisible() && (await page.locator('li[data-id]').allInnerTexts()).every(t => !t.includes('₹')));
  check('OpenStreetMap is credited', await page.getByRole('link', { name: 'OpenStreetMap contributors' }).first().isVisible());
  check('only a grid point is sent, once', asked.length === 1 && !/38\.7[01]\d*,-9\.1[34]\d{2}/.test(asked[0]));
  await page.screenshot({ path: OUT + '/world-lisbon.png' });
  await page.getByRole('link', { name: 'Saint George Castle' }).first().click();
  await page.waitForURL(/\/explore\/\d+$/); await page.getByText('Best way').waitFor();
  check('live place has its own page', await page.getByText('Ticket needed').isVisible() && await page.getByText('09:00-18:00').isVisible());

  // a map service that is down is reported, not hidden
  await page.goto(B + '/explore?lat=64.147&lng=-21.942&from=Reykjavik', { waitUntil: 'networkidle' });
  await page.getByText('The live map service is busy').waitFor(); check('busy map service is reported', true);

  // home page: city, own position, and a city frame
  await page.goto(B + '/', { waitUntil: 'networkidle' });
  await page.getByRole('tab', { name: 'Nearby' }).click();
  await page.locator('main').getByRole('button', { name: 'Search', exact: true }).click();
  check('search asks for a place', await page.getByText('Pick a place from the list').isVisible());
  await page.getByRole('group', { name: 'Cities to explore' }).getByRole('link', { name: /Paris/ }).evaluate(e => e.click());
  await page.getByText(/places within 3 km of Paris/).waitFor();
  check('a city frame opens that city', await page.getByRole('link', { name: 'Eiffel Tower' }).first().isVisible());

  // from the visitor in Nairobi to a trip in Bali
  const gps = await browser.newContext({ ...devices['iPhone 13'], geolocation: { latitude: -1.2921, longitude: 36.8219 }, permissions: ['geolocation'] });
  const m = await gps.newPage(); watch(m);
  await m.goto(B + '/packages?q=bali', { waitUntil: 'networkidle' });
  await m.locator('a[href^="/packages/"]').first().click(); await m.waitForURL(/packages\/\d+/);
  const there = m.locator('#getting-there');
  await there.scrollIntoViewIfNeeded();
  await there.getByRole('button', { name: 'Use my location' }).click();
  await there.getByText('Best way').waitFor();
  const card = await there.locator('li', { hasText: 'Best way' }).innerText();
  check('Nairobi to Bali: fly, no invented fare', /flight/i.test(card) && !/[₹€$]|Rp|KES/.test(card));
  check('phone: no sideways scroll', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await m.screenshot({ path: OUT + '/world-getting-there.png' });

  // prices in the visitor's money; the server asks for rates at most once a minute
  let rates = {};
  for (let i = 0; i < 80 && !rates.USD; i++) { rates = (await (await fetch(B + '/api/meta/currencies')).json()).rates; if (!rates.USD) await new Promise(r => setTimeout(r, 1000)); }
  check('exchange rates are loaded', rates.USD === 0.0125);
  await page.goto(B + '/packages', { waitUntil: 'networkidle' });
  const rupees = await page.locator('article').first().innerText();
  await page.locator('header select:visible').selectOption('USD');
  await page.getByText(/≈ \$/).first().waitFor();
  const inr = Number(rupees.match(/₹([\d,]+)/)[1].replace(/,/g, '')), usd = Number((await page.locator('article').first().innerText()).match(/≈ \$([\d,]+)/)[1].replace(/,/g, ''));
  check('package price is converted', Math.abs(usd - inr * 0.0125) <= 1);
  await page.locator('article a[href^="/packages/"]').last().click(); await page.waitForURL(/packages\/\d+/);
  const book = page.locator('#book'); await book.getByText('You are charged in rupees').waitFor();
  check('the total stays in rupees, with the choice remembered', /Total\s*₹[\d,]+\s*≈ \$/.test(await book.innerText()));

  // a visitor in Tokyo rents in Dubai: every time is Dubai's
  const tokyo = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Tokyo' });
  const t = await tokyo.newPage(); watch(t);
  const shops = (await (await fetch(B + '/api/rentals/nearby?lat=25.08&lng=55.14')).json()).shops;
  await t.goto(B + '/rentals/shops/' + shops[0].id, { waitUntil: 'networkidle' });
  await t.getByText(/Local time in Dubai \(.+ there now\)/).waitFor();
  check('rental times are the shop\'s local time', true);
  const min = await t.getByRole('textbox', { name: 'Pick-up' }).getAttribute('min');
  const dubai = new Date(Date.now() + 4 * 3600000 + 30 * 60000).toISOString().slice(0, 16);
  check('earliest pick-up follows the clock in Dubai', Math.abs(new Date(min + 'Z') - new Date(dubai + 'Z')) <= 3 * 60000);
  const day = new Date(Date.now() + (6 + Math.floor(Math.random() * 150)) * 86400000).toISOString().slice(0, 10);
  await t.getByRole('textbox', { name: 'Pick-up' }).fill(day + 'T10:00'); await t.getByRole('textbox', { name: 'Return' }).fill(day + 'T15:00');
  await t.getByRole('radio', { name: /Lexus/ }).click();
  const signIn = t.getByRole('link', { name: 'Sign in to book' }); await t.getByText('Rental total').waitFor(); await signIn.click();
  await t.waitForURL(/login/);
  await t.locator('input[name=login]').fill('asha'); await t.locator('input[name=password]').fill('Demo@1234');
  await t.locator('main form button[type=submit], main form button:not([type])').first().click(); await t.waitForURL(/rentals\/shops/);
  await t.getByText('Rental total').waitFor(); await t.locator('input[name=phone]').fill('+81 9012345678');
  await t.getByRole('button', { name: 'Request booking' }).click(); await t.waitForURL(/rentals\/bookings\/\d+/);
  const rows = await t.locator('dl').innerText();
  check('booking shows 10 am to 3 pm in Dubai, not Tokyo or India', /Pick-up \(local time\)[^]*10:00/i.test(rows) && /3:00/.test(rows));
  await t.screenshot({ path: OUT + '/world-dubai-booking.png', fullPage: true });
  await page.goto(B + '/rentals/shops/' + shops[0].id, { waitUntil: 'networkidle' });
  await page.getByRole('radio', { name: /Lexus/ }).click();
  await page.getByText('You are charged in rupees').waitFor();
  await page.screenshot({ path: OUT + '/world-dubai-dollars.png', fullPage: true });

  const bad = errors.filter(e => !/openstreetmap|ERR_|Failed to load resource/.test(e));
  check('no console errors', bad.length === 0); if (bad.length) console.log(bad.slice(0, 5));
  await browser.close(); osm.close(); fx.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED'); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('Error', e.message); process.exit(1); });
