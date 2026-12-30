// Partner payouts (bank details, admin payout, statement) and the signed-in traveller pages (tabs, editable details).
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
    if (!(await ctx.request.post(A + '/auth/login', { data: { login: user, password: 'Demo@1234' } })).ok()) throw new Error('login ' + user);
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
    return p;
  };

  // 1. a hotel sees what it is owed: two finished sample stays, 12,000 less 10%
  const hotel = await open('stays');
  await hotel.goto(B + '/hotel-partner', { waitUntil: 'networkidle' });
  check('business pages have a sidebar, not the site menu', await hotel.getByRole('navigation', { name: 'Console' }).isVisible() && !(await hotel.locator('body > header').isVisible()) && !(await hotel.locator('body > footer').isVisible()));
  check('booking value by month', /12,000/.test(await hotel.getByRole('table', { name: 'Booking value by month' }).innerText()));
  await hotel.getByRole('button', { name: /^Cancelled \d/ }).click();
  check('bookings can be filtered', await hotel.locator('tr', { hasText: 'TRV-H000001' }).count() === 0);
  await hotel.getByRole('button', { name: /^Completed \d/ }).click();
  check('completed bookings shown', await hotel.locator('tr', { hasText: 'TRV-H000001' }).count() === 1);
  await hotel.getByRole('link', { name: 'Payouts' }).click();
  await hotel.waitForURL(/\/payouts$/);
  const tile = (p, l) => p.locator('.card', { has: p.getByText(l, { exact: true }) }).first().innerText();
  await hotel.getByText('Demo mode: these amounts').waitFor();
  check('due now, after the fee', /₹10,800/.test(await tile(hotel, 'Due now')));
  check('fee explained', await hotel.getByText(/less Travvy's 10% fee/).isVisible());

  // admin can't pay a partner without bank details
  const admin = await open('admin');
  await admin.goto(B + '/admin', { waitUntil: 'networkidle' });
  await admin.getByRole('tab', { name: /Payouts/ }).click();
  check('no payout without bank details', await admin.getByRole('button', { name: 'Create payout for Sampige Stays' }).isDisabled());

  // 2. bank details: checked, need the password, then only shown masked
  await hotel.getByRole('button', { name: 'Add bank details' }).click();
  await hotel.getByText('Indian bank').click();
  await hotel.getByLabel("Account holder's name").fill('Sampige Stays');
  await hotel.getByRole('textbox', { name: 'Account number' }).fill('123456789012');
  await hotel.getByRole('textbox', { name: 'IFSC' }).fill('HDFC1234');
  await hotel.getByLabel('Your Travvy password').fill('wrong-password');
  await hotel.getByRole('button', { name: 'Save bank details' }).click();
  await hotel.getByText("That password isn't right.").waitFor();
  await hotel.getByLabel('Your Travvy password').fill('Demo@1234');
  await hotel.getByRole('button', { name: 'Save bank details' }).click();
  await hotel.getByText(/11-character IFSC/).waitFor();
  check('wrong password and bad IFSC refused', true);
  await hotel.getByRole('textbox', { name: 'IFSC' }).fill('HDFC0001234');
  await hotel.getByRole('button', { name: 'Save bank details' }).click();
  await hotel.getByText(/We'll send your money to Bank account ••••9012/).waitFor();
  check('saved, full number not on the page', !(await hotel.content()).includes('123456789012'));

  // 3. the admin holds one booking back, releases it, then pays
  await admin.reload({ waitUntil: 'networkidle' });
  await admin.getByRole('tab', { name: /Payouts/ }).click();
  const due = admin.locator('.card', { has: admin.getByRole('heading', { name: 'Sampige Stays' }) });
  check('new bank details flagged', await due.getByText(/Call the partner to check/).isVisible());
  await due.getByRole('button', { name: /^Hold/ }).first().click();
  await admin.getByText(/is on hold/).waitFor();
  await due.getByRole('button', { name: /^Release/ }).waitFor();
  check('a held booking is left out', !/₹10,800/.test(await due.innerText()));
  await due.getByRole('button', { name: /^Release/ }).click();
  await due.getByText('₹10,800').waitFor();
  await admin.getByRole('button', { name: 'Create payout for Sampige Stays' }).click();
  await admin.getByText(/Payout for Sampige Stays created/).waitFor();
  await admin.getByRole('button', { name: 'Show bank details' }).click();
  await admin.getByText('HDFC0001234').waitFor();
  check('admin sees the full account to pay it', await admin.getByText('123456789012').isVisible() && await admin.getByText('HDFC0001234').isVisible());
  await admin.screenshot({ path: OUT + '/payout-admin.png', fullPage: true });
  await admin.getByLabel(/Bank reference/).fill('UTR-E2E-1');
  await admin.getByRole('button', { name: 'Mark as sent' }).click();
  await admin.getByText(/Payout to Sampige Stays recorded/).waitFor();
  await admin.locator('tr', { hasText: 'UTR-E2E-1' }).waitFor();
  check('payout in the history', await admin.locator('tr', { hasText: 'UTR-E2E-1' }).getByText('₹10,800').isVisible());

  // 4. the partner sees it, with a statement
  await hotel.reload({ waitUntil: 'networkidle' });
  check('nothing due any more', /₹0/.test(await tile(hotel, 'Due now')) && /₹10,800/.test(await tile(hotel, 'Paid to you')));
  await hotel.getByRole('button', { name: 'Statement' }).click();
  await hotel.getByRole('button', { name: 'Print' }).waitFor();
  check('statement lists both bookings', await hotel.getByText(/bank reference UTR-E2E-1/).isVisible() && (await hotel.locator('table').first().locator('tbody tr').count()) === 2);
  await hotel.screenshot({ path: OUT + '/payout-partner.png', fullPage: true });

  // 5. travellers have no payouts page, but a proper account and trips page
  const asha = await open('asha');
  await asha.goto(B + '/payouts', { waitUntil: 'networkidle' });
  check('travellers kept out', await asha.getByRole('heading', { name: 'Partners only' }).isVisible());
  await asha.goto(B + '/account', { waitUntil: 'networkidle' });
  await asha.getByRole('button', { name: 'Edit' }).click();
  await asha.getByLabel('Phone').fill('12');
  await asha.getByRole('button', { name: 'Save details' }).click();
  await asha.getByText('Please enter a valid phone number.').waitFor();
  await asha.getByLabel('Phone').fill('+44 20 7946 0958');
  await asha.getByRole('button', { name: 'Save details' }).click();
  await asha.getByText('Your details are saved.').waitFor();
  check('phone changed', await asha.getByText('+44 20 7946 0958').isVisible());
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const made = await (await asha.request.post(A + '/bookings', { data: { packageId: 1, travelDate: day(25), travelers: 2, phone: '9876543210' } })).json();
  await asha.goto(B + '/trips', { waitUntil: 'networkidle' });
  const trip = asha.locator('article', { hasText: made.reference });
  check('trip listed with a countdown', await trip.isVisible() && await asha.getByText(/^(In \d+ days|Tomorrow|Today|Happening now)$/).isVisible());
  asha.once('dialog', d => d.accept());
  await trip.getByRole('button', { name: 'Cancel' }).click();
  await asha.getByText(`Booking ${made.reference} was cancelled.`).waitFor();
  check('stays in view, marked cancelled', await trip.getByText('CANCELLED').isVisible());
  await asha.reload({ waitUntil: 'networkidle' });
  await asha.getByRole('tab', { name: /Cancelled/ }).click();
  check('then moves to Cancelled', await trip.isVisible());
  check('no cursor trail on signed-in pages', !(await asha.locator('[data-cursor-arc]').count()));

  // 6. phones
  for (const [user, paths] of [['asha', ['/trips', `/trips/${made.id}`, '/account']], ['stays', ['/payouts', '/hotel-partner']], ['coastal', ['/partner']], ['wheels', ['/rental-partner']], ['admin', ['/admin', '/partner']]]) {
    const m = await open(user, devices['iPhone 13']);
    for (const p of paths) {
      await m.goto(B + p, { waitUntil: 'networkidle' });
      check(`fits a phone: ${p.replace(/\d+/, 'id')}`, await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth && innerWidth < 500));
    }
  }

  const real = errors.filter(e => !/Failed to load resource|ERR_|40[0139]/.test(e));
  check('no unexpected console errors', real.length === 0);
  if (real.length) console.log(real.slice(0, 5).map(e => e.slice(0, 300)).join('\n'));
  await browser.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e.message.slice(0, 1500)); console.log('SOME FAILED'); process.exit(1); });
