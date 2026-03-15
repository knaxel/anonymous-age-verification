/**
 * Issuer: EdDSA-Poseidon signer for credential message M = Poseidon(pkX, pkY, revHandle, age).
 * For MVP we sign the message directly; for full privacy use blind issuance (issuer never sees M).
 */
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { buildEddsa, buildPoseidon } = require("circomlibjs");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let eddsa: any = null;
let poseidon: ((inputs: bigint[]) => bigint) | null = null;

async function getEddsa() {
  if (!eddsa) eddsa = await buildEddsa();
  return eddsa;
}

async function getPoseidon() {
  if (!poseidon) {
    const p = await buildPoseidon();
    poseidon = (inputs: bigint[]) => p(inputs);
  }
  return poseidon;
}

export async function createIssuerKeypair(): Promise<{ publicKey: [bigint, bigint]; privateKey: Uint8Array }> {
  const e = await getEddsa();
  const prv = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(prv);
  } else {
    require("crypto").randomFillSync(prv);
  }
  const pub = e.prv2pub(prv);
  return { publicKey: pub, privateKey: prv };
}

/** Credential message M = Poseidon(pkX, pkY, revHandle, age) for signing */
export async function credentialMessage(
  pkX: bigint,
  pkY: bigint,
  revHandle: bigint,
  age: number
): Promise<bigint> {
  const p = await getPoseidon();
  return p([pkX, pkY, revHandle, BigInt(age)]);
}

export async function signCredentialMessage(
  privateKey: Uint8Array,
  message: bigint
): Promise<{ R8: [bigint, bigint]; S: bigint }> {
  const e = await getEddsa();
  return e.signPoseidon(privateKey, message);
}

/** Convert a value (bigint, Scalar, or bytes) to bigint using F.toObject if needed */
function toBigIntSafe(e: { F: { toObject: (x: unknown) => bigint } }, x: unknown): bigint {
  if (typeof x === "bigint") return x;
  if (typeof x === "number") return BigInt(x);
  try {
    return e.F.toObject(x);
  } catch {
    return BigInt(String(x));
  }
}

/** Return signature components as hex strings (handles circomlibjs Scalar/field elements) */
export async function signatureToHex(sig: { R8: [unknown, unknown]; S: unknown }): Promise<{ sigR8x: string; sigR8y: string; sigS: string }> {
  const e = await getEddsa();
  return {
    sigR8x: "0x" + toBigIntSafe(e, sig.R8[0]).toString(16),
    sigR8y: "0x" + toBigIntSafe(e, sig.R8[1]).toString(16),
    sigS: "0x" + toBigIntSafe(e, sig.S).toString(16),
  };
}

export function pubkeyToHex(pub: [bigint, bigint]): { ax: string; ay: string } {
  return {
    ax: "0x" + (typeof pub[0] === "bigint" ? pub[0] : BigInt(String(pub[0]))).toString(16),
    ay: "0x" + (typeof pub[1] === "bigint" ? pub[1] : BigInt(String(pub[1]))).toString(16),
  };
}

/** Like pubkeyToHex but normalizes Scalar/field elements via F.toObject */
export async function pubkeyToHexAsync(pub: [unknown, unknown]): Promise<{ ax: string; ay: string }> {
  const e = await getEddsa();
  return {
    ax: "0x" + toBigIntSafe(e, pub[0]).toString(16),
    ay: "0x" + toBigIntSafe(e, pub[1]).toString(16),
  };
}
