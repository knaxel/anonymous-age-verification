# Threat Model

## Assets

- **User identity**: Must not be disclosed to websites or the issuer after issuance.
- **Unlinkability**: User activity must not be linkable across websites or over time (including retroactive deanonymization).

## Adversaries

### Malicious website (relying party)

- **Goals**: Learn user identity or link the same user across sessions/sites.
- **Capabilities**: Can send arbitrary requests, replay or modify messages, store all data received.
- **Mitigations**: Proof reveals only “valid credential + age ≥ 18 + not revoked + nullifier”; no identity or credential content. Nullifier is bound to domain; different site gets a different nullifier so cross-site linking is not possible.

### Malicious issuer

- **Goals**: Link issued credentials to users or to verification events later.
- **Capabilities**: Controls issuance and sees all issuance requests (unless blinded).
- **Mitigations**: Blind issuance (MVP uses direct issuance; full design uses blind signatures so issuer never sees the credential message). Credential and proofs do not contain stable identifiers the issuer can correlate.

### Eavesdropper

- **Goals**: Learn identity or link users from network traffic.
- **Mitigations**: All verification traffic is proof + nullifier + public inputs; no identity. Use HTTPS for all endpoints.

### Sybil attacker

- **Goals**: Create many accounts from one credential.
- **Capabilities**: Can reuse credential and try to generate many proofs.
- **Mitigations**: Nullifier = Poseidon(secret_key, domain) is deterministic per (user, domain). Verifier stores used nullifiers; duplicate nullifier is rejected. One account per credential per domain.

## Assumptions

- Issuer correctly verifies identity and only issues credentials for age ≥ 18.
- User’s device and wallet are trusted for key generation and proof creation.
- Revocation list and issuer public keys are authentic (e.g., delivered over HTTPS and/or PKI).
- Circom/snarkjs and the circuit implementation are correct and the trusted setup was performed securely (or use transparent setup in future).

## Out of scope

- Compromised user device or wallet (e.g., malware): attacker can steal credential and keys.
- Issuer coercion: issuer could be forced to issue or revoke; we do not model legal/policy controls.
- Side channels (timing, power) on the prover or verifier are not explicitly mitigated here.
