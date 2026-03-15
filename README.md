# Privacy-Preserving Anonymous Age Verification

A system that lets websites verify a user is **18+ and a unique human** without learning their identity. A trusted issuer grants an anonymous credential; users prove possession and age with **zero-knowledge proofs**; **nullifiers** bound to each site prevent multiple accounts.

## Features

- **Anonymous verification**: Prove age ≥ 18 without revealing identity.
- **Anti-Sybil**: One nullifier per (user, domain) — one account per site.
- **No cross-site linking**: Nullifier depends on domain; different sites see different values.
- **Revocation**: Issuer can revoke credentials; circuit proves “not revoked.”
- **Multi-issuer**: Verifier can accept credentials from multiple issuers.

## Architecture

- **Issuer**: Verifies identity, signs credential (EdDSA-Poseidon). Target: blind issuance so issuer cannot link.
- **Wallet**: Stores encrypted credential; generates ZK proof (Groth16) for verification.
- **Verifier**: Checks proof and nullifier; stores used nullifiers to prevent reuse.

See [docs/architecture.md](docs/architecture.md), [docs/threat-model.md](docs/threat-model.md), [docs/protocol.md](docs/protocol.md), and [docs/security-notes.md](docs/security-notes.md).

## Project structure

```
packages/
  circuits/     # Circom circuits (nullifier, age, credential, revocation, main)
  crypto/       # Poseidon, keys, credential encryption
  verifier/     # Node.js verifier API
  wallet-lib/   # Proof generation, credential encode/decode
apps/
  issuer-service/  # Issuer API (EdDSA-Poseidon signer)
  wallet-extension/ # Browser wallet UI (get credential, verify age)
  demo-site/       # Demo site that calls verifier
docs/           # Architecture, threat model, protocol, security notes
```

## Prerequisites

- **Node.js** 18+
- **Circom 2** ([iden3/circom](https://github.com/iden3/circom)) on `PATH` for building circuits

## Install and build

```bash
npm install
npm run build
```

Build circuits (requires Circom 2):

```bash
npm run build:circuits
```

Trusted setup (Groth16; development only — use MPC ceremony for production):

```bash
npm run setup:circuits
```

## Run

1. **Issuer** (port 3000):

   ```bash
   npm run issuer
   ```

2. **Verifier** (port 3001):

   ```bash
   npm run verifier
   ```

3. **Demo site** (e.g. port 5173):

   ```bash
   npm run demo
   ```

4. **Wallet** (get credential, then verify):

   Open `apps/wallet-extension/wallet.html` (or run `npm run wallet` in wallet-extension) to obtain a credential from the issuer. Then use the popup or demo site to verify age.

## Usage flow

1. User opens wallet page, requests credential from issuer (after identity verification in production).
2. Wallet stores credential encrypted with password.
3. On a site that requires age verification, user clicks “Verify age” → wallet popup → user unlocks → proof is generated and sent to the site.
4. Site sends proof + nullifier to verifier; verifier checks proof and nullifier uniqueness → success/fail.

## Security

- **Replay**: Nullifier is single-use per domain.
- **Sybil**: Same credential on same site yields same nullifier; duplicate rejected.
- **Cross-site**: Nullifier bound to domain; no shared identifier.
- **Trusted setup**: Groth16 requires a secure ceremony for production; see [docs/security-notes.md](docs/security-notes.md).

## License

See [LICENSE](LICENSE).
