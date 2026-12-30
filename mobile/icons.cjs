// Redraws every app icon and the iPhone launch picture from the logo. Needs Playwright: NODE_PATH=$(npm root -g) node icons.cjs
const { chromium } = require('playwright');
const R = __dirname + '/android/app/src/main/res', X = __dirname + '/ios/App/App/Assets.xcassets';
const art = '<circle cx="27.5" cy="13" r="4.5" fill="#FC7515"/><path d="M6 30 L15.5 17 L21.5 24.5 L25.5 19.5 L34 30Z" fill="#78C6F3"/><path d="M8 33.5 Q20 28.5 32 33.5" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const draw = async (path, px, share, bg, radius = 0) => { // share: how much of the picture the logo fills
    await p.setViewportSize({ width: px, height: px }); const s = px * share, o = (px - s) / 2;
    await p.setContent(`<body style="margin:0"><div style="width:${px}px;height:${px}px;border-radius:${radius * 100}%;background:${bg}"><svg style="position:absolute;left:${o}px;top:${o}px" width="${s}" height="${s}" viewBox="0 0 40 40">${art}</svg></div>`);
    await p.screenshot({ path, omitBackground: true });
  };
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    await draw(`${R}/mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 0.5, 'transparent');
    await draw(`${R}/mipmap-${d}/ic_launcher.png`, 48 * k, 0.9, '#03233A', 0.24);
    await draw(`${R}/mipmap-${d}/ic_launcher_round.png`, 48 * k, 0.72, '#03233A', 0.5);
  }
  await draw(`${X}/AppIcon.appiconset/AppIcon-512@2x.png`, 1024, 0.86, '#03233A');
  await draw(`${X}/Splash.imageset/splash.png`, 1366, 0.16, '#03233A');
  await b.close();
})();
