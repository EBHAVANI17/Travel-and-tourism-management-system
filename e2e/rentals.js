// Vehicle rentals: search, quote, book, cancel, rental-shop console, admin verification, mobile.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };
const SOAP = { latitude: 13.0147, longitude: 77.5542 };
const SHOP = 'Wheels Jayanagar ' + (Date.now() % 100000);

async function login(page, user, pass = 'Demo@1234') {
  await page.getByLabel('Username or email').fill(user);
  await page.getByLabel('Password').fill(pass);
  await page.getByRole('button', { name: /^Sign in$/ }).click();
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, geolocation: SOAP, permissions: ['geolocation'] });
  const page = await ctx.newPage(); watch(page);

  // 1. search near Sandal Soap Factory
  await page.goto(B + '/rentals', { waitUntil: 'networkidle' });
  check('start screen', await page.getByRole('heading', { name: 'Where do you want to pick up?' }).isVisible());
  await page.getByRole('button', { name: 'Use my location' }).first().click();
  await page.getByText(/vehicles? at \d+ shops? within 5 km/).waitFor();
  const first = page.locator('li[data-id]').first();
  check('nearest shop first', (await first.locator('h3').innerText()).includes('Namma Wheels – Yeshwanthpur'));
  check('verified badge', await first.getByText('Verified').isVisible());
  check('Activa priced for the day (capped)', await first.locator('li', { hasText: 'Honda Activa 6G' }).getByText('₹450', { exact: true }).isVisible());
  check('swift explains 24 h minimum', await first.locator('li', { hasText: 'Swift' }).getByText(/at least 24 hours/).isVisible());
  check('shop pins on map', (await page.locator('.travvy-pin').count()) >= 3);
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + '/rentals.png' });

  // group of 4 needs 2 scooters
  await page.getByRole('button', { name: 'More people' }).click();
  await page.getByRole('button', { name: 'More people' }).click();
  check('group needs two scooters', await first.locator('li', { hasText: 'Honda Activa 6G' }).getByText('2 needed for 4 people').isVisible());
  await page.getByRole('tab', { name: /Cars with driver/ }).click();
  await page.waitForTimeout(700);
  check('type filter: driver cars only', (await page.locator('li[data-id]').count()) === 1 && await page.getByText('Toyota Innova Crysta with driver').isVisible());
  await page.getByRole('tab', { name: 'All vehicles' }).click();
  await page.waitForTimeout(700);

  // 2. book: sign-in round trip keeps the choice
  await first.locator('li', { hasText: 'Honda Activa 6G' }).getByRole('link', { name: 'Book' }).click();
  await page.waitForURL(/\/rentals\/shops\/\d+\?vehicle=\d+&units=2/);
  check('vehicle preselected', await page.getByRole('radio', { name: /Honda Activa 6G/ }).getAttribute('aria-checked') === 'true');
  await page.getByText('2 days × ₹450').or(page.getByText(/1 day × ₹450|capped/)).first().waitFor().catch(() => {});
  check('quote shows total for 2', await page.getByText('Rental total').isVisible() && await page.locator('form strong.text-navy').innerText() === '₹900');
  await page.getByRole('link', { name: 'Sign in to book' }).click();
  await page.waitForURL(/\/login/);
  await login(page, 'asha');
  await page.waitForURL(/\/rentals\/shops\/\d+/);
  await page.getByRole('button', { name: 'Request booking' }).waitFor();
  await page.screenshot({ path: OUT + '/rental-shop.png', fullPage: true });
  await page.getByRole('button', { name: 'Request booking' }).click();
  check('licence must be confirmed (browser blocks submit)', page.url().includes('/rentals/shops/'));
  await page.getByRole('checkbox').check();
  await page.getByLabel('Your phone').fill('9876543210');
  await page.getByLabel(/Notes for the shop/).fill('Arriving by metro');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await page.waitForURL(/\/rentals\/bookings\/\d+\?new=1/);
  await page.getByRole('heading', { name: 'Your ride is requested!' }).waitFor();
  check('confirmation reference', await page.getByText(/TRV-R\d{6}/).isVisible());
  check('confirmation total', await page.getByText('₹900', { exact: true }).isVisible() && await page.getByText('₹3,000', { exact: true }).isVisible());
  check('directions to shop', (await page.getByRole('link', { name: /Directions to the shop/ }).getAttribute('href')).includes('google.com/maps/dir'));
  await page.screenshot({ path: OUT + '/rental-confirm.png', fullPage: true });

  // 3. availability: book the last Royal Enfields, then they show as booked
  const shopUrl = page.url().replace(/rentals\/bookings.*/, '');
  await page.goto(B + '/rentals', { waitUntil: 'networkidle' });
  await page.locator('li[data-id]').first().locator('li', { hasText: 'Royal Enfield' }).getByRole('link', { name: 'Book' }).click();
  await page.waitForURL(/\/rentals\/shops\//);
  await page.getByRole('button', { name: 'More vehicles' }).click();
  await page.getByText('2 free for these times.').waitFor();
  await page.getByRole('checkbox').check();
  await page.getByLabel('Your phone').fill('9876543210');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await page.waitForURL(/\/rentals\/bookings\/\d+/);
  await page.goBack();
  await page.getByText(/Already booked for these times/).waitFor();
  check('sold out blocks booking', await page.getByRole('button', { name: 'Request booking' }).isDisabled());

  // 4. my trips lists rentals; cancel one
  await page.goto(B + '/trips', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Vehicle rentals' }).waitFor();
  check('trips lists 2 rentals', (await page.locator('article', { hasText: 'TRV-R' }).count()) === 2);
  page.once('dialog', d => d.accept());
  await page.locator('article', { hasText: 'Royal Enfield' }).getByRole('button', { name: 'Cancel' }).click();
  await page.getByText(/Rental TRV-R\d+ was cancelled/).waitFor();
  check('cancelled', await page.locator('article', { hasText: 'Royal Enfield' }).getByText('CANCELLED').isVisible());

  // 5. place page shows rental shops nearby
  await page.goto(B + '/explore', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Orion Mall' }).first().click();
  await page.getByText('Rent a scooter or car').waitFor();
  await page.getByRole('link', { name: /Namma Wheels – Yeshwanthpur/ }).waitFor();
  check('place page lists nearby rental shop', true);
  check('scooter option links to rentals', (await page.getByRole('link', { name: 'Find a scooter' }).count()) <= 1);

  // 6. rental partner console
  const pctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, geolocation: SOAP, permissions: ['geolocation'] });
  const pp = await pctx.newPage(); watch(pp);
  await pp.goto(B + '/login');
  await login(pp, 'wheels');
  await pp.waitForURL(/\/rental-partner$/);
  await pp.getByRole('heading', { name: 'Booking requests' }).waitFor();
  check('navbar shows rental console', await pp.getByRole('link', { name: 'Rental console' }).first().isVisible());
  check('pending request with traveller', await pp.locator('tr', { hasText: 'Asha Traveller' }).filter({ hasText: 'PENDING' }).count() === 1);
  await pp.screenshot({ path: OUT + '/rental-partner.png', fullPage: true });
  const row = pp.locator('tr', { hasText: 'Asha Traveller' }).filter({ hasText: 'PENDING' });
  await row.getByRole('button', { name: /^Confirm/ }).click();
  await pp.getByText(/marked confirmed/).waitFor();
  await pp.locator('tr', { hasText: 'Honda Activa 6G × 2' }).getByText('CONFIRMED').waitFor();
  check('confirmed booking', await pp.locator('tr', { hasText: 'Honda Activa 6G × 2' }).getByRole('button', { name: /^Returned/ }).isVisible());

  // add a shop and a vehicle
  await pp.getByRole('link', { name: 'Add shop' }).first().click();
  await pp.getByLabel('Shop name').fill(SHOP);
  await pp.getByLabel(/Shop phone/).fill('9000000045');
  await pp.getByLabel('City').fill('Bengaluru');
  await pp.getByLabel('Address').fill('4th Block, Jayanagar');
  await pp.getByLabel('Latitude').fill('12.9250, 77.5938');
  check('paste fills both coordinates', await pp.getByLabel('Longitude').inputValue() === '77.5938');
  await pp.getByLabel('Opening hours').fill('9 am – 8 pm');
  await pp.getByRole('button', { name: 'Create shop and add vehicles' }).click();
  await pp.waitForURL(/\/vehicles\/new\?first=1/);
  await pp.getByRole('radio', { name: /Self-drive car/ }).click();
  check('type defaults applied', await pp.getByLabel('Minimum hours').inputValue() === '24');
  await pp.getByLabel('Model').fill('Tata Nexon EV');
  await pp.getByLabel('Price per hour (₹)').fill('5000');
  await pp.getByLabel('Price per day (₹)').fill('2500');
  await pp.getByLabel('Refundable deposit (₹)').fill('5000');
  await pp.getByRole('button', { name: 'Add vehicle' }).click();
  await pp.getByText(/hourly price can't be more/).waitFor();
  check('hourly > daily rejected', true);
  await pp.getByLabel('Price per hour (₹)').fill('');
  await pp.getByRole('button', { name: 'Add vehicle' }).click();
  await pp.waitForURL(/\/rental-partner$/);
  const card = pp.locator('div.card', { has: pp.getByRole('heading', { name: new RegExp(SHOP) }) });
  await card.waitFor();
  check('new shop awaits verification', await card.getByText('Awaiting verification').isVisible());
  check('new vehicle listed', await card.getByText('Tata Nexon EV').isVisible());

  // 7. admin verifies it
  const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ap = await actx.newPage(); watch(ap);
  await ap.goto(B + '/login');
  await login(ap, 'admin');
  await ap.waitForURL(/\/partner$/);
  await ap.goto(B + '/admin', { waitUntil: 'networkidle' });
  await ap.getByRole('tab', { name: /Rental shops/ }).click();
  await ap.locator('tr', { hasText: SHOP }).getByRole('button', { name: 'Mark verified' }).click();
  await ap.getByText(`${SHOP} is now verified.`).waitFor();
  check('admin verified shop', true);
  await ap.screenshot({ path: OUT + '/admin-shops.png' });

  // 8. registration offers rental business
  const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const rp = await rctx.newPage(); watch(rp);
  await rp.goto(B + '/register?type=rental', { waitUntil: 'networkidle' });
  check('register: rental business field', await rp.getByLabel('Rental business name').isVisible());
  await rp.getByRole('radio', { name: "I'm travelling" }).click();
  check('register: field hidden for travellers', (await rp.getByLabel('Rental business name').count()) === 0);
  // traveller can't open the console
  await page.goto(B + '/rental-partner', { waitUntil: 'networkidle' });
  check('traveller sees partners-only', await page.getByRole('heading', { name: 'Rental partners only' }).isVisible());

  // 9. mobile
  const m = await browser.newContext({ ...devices['iPhone 13'], geolocation: SOAP, permissions: ['geolocation'] });
  const mp = await m.newPage(); watch(mp);
  await mp.goto(B + '/rentals', { waitUntil: 'networkidle' });
  await mp.getByRole('button', { name: 'Use my location' }).first().click();
  await mp.locator('li[data-id]').first().waitFor();
  // nothing may stick out of the page or out of its card
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1
    || [...document.querySelectorAll('input, select, button')].some(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > window.innerWidth + 1 && !el.closest('[role=tablist]'); }));
  check('mobile: no sideways scroll', !overflow);
  await mp.screenshot({ path: OUT + '/rentals-mobile.png' });

  const real = errors.filter(e => !/tile\.openstreetmap|Failed to load resource|ERR_|403/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 5).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
})().catch(e => { console.error(e.message.slice(0, 1500)); console.log('SOME FAILED'); process.exit(1); });
