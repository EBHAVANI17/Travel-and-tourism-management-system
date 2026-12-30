// The way there on a 3D map, live guidance, and hotels and restaurants from OpenStreetMap.
// Plays the part of the route service (ROUTING_URL=http://127.0.0.1:9097/PROFILE/), of OpenStreetMap
// (LIVE_PLACES_URL=http://127.0.0.1:9099/) and, inside the browser, of the map tiles.
const http = require('http'), zlib = require('zlib');
const { chromium, devices } = require('playwright');
const OUT = process.env.E2E_OUT || 'e2e-output';
require('fs').mkdirSync(OUT, { recursive: true });
const B = process.env.E2E_BASE || 'http://localhost:3000';
let ok = true;
const check = (n, v) => { console.log(`${v ? 'PASS' : 'FAIL'} ${n}`); if (!v) ok = false; };

// Vienna: from the opera east along one street, then north to the cathedral
const START = { latitude: 48.2030, longitude: 16.3690 }, CORNER = [16.3730, 48.2030], GOAL = [16.3730, 48.2085];
let routes = [], busy = false;
const osrm = http.createServer((req, res) => {
  routes.push(req.url);
  if (busy) { res.writeHead(503); return res.end('busy'); }
  const walk = req.url.startsWith('/foot/');
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ code: 'Ok', routes: [{ distance: 908, duration: walk ? 660 : 180, geometry: { coordinates: [[16.369, 48.203], CORNER, GOAL] }, legs: [{ steps: [
    { distance: 296, name: 'Opernring', maneuver: { type: 'depart', location: [16.369, 48.203] } },
    { distance: 612, name: 'Kärntner Straße', maneuver: { type: 'turn', modifier: 'left', location: CORNER } },
    { distance: 0, name: '', maneuver: { type: 'arrive', location: GOAL } }] }] }] }));
});
const el = (id, name, lat, lon, tags) => ({ type: 'node', id: 9000 + id, lat, lon, tags: { name, ...tags } });
const osm = http.createServer((req, res) => { req.resume(); req.on('end', () => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ elements: [
    el(1, 'Stephansdom', GOAL[1], GOAL[0], { amenity: 'place_of_worship', religion: 'christian' }),
    el(2, 'Hotel Ringblick', 48.2050, 16.3700, { tourism: 'hotel', stars: '4', website: 'https://hotel.example/', phone: '+43 1 5550100' }),
    el(3, 'Pension Trick', 48.2055, 16.3710, { tourism: 'guest_house', website: 'javascript:alert(1)' }),
    el(4, 'Gasthaus Test', 48.2060, 16.3720, { amenity: 'restaurant', cuisine: 'austrian', 'diet:vegetarian': 'yes', opening_hours: '11:00-22:00' }),
  ] })); }); });

// a small city of blocks for the map, and level ground
const blocks = [];
for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) {
  const x = 16.3660 + i * 0.0009, y = 48.2005 + j * 0.0007;
  if (Math.abs(x + 0.0003 - CORNER[0]) < 0.00045 || Math.abs(y + 0.0002 - 48.203) < 0.00035) continue;
  blocks.push({ type: 'Feature', properties: { h: 12 + ((i * 7 + j * 13) % 9) * 5 }, geometry: { type: 'Polygon', coordinates: [[[x, y], [x + 0.0006, y], [x + 0.0006, y + 0.00045], [x, y + 0.00045], [x, y]]] } });
}
const STYLE = { version: 8, sources: { city: { type: 'geojson', data: { type: 'FeatureCollection', features: blocks } } }, layers: [
  { id: 'ground', type: 'background', paint: { 'background-color': '#EDF0E6' } },
  { id: 'building-3d', type: 'fill-extrusion', source: 'city', paint: { 'fill-extrusion-color': '#D9D5C7', 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.9 } }] };
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); let r = ~0; for (const b of t) { r ^= b; for (let k = 0; k < 8; k++) r = (r >>> 1) ^ (0xEDB88320 & -(r & 1)); } c.writeUInt32BE(~r >>> 0); return Buffer.concat([n, t, c]); };
const row = Buffer.concat([Buffer.from([0]), ...Array(256).fill(Buffer.from([128, 0, 0]))]); // sea level
const LEVEL = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', Buffer.from([0, 0, 1, 0, 0, 0, 1, 0, 8, 2, 0, 0, 0])), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(256).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
const cors = { 'Access-Control-Allow-Origin': '*' };
const mapTiles = async (ctx, up = true) => {
  await ctx.route('https://tiles.openfreemap.org/**', r => up ? r.fulfill({ json: STYLE, headers: cors }) : r.abort());
  await ctx.route('https://s3.amazonaws.com/**', r => r.fulfill({ body: LEVEL, contentType: 'image/png', headers: cors }));
};

