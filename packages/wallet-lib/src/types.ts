/**
 * Credential and issuer types for anonymous age verification.
 */

export interface Credential {
  /** User public key (BabyJub curve: x, y as field elements) */
  pkX: string;
  pkY: string;
  /** Revocation handle (field element as hex) */
  revocationHandle: string;
  /** Age attribute (e.g. 18) */
  age: number;
  /** Issuer EdDSA signature components (R8 point and S scalar) */
  sigR8x: string;
  sigR8y: string;
  sigS: string;
  /** Issuer identifier */
  issuerId: string;
}

export interface IssuerPublicKey {
  issuerId: string;
  /** BabyJub public key (Ax, Ay) */
  ax: string;
  ay: string;
}

/** Revoked list: array of revocation handles (field elements as hex). Pad with "0" for unused slots. */
export type RevokedLeaves = string[];

export interface ProofInputs {
  /** Public: domain (hash of website domain) */
  domain: string;
  /** Public: issuer pubkey */
  issuerAx: string;
  issuerAy: string;
  /** Public: revoked leaves (64 slots) */
  revokedLeaves: RevokedLeaves;
  /** Private: credential + secret */
  pkX: string;
  pkY: string;
  revHandle: string;
  age: number;
  secretKey: string;
  sigR8x: string;
  sigR8y: string;
  sigS: string;
}

export interface ProofResult {
  proof: object;
  publicSignals: string[];
  nullifier: string;
}
