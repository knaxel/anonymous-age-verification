#!/usr/bin/env node
/**
 * Copy circuit build artifacts so the wallet dev server can serve them (browser proof generation).
 * Run after: npm run build:circuits
 * Usage: node scripts/copy-artifacts.js (from apps/wallet-extension)
 */
const path = require("path");
const fs = require("fs");

const WALLET_DIR = path.resolve(__dirname, "..");
const CIRCUITS_BUILD = path.resolve(WALLET_DIR, "../../packages/circuits/build");
const PUBLIC_ARTIFACTS = path.join(WALLET_DIR, "public", "artifacts");

if (!fs.existsSync(CIRCUITS_BUILD)) {
  console.error("Run npm run build:circuits first (packages/circuits/build must exist).");
  process.exit(1);
}

const wasmDir = path.join(CIRCUITS_BUILD, "age_verification_main_js");
if (!fs.existsSync(wasmDir) || !fs.existsSync(path.join(wasmDir, "age_verification_main.wasm"))) {
  console.error("Circuit WASM not found. Run npm run build:circuits.");
  process.exit(1);
}
if (!fs.existsSync(path.join(CIRCUITS_BUILD, "age_verification_final.zkey"))) {
  console.error("age_verification_final.zkey not found. Run npm run setup:circuits.");
  process.exit(1);
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const e of entries) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) {
      copyRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

copyRecursive(CIRCUITS_BUILD, PUBLIC_ARTIFACTS);
console.log("Copied circuit artifacts to public/artifacts");
console.log("  WASM: public/artifacts/age_verification_main_js/age_verification_main.wasm");
console.log("  zkey: public/artifacts/age_verification_final.zkey");
console.log("  vkey: public/artifacts/verification_key.json");
