#!/usr/bin/env node
/**
 * Trusted setup for Groth16: Phase 1 (powers of tau) and Phase 2 (circuit-specific).
 * Run from repo root after build: node packages/circuits/scripts/trusted-setup.js
 * Uses a small ceremony for development; for production use a multi-party ceremony.
 */
const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const PKG = path.resolve(__dirname, "..");
const ROOT = path.resolve(PKG, "../..");
const BUILD = path.join(PKG, "build");
const R1CS = path.join(BUILD, "age_verification_main.r1cs");
const WASM = path.join(BUILD, "age_verification_main_js");
const PTAU = path.join(BUILD, "pot12_final.ptau");
const ZKEY = path.join(BUILD, "age_verification_final.zkey");
const VKEY = path.join(BUILD, "verification_key.json");

if (!fs.existsSync(R1CS)) {
  console.error("Run build first: npm run build -w packages/circuits");
  process.exit(1);
}

function run(cmd, opts = {}) {
  execSync(cmd, { cwd: ROOT, stdio: "inherit", ...opts });
}

// For snarkjs, run from repo root so node_modules is available

const npx = (cmd) => `npx ${cmd}`;

// Phase 1: powers of tau (only if ptau doesn't exist). Use power 12 for small circuit.
if (!fs.existsSync(PTAU)) {
  console.log("Phase 1: Powers of Tau (this may take a few minutes)...");
  run(npx("snarkjs powersoftau new bn128 12 " + path.join(BUILD, "pot12_0000.ptau") + " -v"));
  run(npx("snarkjs powersoftau contribute " + path.join(BUILD, "pot12_0000.ptau") + " " + path.join(BUILD, "pot12_0001.ptau") + " --name=\"First\" -v -e=\"random\""));
  run(npx("snarkjs powersoftau prepare phase2 " + path.join(BUILD, "pot12_0001.ptau") + " \"" + PTAU + "\" -v"));
}

// Phase 2: circuit-specific
console.log("Phase 2: Circuit-specific setup...");
run(npx("snarkjs groth16 setup \"" + R1CS + "\" \"" + PTAU + "\" \"" + ZKEY + "\""));
run(npx("snarkjs zkey contribute \"" + ZKEY + "\" \"" + path.join(BUILD, "age_verification_0001.zkey") + "\" --name=\"Contrib\" -v -e=\"random\""));
run(npx("snarkjs zkey verify \"" + R1CS + "\" \"" + PTAU + "\" \"" + path.join(BUILD, "age_verification_0001.zkey") + "\""));
run(npx("snarkjs zkey export verificationkey \"" + path.join(BUILD, "age_verification_0001.zkey") + "\" \"" + VKEY + "\""));

// Use the contributed zkey as final for dev
const finalZkey = path.join(BUILD, "age_verification_0001.zkey");
if (finalZkey !== ZKEY && fs.existsSync(finalZkey)) {
  fs.copyFileSync(finalZkey, ZKEY);
}

console.log("Trusted setup done. Verification key:", VKEY);
