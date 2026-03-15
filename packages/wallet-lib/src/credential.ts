/**
 * Credential encoding/decoding and storage helpers.
 */
import type { Credential } from "./types";
import { encryptCredential, decryptCredential } from "@anonymous-age-verification/crypto";

const CREDENTIAL_VERSION = 1;

export function encodeCredentialForStorage(cred: Credential): Uint8Array {
  const json = JSON.stringify(cred);
  const version = new Uint8Array(1);
  version[0] = CREDENTIAL_VERSION;
  const data = new TextEncoder().encode(json);
  const out = new Uint8Array(1 + data.length);
  out.set(version, 0);
  out.set(data, 1);
  return out;
}

export function decodeCredentialFromStorage(bytes: Uint8Array): Credential {
  if (bytes[0] !== CREDENTIAL_VERSION) {
    throw new Error("Unsupported credential version");
  }
  const json = new TextDecoder().decode(bytes.slice(1));
  return JSON.parse(json) as Credential;
}

export async function saveCredentialEncrypted(
  cred: Credential,
  password: string
): Promise<Uint8Array> {
  const plain = encodeCredentialForStorage(cred);
  return encryptCredential(plain, password);
}

export async function loadCredentialEncrypted(
  blob: Uint8Array,
  password: string
): Promise<Credential> {
  const plain = await decryptCredential(blob, password);
  return decodeCredentialFromStorage(plain);
}