(async () => {
  await new Promise(r => osrm.listen(9097, '127.0.0.1', r)); await new Promise(r => osm.listen(9099, '127.0.0.1', r));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const watch = p => { p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('pageerror', e => errors.push(e.message)); };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await mapTiles(ctx);
  const page = await ctx.newPage(); watch(page);

  // restaurants and hotels are real places with ways to reach them
  await page.goto(B + '/explore?lat=48.203&lng=16.369&from=Vienna&show=food', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Gasthaus Test' }).waitFor();
  check('restaurants open on their own', await page.locator('li[data-id]').count() === 1 && await page.getByText('Austrian restaurant, vegetarian dishes').isVisible());
  await page.getByRole('tab', { name: /Hotels/ }).click();
  await page.getByRole('link', { name: 'Hotel Ringblick' }).click(); await page.waitForURL(/explore\/\d+$/);
  check('hotel page: stars, website, phone', await page.getByText('4-star hotel').first().isVisible() && await page.getByRole('link', { name: 'Website' }).getAttribute('href') === 'https://hotel.example/' && await page.locator('a[href="tel:+4315550100"]').isVisible());
  check('says it is not bookable here', await page.getByText("doesn’t sell rooms on Travvy yet").isVisible());
  await page.goto(B + '/stays?lat=48.203&lng=16.369&near=Vienna', { waitUntil: 'networkidle' });
  const more = page.getByRole('region', { name: /More hotels around Vienna/ }); await more.waitFor();
  check('stays lists other hotels, without unsafe links or prices', await more.locator('li').count() === 2 && await page.locator('a[href^="javascript"]').count() === 0 && !/₹|€/.test(await more.innerText()));
  await page.screenshot({ path: OUT + '/directions-stays.png', fullPage: true });

  // the way there
  await page.goto(B + '/explore?lat=48.203&lng=16.369&from=Vienna%20Opera', { waitUntil: 'networkidle' });
  await page.locator('li[data-id]', { hasText: 'Stephansdom' }).getByRole('link', { name: 'Directions' }).click();
  await page.waitForURL(/\/directions\?to=/);
  await page.getByText('Turn left onto Kärntner Straße').waitFor();
  check('turns are listed', await page.getByRole('list', { name: 'Turns' }).locator('li').count() === 3);
  const map = page.getByRole('region', { name: '3D map of the way there' });
  await page.locator('[data-ready=true]').waitFor({ timeout: 30000 }); check('3D map is drawn', await map.locator('canvas').isVisible());
  check('start and finish are marked', await page.locator('.travvy-goal').count() === 1 && await page.locator('.travvy-origin').count() === 1);
  await page.waitForTimeout(2500); await page.screenshot({ path: OUT + '/directions-3d.png' });
  const asked = routes.length;
  await page.getByRole('button', { name: 'Car or taxi' }).click(); await page.getByText('3 min', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Walk', exact: true }).click(); await page.getByText('11 min', { exact: true }).waitFor();
  check('same route is not asked for twice', routes.length <= asked + 1);
  check('the route service gets a rounded start', routes.every(u => /\/16\.369,48\.203;/.test(u)));
  await page.getByRole('button', { name: /Turn left onto/ }).click(); check('a turn can be looked at', await page.locator('[aria-current=step]').count() === 1);
  await page.getByRole('button', { name: 'Look around' }).click(); await page.waitForTimeout(2200); await page.screenshot({ path: OUT + '/directions-around.png' });
  check('Google 3D, Street View and Maps are offered', (await page.getByRole('link', { name: 'Google 3D view' }).getAttribute('href')).startsWith('https://earth.google.com/web/@48.2085,16.373')
    && (await page.getByRole('link', { name: 'Street View' }).getAttribute('href')).includes('map_action=pano') && (await page.getByRole('link', { name: 'Open in Google Maps' }).getAttribute('href')).includes('travelmode=walking'));

  // on a phone, guided live
  const phone = await browser.newContext({ ...devices['iPhone 13'], geolocation: { ...START, accuracy: 10 }, permissions: ['geolocation'] }); await mapTiles(phone);
  const m = await phone.newPage(); watch(m);
  await m.goto(B + `/directions?to=${GOAL[1]},${GOAL[0]}&name=Stephansdom&by=walk`, { waitUntil: 'networkidle' });
  await m.getByRole('button', { name: 'Use my location' }).click(); await m.locator('[data-ready=true]').waitFor({ timeout: 30000 });
  await m.getByRole('button', { name: 'Guide me live' }).click();
  const say = m.getByRole('status');
  await say.getByText('Turn left onto Kärntner Straße').waitFor(); check('guide: next turn', /\b(290|300) m/.test(await say.innerText()));
  await phone.setGeolocation({ latitude: 48.2030, longitude: 16.3720, accuracy: 10 }); await say.getByText(/^(70|80) m$/).waitFor(); check('guide: distance counts down', true);
  await m.waitForTimeout(1500); await m.screenshot({ path: OUT + '/directions-guide.png' });
  await phone.setGeolocation({ latitude: 48.2005, longitude: 16.3720, accuracy: 10 }); await say.getByText(/from the route/).waitFor();
  const before = routes.length; await say.getByRole('button', { name: 'Route from here' }).click();
  for (let i = 0; i < 40 && routes.length === before; i++) await m.waitForTimeout(100);
  check('guide: off the route offers a new one', routes.length > before && /16\.372,48\.20[01];/.test(routes.at(-1)));
  await phone.setGeolocation({ latitude: 48.2084, longitude: 16.3730, accuracy: 10 }); await say.getByText(/You.re at Stephansdom/).waitFor(); check('guide: arrival', true);
  await say.getByRole('button', { name: 'Stop' }).click(); check('guide stops', await m.getByRole('button', { name: 'Guide me live' }).isVisible());
  check('phone: no sideways scroll', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await m.screenshot({ path: OUT + '/directions-phone.png', fullPage: true });

  // when things don't work
  await page.goto(B + '/explore?lat=12.97&lng=77.59&from=Bengaluru', { waitUntil: 'networkidle' });
  await page.goto(B + `/directions?to=${GOAL[1]},${GOAL[0]}&name=Stephansdom`); await page.getByText(/too far/).waitFor();
  check('too far: suggests flying', await page.getByRole('link', { name: 'Search flights' }).isVisible());
  busy = true; await page.goto(B + '/directions?to=12.98,77.6&name=Cubbon%20Park'); await page.getByText('The route service is busy').waitFor();
  busy = false; await page.getByRole('button', { name: 'Try again' }).click(); await page.getByText('Turn left onto').waitFor(); check('busy route service: try again works', true);
  check('a bad address is not found', (await page.goto(B + '/directions?to=999,x')).status() === 404);
  const down = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await mapTiles(down, false);
  const d = await down.newPage(); await d.goto(B + '/directions?to=12.98,77.6&name=Cubbon%20Park');
  await d.getByText('here is the flat one').waitFor({ timeout: 30000 }); await d.locator('.leaflet-container').waitFor(); check('no 3D: flat map instead', true);

  // Google's 3D map, with a stand-in for Google's library that writes down what it is asked to do
  const FAKE = `window.calls = []; class E extends HTMLElement { constructor(o = {}) { super(); Object.assign(this, o); } }
    class M extends E { flyCameraTo(o) { calls.push(['to', o]); } flyCameraAround(o) { calls.push(['around', o]); } stopCameraAnimation() { calls.push(['stop']); } connectedCallback() { setTimeout(() => this.dispatchEvent(new Event('gmp-steadychange')), 50); } }
    class P extends E {} class K extends E {} customElements.define('gmp-map-3d', M); customElements.define('gmp-polyline-3d', P); customElements.define('gmp-marker-3d', K);
    window.google = { maps: { importLibrary: async () => ({ Map3DElement: M, Polyline3DElement: P, Marker3DElement: K }) } }; __travvyGoogle();`;
  const gctx = await browser.newContext({ ...devices['iPhone 13'], geolocation: { ...START, accuracy: 10 }, permissions: ['geolocation'] }); await mapTiles(gctx);
  let asks = 0; await gctx.route('https://maps.googleapis.com/**', r => { asks++; return r.fulfill({ body: FAKE, contentType: 'text/javascript' }); });
  const g = await gctx.newPage(); watch(g);
  const way = B + `/directions?to=${GOAL[1]},${GOAL[0]}&name=Stephansdom&by=walk`;
  await g.goto(way, { waitUntil: 'networkidle' });
  const sw = g.getByRole('button', { name: 'See it in Google 3D' });
  if (!(await sw.count())) console.log('SKIP Google 3D: the web app was built without a key');
  else {
    check('Google is not contacted until asked', asks === 0);
    await g.getByRole('button', { name: 'Use my location' }).click(); await g.getByText('Turn left onto').waitFor();
    await sw.click(); await g.locator('gmp-polyline-3d').waitFor({ state: 'attached' });
    check('Google 3D: route, start and finish', await g.evaluate(() => document.querySelector('gmp-polyline-3d').path.length === 3 && [...document.querySelectorAll('gmp-marker-3d')].map(m => m.label).join() === 'Stephansdom,Start'));
    await g.getByRole('button', { name: 'Look around' }).click(); await g.waitForFunction(() => calls.some(c => c[0] === 'around')); check('Google 3D: circles the place', true);
    await g.getByRole('button', { name: 'Guide me live' }).click();
    await g.waitForFunction(() => { const c = calls.filter(x => x[0] === 'to').at(-1)[1].endCamera; return Math.abs(c.heading - 90) < 2 && Math.abs(c.center.lng - 16.369) < 1e-6 && c.range < 300; });
    check('Google 3D: guides along the road', await g.evaluate(() => [...document.querySelectorAll('gmp-marker-3d')].some(m => m.label === 'You')));
    await g.getByRole('status').getByRole('button', { name: 'Stop' }).click();
    await g.reload({ waitUntil: 'networkidle' }); await g.locator('gmp-map-3d').waitFor(); check('Google 3D: the choice is remembered', true);
    await g.evaluate(() => window.gm_authFailure()); await g.getByText('so here is ours').waitFor(); await g.locator('[data-ready=true]').waitFor({ timeout: 30000 });
    check('Google 3D: a refused key goes back to our map', true);
    await g.getByRole('button', { name: 'See it in Google 3D' }).click(); await g.getByText('so here is ours').waitFor(); check('Google 3D: still refused, still our map', true);
  }

  const bad = errors.filter(e => !/openstreetmap|ERR_|Failed to load resource/.test(e));
  check('no console errors', bad.length === 0); if (bad.length) console.log(bad.slice(0, 5));
  await browser.close(); osrm.close(); osm.close();
  console.log(ok ? 'ALL OK' : 'SOME FAILED'); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('Error', e.message); process.exit(1); });
