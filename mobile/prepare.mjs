// Writes the two pages that live inside the app: the opening screen and the one shown when a page can't be opened.
import { mkdirSync, writeFileSync } from "node:fs";
import { siteUrl } from "./site.mjs";

const LOGO = `<svg width="84" height="84" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#03233A"/><circle cx="27.5" cy="13" r="4.5" fill="#FC7515"/><path d="M6 30 L15.5 17 L21.5 24.5 L25.5 19.5 L34 30Z" fill="#78C6F3"/><path d="M8 33.5 Q20 28.5 32 33.5" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
const page = (body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Travvy</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; text-align: center;
         background: #FBF8F9; color: #03233A; font: 17px/1.55 system-ui, -apple-system, Roboto, sans-serif; }
  h1 { font: 400 34px/1.15 Georgia, serif; margin: 12px 0 8px; }
  p { margin: 0; max-width: 320px; color: #4A5663; }
  a { display: inline-block; margin-top: 24px; background: #03233A; color: #FFFFFF; text-decoration: none; font-weight: 600; padding: 13px 28px; border-radius: 999px; }
  [hidden] { display: none; }
</style>
</head>
<body><main>${LOGO}<h1>Travvy</h1>${body}</main></body>
</html>
`;

// A picture that only the real site can answer with tells us it is up. A sleeping free server can take a minute to wake.
const start = page(`<p id="s" role="status">&nbsp;</p><a id="r" href="index.html" hidden>Try again</a>
<script>
  var site = ${JSON.stringify(siteUrl)}, begun = Date.now(), done = false;
  var s = document.getElementById("s"), r = document.getElementById("r");
  function open() { if (!done) { done = true; location.replace(site + "/app"); } }
  function knock() {
    var i = new Image();
    i.onload = open;
    i.onerror = function () {
      if (Date.now() - begun > 90000 || !navigator.onLine) { s.textContent = "Travvy can't be reached. Check your connection."; r.hidden = false; }
      if (!done) setTimeout(knock, 3000);
    };
    i.src = site + "/icons/icon-192.png?t=" + Date.now();
  }
  setTimeout(function () { if (!done && r.hidden) s.textContent = "Getting things ready. This can take a minute."; }, 4000);
  knock();
</script>`);
const failed = page(`<p>This page can't be opened right now. Check your connection and try again. In an emergency in India, call 112.</p><a href="index.html">Try again</a>`);

mkdirSync(new URL("www/", import.meta.url), { recursive: true });
writeFileSync(new URL("www/index.html", import.meta.url), start);
writeFileSync(new URL("www/offline.html", import.meta.url), failed);
