/**
 * Key generation and derivation for the age verification wallet.
 * Uses globalThis.crypto (Web Crypto) in browser to avoid Buffer/Node references.
 */
import { poseidonHash } from "./poseidon";

const webCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

/**
 * Generate a random 32-byte secret key (for user keypair and nullifier derivation).
 */
export function generateSecretKey(): Uint8Array {
  const key = new Uint8Array(32);
  if (webCrypto?.getRandomValues) {
    webCrypto.getRandomValues(key);
  } else {
    const NodeCrypto = require("crypto");
    NodeCrypto.randomFillSync(key);
  }
  return key;
}

/**
 * Convert bytes to a field element (bigint) for use in Poseidon.
 * We use the first 31 bytes to stay in the scalar field.
 */
export function bytesToField(bytes: Uint8Array): bigint {
  let hex = "0x";
  const len = Math.min(bytes.length, 31);
  for (let i = 0; i < len; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return BigInt(hex);
}

/**
 * Derive a storage encryption key from password using a simple KDF.
 * In production use Argon2 or scrypt with proper params.
 */
export async function deriveKeyFromPassword(
  password: string,
  salt: Uint8Array
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await (async () => {
    if (webCrypto?.subtle?.importKey) {
      const key = await webCrypto.subtle.importKey(
        "raw",
        enc.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
      );
      return webCrypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt,
          iterations: 100000,
          hash: "SHA-256",
        },
        key,
        256
      );
    }
    const cryptoMod = require("crypto");
    return new Promise<ArrayBuffer>((resolve, reject) => {
      cryptoMod.pbkdf2(
        password,
        salt,
        100000,
        32,
        "sha256",
        (err: Error | null, derived: { buffer: ArrayBuffer }) => {
          if (err) reject(err);
          else resolve(derived.buffer);
        }
      );
    });
  })();
  return new Uint8Array(keyMaterial);
}

/**
 * Compute nullifier = Poseidon(secretKey, domain) as field element then string for storage.
 */
export async function computeNullifier(
  secretKeyField: bigint,
  domainField: bigint
): Promise<bigint> {
  return poseidonHash([secretKeyField, domainField]);
}

/**
 * Compute credential message M = Poseidon(pkX, pkY, revHandle, age) for issuer signing.
 */
export async function credentialMessage(
  pkX: bigint,
  pkY: bigint,
  revHandle: bigint,
  age: number
): Promise<bigint> {
  return poseidonHash([pkX, pkY, revHandle, BigInt(age)]);
}
