/**
 * Generate Groth16 proof for age verification using snarkjs.
 * Uses the built WASM and zkey from packages/circuits.
 * In browser, pass wasmPath/zkeyPath as URLs (same origin or CORS).
 */
import * as snarkjs from "snarkjs";
import type { ProofInputs, ProofResult } from "./types";

const MAX_REVOKED = 64;

function ensureRevokedLeaves(revokedLeaves: string[]): string[] {
  const out = [...revokedLeaves];
  while (out.length < MAX_REVOKED) {
    out.push("0");
  }
  return out.slice(0, MAX_REVOKED);
}

/**
 * Build the input object for the circuit (snarkjs witness order).
 * Circuit order: public inputs first (domain, issuerAx, issuerAy, revokedLeaves[0..63]),
 * then private (pkX, pkY, revHandle, age, secretKey, sigR8x, sigR8y, sigS).
 * Output: nullifier.
 */
function buildCircuitInput(inp: ProofInputs): Record<string, string | string[]> {
  const revoked = ensureRevokedLeaves(inp.revokedLeaves);
  return {
    domain: inp.domain,
    issuerAx: inp.issuerAx,
    issuerAy: inp.issuerAy,
    revokedLeaves: revoked,
    pkX: inp.pkX,
    pkY: inp.pkY,
    revHandle: inp.revHandle,
    age: inp.age.toString(),
    secretKey: inp.secretKey,
    sigR8x: inp.sigR8x,
    sigR8y: inp.sigR8y,
    sigS: inp.sigS,
  };
}

export interface ProveOptions {
  wasmPath: string;
  zkeyPath: string;
}

/**
 * Generate proof and public signals. Returns proof, publicSignals, and nullifier (from publicSignals).
 */
export async function generateProof(
  inputs: ProofInputs,
  options: ProveOptions
): Promise<ProofResult> {
  const circuitInput = buildCircuitInput(inputs);
  const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    circuitInput,
    options.wasmPath,
    options.zkeyPath
  );
  // Public signals order: [domain, issuerAx, issuerAy, revokedLeaves[0..63], nullifier]
  const nullifier = publicSignals[publicSignals.length - 1];
  return { proof, publicSignals, nullifier };
}

/**
 * Resolve default artifact paths relative to circuits package (Node only).
 */
export function defaultArtifactPaths(circuitsPackageDir: string): ProveOptions {
  const path = require("path");
  const buildDir = path.join(circuitsPackageDir, "build");
  return {
    wasmPath: path.join(buildDir, "age_verification_main_js", "age_verification_main.wasm"),
    zkeyPath: path.join(buildDir, "age_verification_final.zkey"),
  };
}

/**
 * Verify a proof (Node only; verifier backend uses this).
 */
export async function verifyProof(
  proof: object,
  publicSignals: string[],
  vkeyPath: string
): Promise<boolean> {
  const fs = require("fs");
  const vkey = JSON.parse(fs.readFileSync(vkeyPath, "utf-8"));
  return snarkjs.groth16.verify(vkey, publicSignals, proof);
}
