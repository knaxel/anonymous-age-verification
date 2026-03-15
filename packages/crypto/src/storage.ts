/**
 * Encrypt / decrypt credential storage using AES-GCM.
 */
import { deriveKeyFromPassword } from "./keys";

const IV_LEN = 12;
const SALT_LEN = 16;
const TAG_LEN = 16;

export async function encryptCredential(
  plaintext: Uint8Array,
  password: string
): Promise<Uint8Array> {
  const salt = new Uint8Array(SALT_LEN);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(salt);
  } else {
    require("crypto").randomFillSync(salt);
  }
  const iv = new Uint8Array(IV_LEN);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(iv);
  } else {
    require("crypto").randomFillSync(iv);
  }
  const key = await deriveKeyFromPassword(password, salt);
  const cipher = await (async () => {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const cryptoKey = await crypto.subtle.importKey(
        "raw",
        key,
        { name: "AES-GCM" },
        false,
        ["encrypt"]
      );
      return new Uint8Array(
        await crypto.subtle.encrypt(
          { name: "AES-GCM", iv, tagLength: 128 },
          cryptoKey,
          plaintext
        )
      );
    }
    const cryptoMod = require("crypto");
    const cipher = cryptoMod.createCipheriv("aes-256-gcm", key, iv);
    const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag = cipher.getAuthTag();
    return new Uint8Array(Buffer.concat([enc, tag]));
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
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      key,
      { name: "AES-GCM" },
      false,
      ["decrypt"]
    );
    return new Uint8Array(
      await crypto.subtle.decrypt(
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
  return new Uint8Array(Buffer.concat([decipher.update(enc), decipher.final()]));
}
