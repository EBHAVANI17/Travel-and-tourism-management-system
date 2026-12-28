// Online payment (demo gateway), refunds on cancellation, payment chips, messages, mobile checkout.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000', A = process.env.E2E_API || 'http://localhost:8081/api';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };
const iso = (d) => d.toISOString().slice(0, 10);
const day = (n) => { const d = new Date(Date.now() + 330 * 60000); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
// a random day, so reruns on the same database find free rooms; rentals can be booked at most 6 months ahead
const OFF = Number(process.env.E2E_DAY_OFFSET) || 40 + Math.floor(Math.random() * 130);

async function login(page, user) {
  await page.goto(B + '/login');
  await page.getByLabel('Username or email').fill(user);
  await page.getByLabel('Password').fill('Demo@1234');
  await page.getByRole('button', { name: /^Sign in$/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));
}
const post = async (page, path, data) => { const r = await page.request.post(A + path, { data }); if (!r.ok()) throw new Error(path + ' ' + r.status() + ' ' + await r.text()); return r.json(); };
const get = async (page, path) => (await page.request.get(A + path)).json();

async function payInDialog(page, amount) {
  await page.getByRole('button', { name: `Pay ${amount} securely` }).click();
  const dlg = page.getByRole('dialog');
  await dlg.waitFor();
  await dlg.getByRole('button', { name: `Pay ${amount}` }).click();
  await page.getByText(`Paid online: ${amount}`).waitFor();
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); watch(page);
  await login(page, 'asha');

  // 1. a stay: pay from the confirmation page with the demo checkout
  const near = await get(page, '/stays/nearby?lat=13.0147&lng=77.5542&radiusKm=10');
  const room = (name) => near.hotels.flatMap(h => h.rooms).find(r => r.name === name).id;
  const stay = await post(page, '/stays/bookings', { roomId: room('Garden room'), checkIn: day(OFF), checkOut: day(OFF + 2), rooms: 1, guests: 2, phone: '9876543210' });
  await page.goto(B + `/stays/bookings/${stay.id}?new=1`, { waitUntil: 'networkidle' });
  check('pay-later wording', await page.getByText('Total, pay at check-in or online').isVisible());
  check('pay button + demo notice', await page.getByRole('button', { name: 'Pay ₹5,600 securely' }).isVisible() && await page.getByText(/Demo mode/).isVisible());
  await page.getByRole('button', { name: 'Pay ₹5,600 securely' }).click();
  const dlg = page.getByRole('dialog', { name: '₹5,600' });
  await dlg.waitFor();
  check('dialog labelled, shows reference', await dlg.getByText(stay.reference).isVisible() && await dlg.getByText('Demo checkout · no real money').isVisible());
  check('pay button focused', await dlg.getByRole('button', { name: 'Pay ₹5,600' }).evaluate(el => el === document.activeElement));
  await page.screenshot({ path: OUT + '/pay-dialog.png' });
  await page.keyboard.press('Escape');
  await dlg.waitFor({ state: 'detached' });
  check('escape closes without paying', await page.getByRole('button', { name: 'Pay ₹5,600 securely' }).isVisible());
  await payInDialog(page, '₹5,600');
  check('paid state on booking', await page.getByText('Total, paid online').isVisible() && !(await page.getByRole('button', { name: /securely/ }).count()));
  await page.screenshot({ path: OUT + '/pay-done.png', fullPage: true });

  // 2. My trips shows it; cancelling refunds automatically
  await page.goto(B + '/trips', { waitUntil: 'networkidle' });
  const art = page.locator('article', { hasText: stay.reference });
  check('trips: paid chip', await art.getByText('Paid online').isVisible());
  page.once('dialog', d => d.accept());
  await art.getByRole('button', { name: 'Cancel' }).click();
  await art.getByText('Refunding').waitFor();
  check('trips: refunding after cancel', true);
  await page.goto(B + `/stays/bookings/${stay.id}`, { waitUntil: 'networkidle' });
  // the refund worker runs every 30 s, so it may already have sent the refund
  check('booking: refund on its way (or already sent)', await page.getByText(/Refund on its way|Refunded: ₹5,600/).first().isVisible());
  let refunded = false;
  for (let i = 0; i < 12 && !refunded; i++) { await page.waitForTimeout(5000); refunded = (await get(page, `/stays/bookings/${stay.id}`)).payment === 'REFUNDED'; }
  check('refund worker sent the refund', refunded);
  await page.reload({ waitUntil: 'networkidle' });
  check('booking: refunded', await page.getByText('Refunded: ₹5,600').isVisible());

  // 3. a package and a rental can be paid the same way
  const pkg = await post(page, '/bookings', { packageId: 1, travelDate: day(OFF), travelers: 2, phone: '9876543210' });
  await page.goto(B + `/trips/${pkg.id}`, { waitUntil: 'networkidle' });
  const amt = '₹' + Number(pkg.totalAmount).toLocaleString('en-IN');
  await payInDialog(page, amt);
  check('package paid', await page.getByText('Total, paid online').isVisible());
  const vehicles = (await get(page, '/rentals/nearby?lat=13.0147&lng=77.5542&radiusKm=10')).shops.flatMap(s => s.vehicles);
  const activa = vehicles.find(v => /Activa/.test(v.model));
  const start = `${day(OFF)}T09:00:00+05:30`, end = `${day(OFF)}T17:00:00+05:30`;
  const rent = await post(page, '/rentals/bookings', { vehicleId: activa.id, startAt: start, endAt: end, units: 1, phone: '9876543210', licenceConfirmed: true });
  await page.goto(B + `/rentals/bookings/${rent.id}`, { waitUntil: 'networkidle' });
  await payInDialog(page, '₹' + Number(rent.totalAmount).toLocaleString('en-IN'));
  check('rental paid, deposit still at shop', await page.getByText(/except the refundable deposit of ₹\d/).isVisible());

  // 4. a second stay stays paid: the hotel console shows it
  const stay2 = await post(page, '/stays/bookings', { roomId: room('Standard double'), checkIn: day(OFF + 3), checkOut: day(OFF + 4), rooms: 1, guests: 2, phone: '9876543210' });
  await page.goto(B + `/stays/bookings/${stay2.id}`, { waitUntil: 'networkidle' });
  await payInDialog(page, '₹' + Number(stay2.totalAmount).toLocaleString('en-IN'));
  const hctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const hp = await hctx.newPage(); watch(hp);
  await login(hp, 'stays');
  await hp.getByRole('heading', { name: 'Booking requests' }).waitFor();
  const row = hp.locator('tr', { hasText: stay2.reference });
  check('hotel console: paid chip', await row.getByText('Paid online', { exact: true }).isVisible() && await row.getByText('paid online', { exact: true }).isVisible());
  check('hotel console: refunded booking marked', await hp.locator('tr', { hasText: stay.reference }).getByText('Refunded').isVisible());
  await hp.screenshot({ path: OUT + '/pay-console.png' });

  // 5. messages were queued and sent (to the log here), with addresses masked
  await page.waitForTimeout(11000);
  const log = fs.readFileSync(process.env.API_LOG || 'api.log', 'utf8');
  check('emails sent to log', /\[email not configured\] to a\*\*\*@travvy\.example: Payment received: ₹5,600/.test(log) && /Refund on its way: ₹5,600/.test(log));
  check('sms sent to log, masked', /\[sms not configured\] to \+91\*\*\*\*\*\*\d{4}/.test(log));
  check('no full addresses in log', !/asha@travvy\.example/.test(log));

  // 6. mobile: the checkout dialog fits
  const m = await browser.newContext({ ...devices['iPhone 13'] });
  const mp = await m.newPage(); watch(mp);
  await login(mp, 'asha');
  const stay3 = await post(mp, '/stays/bookings', { roomId: room('Family room'), checkIn: day(OFF + 6), checkOut: day(OFF + 7), rooms: 1, guests: 2, phone: '9876543210' });
  await mp.goto(B + `/stays/bookings/${stay3.id}`, { waitUntil: 'networkidle' });
  await mp.getByRole('button', { name: /securely/ }).click();
  const md = mp.getByRole('dialog'); await md.waitFor();
  const box = await md.boundingBox();
  check('mobile: dialog within screen', box.x >= 0 && box.x + box.width <= 390 + 1 && box.y >= 0 && box.y + box.height <= 844);
  await mp.screenshot({ path: OUT + '/pay-mobile.png' });
  await md.getByRole('button', { name: /^Pay ₹/ }).click();
  await mp.getByText(/Paid online: ₹/).waitFor();
  check('mobile: paid', true);

  const real = errors.filter(e => !/tile\.openstreetmap|Failed to load resource|ERR_|403/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 5).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
})().catch(e => { console.error(e.message.slice(0, 1500)); console.log('SOME FAILED'); process.exit(1); });
