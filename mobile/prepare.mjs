// Writes the two pages that live inside the app: the opening screen and the one shown when a page can't be opened.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { siteUrl } from "./site.mjs";

const logo = readFileSync(new URL("../frontend/public/brand/logo.png", import.meta.url)).toString("base64");
const page = (body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Travvy</title>
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; box-sizing: border-box; text-align: center;
         background: #FFFFFF; color: #03233A; font: 17px/1.55 system-ui, -apple-system, Roboto, sans-serif; }
  h1 { margin: 0 0 16px; }
  p { margin: 0; max-width: 320px; color: #4A5663; }
  a { display: inline-block; margin-top: 24px; background: #03233A; color: #FFFFFF; text-decoration: none; font-weight: 600; padding: 13px 28px; border-radius: 999px; }
  [hidden] { display: none; }
</style>
</head>
<body><main><h1><img src="data:image/png;base64,${logo}" width="230" height="96" alt="Travvy"></h1>${body}</main></body>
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
