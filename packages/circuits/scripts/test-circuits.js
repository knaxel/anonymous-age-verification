#!/usr/bin/env node
/**
 * Quick test: ensure circuit build artifacts exist and optionally run a proof round.
 * Run from repo root after build and setup: node packages/circuits/scripts/test-circuits.js
 */
const path = require("path");
const fs = require("fs");

const PKG = path.resolve(__dirname, "..");
const BUILD = path.join(PKG, "build");

const required = [
  path.join(BUILD, "age_verification_main.r1cs"),
  path.join(BUILD, "age_verification_main_js", "age_verification_main.wasm"),
  path.join(BUILD, "verification_key.json"),
];

let ok = true;
for (const f of required) {
  if (!fs.existsSync(f)) {
    console.error("Missing:", f);
    ok = false;
  }
}
if (!ok) {
  console.error("Run: npm run build -w packages/circuits && npm run setup -w packages/circuits");
  process.exit(1);
}
console.log("Circuit artifacts OK.");
process.exit(0);
