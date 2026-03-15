/**
 * Encrypt / decrypt credential storage using AES-GCM.
 * Uses globalThis.crypto (Web Crypto) in browser to avoid Buffer/Node references.
 */
import { deriveKeyFromPassword } from "./keys";

const IV_LEN = 12;
const SALT_LEN = 16;
const TAG_LEN = 16;

function concatUint8Arrays(arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of arrays) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

const webCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;

export async function encryptCredential(
  plaintext: Uint8Array,
  password: string
): Promise<Uint8Array> {
  const salt = new Uint8Array(SALT_LEN);
  if (webCrypto?.getRandomValues) {
    webCrypto.getRandomValues(salt);
  } else {
    require("crypto").randomFillSync(salt);
  }
  const iv = new Uint8Array(IV_LEN);
  if (webCrypto?.getRandomValues) {
    webCrypto.getRandomValues(iv);
  } else {
    require("crypto").randomFillSync(iv);
  }
  const key = await deriveKeyFromPassword(password, salt);
  const cipher = await (async () => {
    if (webCrypto?.subtle) {
      const cryptoKey = await webCrypto.subtle.importKey(
        "raw",
        key,
        { name: "AES-GCM" },
        false,
        ["encrypt"]
      );
      return new Uint8Array(
        await webCrypto.subtle.encrypt(
          { name: "AES-GCM", iv, tagLength: 128 },
          cryptoKey,
          plaintext
        )
      );
    }
    const cryptoMod = require("crypto");
    const cipher = cryptoMod.createCipheriv("aes-256-gcm", key, iv);
    const enc = cipher.update(plaintext);
    const fin = cipher.final();
    const tag = cipher.getAuthTag();
    return concatUint8Arrays([
      new Uint8Array(enc),
      new Uint8Array(fin),
      new Uint8Array(tag),
    ]);
  })();
  const out = new Uint8Array(SALT_LEN + IV_LEN + cipher.length);
  out.set(salt, 0);
  out.set(iv, SALT_LEN);
  out.set(cipher, SALT_LEN + IV_LEN);
  return out;
}

export async function decryptCredential(
  blob: Uint8Array,
  password: string
): Promise<Uint8Array> {
  const salt = blob.slice(0, SALT_LEN);
  const iv = blob.slice(SALT_LEN, SALT_LEN + IV_LEN);
  const cipher = blob.slice(SALT_LEN + IV_LEN);
  const key = await deriveKeyFromPassword(password, salt);
  if (webCrypto?.subtle) {
    const cryptoKey = await webCrypto.subtle.importKey(
      "raw",
      key,
      { name: "AES-GCM" },
      false,
      ["decrypt"]
    );
    return new Uint8Array(
      await webCrypto.subtle.decrypt(
        { name: "AES-GCM", iv, tagLength: 128 },
        cryptoKey,
        cipher
      )
    );
  }
  const cryptoMod = require("crypto");
  const enc = cipher.slice(0, cipher.length - TAG_LEN);
  const tag = cipher.slice(cipher.length - TAG_LEN);
  const decipher = cryptoMod.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const dec = decipher.update(enc);
  const fin = decipher.final();
  return concatUint8Arrays([new Uint8Array(dec), new Uint8Array(fin)]);
}
