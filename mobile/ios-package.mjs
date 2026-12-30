// `cap sync` points the iPhone project at a separate Swift release of Capacitor that can lag behind npm.
// The npm package holds the same sources, so use those: the version always matches package-lock.json.
import { readFileSync, writeFileSync } from "node:fs";
const file = new URL("ios/App/CapApp-SPM/Package.swift", import.meta.url);
const text = readFileSync(file, "utf8");
const local = '.package(name: "capacitor-swift-pm", path: "../../../node_modules/@capacitor/ios")';
const next = text.replace(/\.package\(url: "https:\/\/github\.com\/ionic-team\/capacitor-swift-pm\.git", [^)]*\)/, local);
if (!next.includes(local)) throw new Error("Package.swift has changed shape; check ios-package.mjs");
writeFileSync(file, next);
