import * as snarkjs from "snarkjs";
import type { IssuerRegistry } from "./server";

export interface VerifyBody {
  proof: object;
  nullifier: string;
  domain: string;
  issuerId?: string;
  publicSignals: string[];
}

export async function verifyProofWithSnark(
  proof: object,
  publicSignals: string[],
  vkey: object
): Promise<boolean> {
  return snarkjs.groth16.verify(vkey, publicSignals, proof);
}

export function getVerificationKey(registry: IssuerRegistry, issuerId: string): object | null {
  const issuer = registry.issuers.find((i) => i.issuerId === issuerId);
  return issuer ? issuer.verificationKey : null;
}

export function validateDomain(domain: string, allowedOrigin?: string): boolean {
  if (!domain || typeof domain !== "string") return false;
  try {
    const u = new URL(domain.startsWith("http") ? domain : `https://${domain}`);
    const host = u.hostname;
    if (allowedOrigin) {
      const o = new URL(allowedOrigin);
      return host === o.hostname;
    }
    return host.length > 0;
  } catch {
    return false;
  }
}
