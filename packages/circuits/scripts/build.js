#!/usr/bin/env node
/**
 * Build Circom circuits: compile to R1CS and WASM for snarkjs.
 * Run from repo root: node packages/circuits/scripts/build.js
 */
const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const PKG = path.resolve(__dirname, "..");
const ROOT = path.resolve(PKG, "../..");
const SRC = path.join(PKG, "src");
const BUILD = path.join(PKG, "build");

const mainCircuit = "age_verification_main.circom";

if (!fs.existsSync(BUILD)) {
  fs.mkdirSync(BUILD, { recursive: true });
}

function runCircom(args) {
  // Use circom from PATH (Circom 2 required: https://github.com/iden3/circom). Do not use npx circom (old 0.5).
  try {
    execSync(`circom ${args}`, { cwd: ROOT, stdio: "inherit" });
  } catch (e) {
    console.error("\nCircom 2 is required. Install from https://github.com/iden3/circom and ensure 'circom' is on PATH.");
    throw e;
  }
}

// Compile main circuit. -l src so "revocation.circom" resolves; circom resolves other includes relative to each file.
const circuitPath = path.join(SRC, mainCircuit);
console.log("Compiling", mainCircuit, "...");
runCircom(
  `"${circuitPath}" -o "${BUILD}" -l "${SRC}" --r1cs --wasm --sym`
);

console.log("Build done. R1CS and WASM in", BUILD);
