export type { Credential, IssuerPublicKey, RevokedLeaves, ProofInputs, ProofResult } from "./types";
export { generateProof, defaultArtifactPaths, verifyProof } from "./prove";
export type { ProveOptions } from "./prove";
export {
  encodeCredentialForStorage,
  decodeCredentialFromStorage,
  saveCredentialEncrypted,
  loadCredentialEncrypted,
} from "./credential";
