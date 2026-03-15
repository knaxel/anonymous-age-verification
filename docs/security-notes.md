# Security Notes

## Replay attacks

- Proof is bound to `domain` and `nullifier`. Verifier stores each used nullifier; a repeated nullifier for the same domain is rejected.  
- Do not log or reuse proofs; treat each verification as one-time.

## Credential cloning

- Credential is stored encrypted under a user-chosen password.  
- Same credential used on multiple sites yields different nullifiers (per domain), so one account per site; no sharing of the same nullifier across sites.  
- If the credential file is copied and decrypted, the same nullifier per domain still applies (one account per domain).

## Issuer tracking

- With **blind issuance**, the issuer never sees the credential message M, so it cannot link the issued credential to the user’s later proofs.  
- With **MVP (non-blind) issuance**, the issuer sees (pkX, pkY, revHandle, age) at issuance time; it could in theory try to correlate if the same values appear elsewhere. Full privacy requires blind issuance.

## Cross-site correlation

- Nullifier is derived from `domain`; different sites get different nullifiers.  
- No shared identifier is revealed in the proof, so sites cannot correlate the same user.

## Sybil resistance

- Enforced by nullifier uniqueness: one nullifier per (user, domain), and the verifier rejects duplicate nullifiers.  
- So one credential cannot create multiple accounts on the same site.

## Trusted setup (Groth16)

- Groth16 requires a circuit-specific trusted setup. If the setup is compromised, fake proofs can be created.  
- Use a multi-party computation (MPC) ceremony for production (e.g. Perpetual Powers of Tau + circuit-specific phase).  
- Document the exact circuit and setup parameters used.

## Post-quantum considerations

- **Hash-based**: Poseidon and Merkle trees are not broken by known quantum attacks.  
- **Blind signature**: MVP uses standard EdDSA; for PQ, replace with a hash-based or lattice-based blind signature.  
- **ZK proof system**: Groth16 is not post-quantum. Plan for migration to a transparent/PQ system (e.g. STARK) by keeping circuit logic and hashes unchanged and swapping only the proof system.

## Operational recommendations

- Run verifier and issuer over HTTPS only.  
- Do not log credentials, secret keys, or any data that could link proofs to users.  
- Rate-limit verification and issuance endpoints.  
- Validate `domain` on the verifier (e.g. allowlist or match request origin).
