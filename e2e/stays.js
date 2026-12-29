// Hotels and homestays: search, nightly prices, booking, hotel console, admin verification, mobile.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };
const SOAP = { latitude: 13.0147, longitude: 77.5542 };
const HOTEL = 'Jayanagar Garden Stay ' + (Date.now() % 100000);
// a Monday a few weeks out (different each run, so runs don't sell each other out)
const iso = (d) => d.toISOString().slice(0, 10);
const MON = (() => { const d = new Date(Date.now() + 330 * 60000); d.setUTCDate(d.getUTCDate() + 21 + 7 * Math.floor(Math.random() * 30)); while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1); return d; })();
const plus = (n) => { const d = new Date(MON); d.setUTCDate(d.getUTCDate() + n); return iso(d); };

console.log('dates', iso(MON));
async function login(page, user, pass = 'Demo@1234') {
  await page.getByLabel('Username or email').fill(user);
  await page.getByLabel('Password').fill(pass);
  await page.getByRole('button', { name: /^Sign in$/ }).click();
}
async function setDates(page, a, b) {
  await page.getByLabel('Check-in').fill(a);
  await page.getByLabel('Check-out').fill(b);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, geolocation: SOAP, permissions: ['geolocation'] });
  const page = await ctx.newPage(); watch(page);

  // 1. search near Sandal Soap Factory, Monday to Wednesday
  await page.goto(B + '/stays', { waitUntil: 'networkidle' });
  check('start screen', await page.getByRole('heading', { name: 'Where do you want to stay?' }).isVisible());
  await page.getByRole('button', { name: 'Near my location' }).click();
  await setDates(page, plus(0), plus(2));
  check('nights shown', await page.getByText('2 nights', { exact: true }).isVisible());
  await page.getByText(/stays? within 5 km of/).waitFor();
  await page.waitForTimeout(800);
  const first = page.locator('li[data-id]').first();
  check('nearest stay first', (await first.locator('h3').innerText()).includes('Sampige Residency Yeshwanthpur'));
  check('verified + stars', await first.getByText('Verified').isVisible() && await first.getByLabel('3-star').isVisible());
  check('2-night total for a double', await first.locator('li', { hasText: 'Standard double' }).getByText('₹4,400', { exact: true }).isVisible());
  check('hotel pins on map', (await page.locator('.travvy-pin').count()) >= 3);
  await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + '/stays.png' });

  // 4 guests need two doubles; hostel filter
  await page.getByRole('button', { name: 'More people' }).click();
  await page.getByRole('button', { name: 'More people' }).click();
  await page.waitForTimeout(800);
  check('4 guests: 2 rooms', await first.locator('li', { hasText: 'Standard double' }).getByText('2 rooms for 4').isVisible()
    && await first.locator('li', { hasText: 'Standard double' }).getByText('₹8,800', { exact: true }).isVisible());
  await page.getByRole('tab', { name: /Hostels/ }).click();
  await page.waitForTimeout(800);
  check('type filter: hostels only', (await page.locator('li[data-id]').count()) === 1 && await page.getByText('Majestic Backpackers').isVisible());
  await page.getByRole('tab', { name: 'All stays' }).click();
  await page.getByRole('button', { name: 'Fewer people' }).click();
  await page.getByRole('button', { name: 'Fewer people' }).click();
  await page.waitForTimeout(800);

  // 2. pick the Malleshwaram terrace suite (one room), sign in on the way
  const mall = page.locator('li[data-id]', { hasText: 'Malleshwaram Courtyard Homestay' });
  await mall.locator('li', { hasText: 'Terrace suite' }).getByRole('link', { name: 'Select' }).click();
  await page.waitForURL(/\/stays\/hotels\/\d+\?room=\d+/);
  check('room preselected', await page.getByRole('radio', { name: /Terrace suite/ }).getAttribute('aria-checked') === 'true');
  await page.locator('form strong.text-navy').waitFor();
  check('quote total', (await page.locator('form strong.text-navy').innerText()) === '₹8,400');
  check('check-in time shown', await page.getByText('Check-in from 1 pm').isVisible());
  await page.getByRole('link', { name: 'Sign in to book' }).click();
  await page.waitForURL(/\/login/);
  await login(page, 'asha');
  await page.waitForURL(/\/stays\/hotels\/\d+/);
  await page.getByRole('button', { name: 'Request booking' }).waitFor();
  check('dates kept after sign-in', await page.getByLabel('Check-in').inputValue() === plus(0));
  await page.screenshot({ path: OUT + '/stay-hotel.png', fullPage: true });
  const hotelUrl = page.url();
  await page.getByLabel('Your phone').fill('9876543210');
  await page.getByLabel(/Requests for the property/).fill('Arriving around 9 pm');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await page.waitForURL(/\/stays\/bookings\/\d+\?new=1/);
  await page.getByText(/TRV-H\d{6}/).waitFor();
  const suiteRef = (await page.getByText(/TRV-H\d{6}/).first().innerText()).match(/TRV-H\d{6}/)[0];
  check('confirmation reference', true);
  check('confirmation total', await page.getByText('₹8,400', { exact: true }).isVisible() && await page.getByText('Terrace suite · breakfast included').isVisible());
  check('directions link', (await page.getByRole('link', { name: /Directions/ }).getAttribute('href')).includes('google.com/maps/dir'));
  await page.screenshot({ path: OUT + '/stay-confirmation.png' });

  // 3. the single suite is now sold out for overlapping dates
  await page.goto(hotelUrl, { waitUntil: 'networkidle' });
  await setDates(page, plus(1), plus(3));
  await page.getByText('Sold out for these dates. Try other dates or another room.').waitFor();
  check('sold out blocks booking', await page.getByRole('button', { name: 'Request booking' }).isDisabled());
  await setDates(page, plus(2), plus(3));
  await page.getByText('1 left for these dates.').waitFor();
  check('free again from the check-out day', await page.getByRole('button', { name: 'Request booking' }).isEnabled());

  // 4. trips + cancel
  await page.goto(B + '/trips', { waitUntil: 'networkidle' });
  const art = page.locator('article', { hasText: suiteRef });
  check('trips lists the stay', await art.isVisible());
  page.once('dialog', d => d.accept());
  await art.getByRole('button', { name: 'Cancel' }).click();
  await page.getByText(/Stay TRV-H\d+ was cancelled/).waitFor();
  check('cancelled', await art.getByText('CANCELLED').isVisible());

  // 5. place page shows stays nearby
  await page.goto(B + '/explore', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Orion Mall' }).first().click();
  await page.getByText('Stay nearby').waitFor();
  await page.getByRole('link', { name: /Sampige Residency Yeshwanthpur/ }).waitFor();
  check('place page lists nearby stay', true);
  await page.getByRole('link', { name: 'See stays near here' }).click();
  await page.waitForURL(/\/stays\?lat=/);
  await page.getByText(/within 5 km of Orion Mall/).waitFor();
  check('place link starts search there', true);

  // 6. hotel partner console: confirm a fresh booking, add a property and room
  await page.goto(B + '/stays/hotels/' + (await (await fetch((process.env.E2E_API || 'http://localhost:8081/api') + '/stays/nearby?lat=13.0147&lng=77.5542&radiusKm=3')).json()).hotels[0].id + '?guests=2', { waitUntil: 'networkidle' });
  await setDates(page, plus(7), plus(8));
  await page.locator('form strong.text-navy').waitFor();
  await page.getByLabel('Your phone').fill('9876543210');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await page.waitForURL(/\/stays\/bookings\/\d+/);
  const ref = (await page.getByText(/TRV-H\d{6}/).first().innerText()).match(/TRV-H\d{6}/)[0];

  const pctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, geolocation: SOAP, permissions: ['geolocation'] });
  const pp = await pctx.newPage(); watch(pp);
  await pp.goto(B + '/login');
  await login(pp, 'stays');
  await pp.waitForURL(/\/hotel-partner$/);
  await pp.getByRole('heading', { name: 'Booking requests' }).waitFor();
  check('navbar shows hotel console', await pp.getByRole('link', { name: 'Hotel console' }).first().isVisible());
  const row = pp.locator('tr', { hasText: ref });
  check('pending request with guest', await row.getByText('Asha Traveller').isVisible() && await row.getByText('PENDING').isVisible());
  await pp.screenshot({ path: OUT + '/hotel-partner.png', fullPage: true });
  await row.getByRole('button', { name: /^Confirm/ }).click();
  await pp.getByText(`${ref} marked confirmed.`).waitFor();
  await row.getByText('CONFIRMED').waitFor();
  check('confirmed', await row.getByRole('button', { name: /^Checked out/ }).isVisible());

  await pp.getByRole('link', { name: 'Add property' }).first().click();
  await pp.getByText('Homestay', { exact: true }).click();
  await pp.getByLabel('Property name').fill(HOTEL);
  await pp.getByLabel('Front desk phone').fill('9000000055');
  await pp.getByLabel('City').fill('Bengaluru');
  await pp.getByLabel('Address').fill('9th Block, Jayanagar');
  await pp.getByLabel('Latitude').fill('12.9290, 77.5830');
  check('paste fills both coordinates', await pp.getByLabel('Longitude').inputValue() === '77.5830');
  await pp.getByRole('button', { name: 'Create property and add rooms' }).click();
  await pp.waitForURL(/\/rooms\/new\?first=1/);
  await pp.getByLabel('Room name').fill('Courtyard double');
  await pp.getByLabel(/Price per night/).fill('2500');
  await pp.getByLabel(/Friday & Saturday/).fill('3000');
  await pp.getByLabel('Breakfast included').check();
  await pp.getByLabel(/How many of these/).fill('3');
  await pp.getByRole('button', { name: 'Add room' }).click();
  await pp.waitForURL(/\/hotel-partner$/);
  const card = pp.locator('div.card', { has: pp.getByRole('heading', { name: new RegExp(HOTEL) }) });
  await card.waitFor();
  check('new property awaits verification', await card.getByText('Awaiting verification').isVisible());
  check('new room listed', await card.getByText('Courtyard double').isVisible() && await card.getByText('₹3,000').isVisible());

  // 7. admin verifies it
  const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ap = await actx.newPage(); watch(ap);
  await ap.goto(B + '/login');
  await login(ap, 'admin');
  await ap.waitForURL(/\/partner$/);
  await ap.goto(B + '/admin', { waitUntil: 'networkidle' });
  await ap.getByRole('tab', { name: /Hotels/ }).click();
  await ap.locator('tr', { hasText: HOTEL }).getByRole('button', { name: /Verify/ }).click();
  await ap.getByText(`${HOTEL} is now verified.`).waitFor();
  check('admin verified property', true);

  // 8. registration offers hotels
  const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const rp = await rctx.newPage(); watch(rp);
  await rp.goto(B + '/register?type=hotel', { waitUntil: 'networkidle' });
  check('register: property field', await rp.getByLabel('Property or business name').isVisible());
  await page.goto(B + '/hotel-partner', { waitUntil: 'networkidle' });
  check('traveller sees partners-only', await page.getByRole('heading', { name: 'Hotel partners only' }).isVisible());

  // 9. mobile
  const m = await browser.newContext({ ...devices['iPhone 13'], geolocation: SOAP, permissions: ['geolocation'] });
  const mp = await m.newPage(); watch(mp);
  await mp.goto(B + '/stays', { waitUntil: 'networkidle' });
  await mp.getByRole('button', { name: 'Near my location' }).click();
  await mp.locator('li[data-id]').first().waitFor();
  const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1
    || [...document.querySelectorAll('input, select, button')].some(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > window.innerWidth + 1 && !el.closest('[role=tablist]'); }));
  check('mobile search: no sideways scroll', !(await overflow(mp)));
  await mp.screenshot({ path: OUT + '/stays-mobile.png' });
  await mp.locator('li[data-id]').first().getByRole('link', { name: 'Select' }).first().click();
  await mp.waitForURL(/\/stays\/hotels\//);
  await mp.locator('form strong.text-navy').waitFor();
  check('mobile hotel: no sideways scroll', !(await overflow(mp)));
  await mp.goto(B + '/register', { waitUntil: 'networkidle' });
  check('mobile register: no sideways scroll', !(await overflow(mp)));

  const real = errors.filter(e => !/tile\.openstreetmap|Failed to load resource|ERR_|403/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 5).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
})().catch(e => { console.error(e.message.slice(0, 1500)); console.log('SOME FAILED'); process.exit(1); });
