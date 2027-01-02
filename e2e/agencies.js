// Travel agencies: find one by route, its public page, messages both ways, the agency's own page, and the admin's check.
// Needs the demo stack on a fresh database; see e2e/README.md.
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000', A = process.env.E2E_API || 'http://localhost:8081/api';
let ok = true;
const check = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); ok = ok && !!c; };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const open = async (user, opts = { viewport: { width: 1440, height: 900 } }) => {
    const ctx = await browser.newContext(opts);
    if (user && !(await ctx.request.post(A + '/auth/login', { data: { login: user, password: 'Demo@1234' } })).ok()) throw new Error('login ' + user);
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
    return p;
  };
  const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

  // 1. a visitor finds an agency by where the trip starts and goes
  const guest = await open(null);
  await guest.goto(B + '/agencies', { waitUntil: 'networkidle' });
  check('agencies from several countries', /United Kingdom/.test(await guest.locator('main').innerText()) && /Kenya/.test(await guest.locator('main').innerText()));
  await guest.getByLabel('From', { exact: true }).fill('London');
  await guest.getByLabel('To', { exact: true }).fill('Paris');
  await guest.getByRole('button', { name: 'Search', exact: true }).click();
  await guest.waitForURL(/from=London&to=Paris/);
  check('found by route', await guest.locator('main article').count() === 1 && await guest.getByRole('link', { name: 'Albion Rail Journeys' }).isVisible());
  await guest.getByRole('link', { name: 'Albion Rail Journeys' }).click();
  await guest.waitForURL(/\/agencies\/\d+$/);
  await guest.getByText(/near St Pancras/).waitFor();
  check('address, phone and badge shown', await guest.getByText(/near St Pancras/).isVisible() && await guest.getByRole('link', { name: '+44 20 7946 0123' }).getAttribute('href') === 'tel:+442079460123' && await guest.getByText('Verified', { exact: true }).isVisible());
  check('directions to the office', /\/directions\?to=51\.53/.test(await guest.getByRole('link', { name: 'Directions', exact: true }).getAttribute('href')));
  check('its trips say where they start', /London to Paris/.test(await guest.locator('main article').first().innerText()));
  check('messages need sign-in', /\/login\?next=/.test(await guest.getByRole('link', { name: 'Sign in to message' }).getAttribute('href')));
  await guest.goto(B + '/messages');
  check('inbox needs sign-in', /\/login\?next=%2Fmessages/.test(guest.url()));
  await guest.goto(B + '/packages?from=nairobi', { waitUntil: 'networkidle' });
  check('trips by starting place', await guest.locator('main article').count() === 1);

  // 2. a traveller asks from a trip page
  const asha = await open('asha', { ...devices['iPhone 13'] });
  await asha.goto(B + '/packages/2', { waitUntil: 'networkidle' });
  check('trip links to its agency', await asha.getByRole('link', { name: 'Coastal Trails Co' }).getAttribute('href') === '/agencies/2');
  await asha.getByText('Ask Coastal Trails Co').click();
  await asha.getByLabel('Your message').fill('Is March a good month?');
  await asha.getByRole('button', { name: /^Message/ }).click();
  await asha.waitForURL(/\/messages\/\d+$/);
  await asha.getByText('Is March a good month?').waitFor();
  check('message shows the trip', await asha.getByRole('link', { name: 'Kerala Backwaters & Hills' }).isVisible());
  check('chat fits a phone', await fits(asha));
  await asha.screenshot({ path: OUT + '/agency-chat-phone.png' });

  // 3. the agency sees it in its console and answers; the traveller sees the answer without reloading
  const coastal = await open('coastal');
  await coastal.goto(B + '/partner', { waitUntil: 'networkidle' });
  const nav = coastal.getByRole('navigation', { name: 'Console' });
  check('unread count in the sidebar', /Unread: ?1/.test((await nav.getByRole('link', { name: /Messages/ }).textContent())));
  await nav.getByRole('link', { name: /Messages/ }).click();
  await coastal.getByRole('link', { name: /Asha Traveller/ }).click();
  await coastal.getByText('Is March a good month?').waitFor();
  await nav.getByText('Unread:').waitFor({ state: 'detached', timeout: 5000 });
  check('the count goes once it is read', true);
  await coastal.getByLabel('Write a message').fill('Yes, warm and dry.');
  await coastal.getByLabel('Write a message').press('Enter');
  await coastal.getByRole('list', { name: 'Conversation' }).getByText('Yes, warm and dry.').waitFor();
  await coastal.screenshot({ path: OUT + '/agency-chat.png' });
  await asha.getByText('Yes, warm and dry.').waitFor({ timeout: 15000 });
  check('the answer arrives by itself', true);
  const wheels = await open('wheels');
  await wheels.goto(asha.url(), { waitUntil: 'networkidle' });
  check("nobody else can read it", await wheels.getByText('Conversation not found.').isVisible());
  errors.splice(0, errors.length, ...errors.filter(e => !/404/.test(e))); // that refusal

  // 4. the agency edits its page; a new address is checked again by an admin
  await coastal.goto(B + '/partner/agency', { waitUntil: 'networkidle' });
  check('only its own sidebar link is active', await coastal.locator('nav[aria-label="Console"] [aria-current="page"]').count() === 1);
  await coastal.getByLabel('Office address').fill('7 Sample Lane');
  await coastal.getByRole('button', { name: 'Save', exact: true }).click();
  await coastal.getByText('Saved. Travellers can find you now.').waitFor();
  await coastal.screenshot({ path: OUT + '/agency-editor.png' });
  const admin = await open('admin');
  await admin.goto(B + '/admin', { waitUntil: 'networkidle' });
  await admin.getByRole('tab', { name: /^Agencies \(2 to verify\)/ }).click();
  await admin.getByRole('button', { name: 'Verify Coastal Trails Co' }).click();
  await admin.getByText('Coastal Trails Co is now verified.').waitFor();
  check('admin gives the badge back', true);

  // 5. a new agency is told to fill its page in
  const fresh = await open(null, { ...devices['iPhone 13'] });
  const name = 'agent' + Date.now();
  const made = await fresh.context().request.post(A + '/auth/register', { data: { fullName: 'New Agent', username: name, email: name + '@travvy.example', phone: '9876543210', password: 'Passw0rd!x', accountType: 'AGENCY', companyName: 'Fresh Trails' } });
  check('agency registered', made.ok());
  await fresh.goto(B + '/partner', { waitUntil: 'networkidle' });
  await fresh.getByRole('link', { name: 'Set up your page' }).click();
  await fresh.getByLabel('Office address').fill('1 Sample Road');
  await fresh.getByLabel('City').fill('Lisbon');
  await fresh.getByLabel('Country', { exact: true }).fill('Portugal');
  await fresh.getByRole('button', { name: 'Save', exact: true }).click();
  await fresh.getByText('Saved. Travellers can find you now.').waitFor();
  check('editor fits a phone', await fits(fresh));
  await fresh.goto(B + '/agencies?from=portugal', { waitUntil: 'networkidle' });
  check('found by its city before it has trips', await fresh.getByRole('link', { name: 'Fresh Trails' }).isVisible());
  check('list fits a phone', await fits(fresh));

  for (const [p, n, url] of [[guest, 'agencies', '/agencies'], [guest, 'agency', '/agencies/2'], [asha, 'agencies-phone', '/agencies'], [asha, 'agency-phone', '/agencies/2'], [asha, 'messages-phone', '/messages'], [guest, 'home-search', '/']]) {
    await p.goto(B + url, { waitUntil: 'networkidle' });
    check(n + ' fits', await fits(p));
    await p.screenshot({ path: `${OUT}/${n}.png`, fullPage: n === 'agency-phone' });
  }
  check('no console errors', errors.length === 0); if (errors.length) console.log(errors.slice(0, 5));
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
  await browser.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
