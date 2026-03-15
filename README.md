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

---

## Quick start: run the example

Do this once to get everything built and running.

### 1. Prerequisites

- **Node.js 18+** — [nodejs.org](https://nodejs.org)
- **Circom 2** — must be on your PATH. Install from [github.com/iden3/circom](https://github.com/iden3/circom). Check with:
  ```bash
  circom --version
  ```

### 2. One-time setup (from repo root)

```bash
# Install dependencies
npm install

# Build TypeScript packages (crypto, wallet-lib, verifier, issuer, apps)
npm run build

# Build ZK circuits (uses Circom 2)
npm run build:circuits

# Trusted setup for Groth16 (~2–5 min; creates proving key + verification key)
npm run setup:circuits

# Copy circuit artifacts into the wallet app so the browser can load WASM + zkey for proof generation
npm run copy-artifacts -w apps/wallet-extension
```

If `setup:circuits` fails with "circuit too big for this power of tau", the script is already set to use power 15; just run it again (and remove any existing `packages/circuits/build/age_verification_final.zkey` if you had a bad run).

### 3. Start the three services

Use **three terminals** (or run issuer and verifier in the background).

**Terminal 1 — Issuer (port 3000)**  
Issues credentials to users.

```bash
npm run issuer
```

**Terminal 2 — Verifier (port 3001)**  
Verifies proofs and stores nullifiers for the demo site.

```bash
npm run verifier
```

**Terminal 3 — Demo site (port 5173)**  
The website that asks for age verification.

```bash
npm run demo
```

Leave all three running.

### 4. Use the demo

1. **Get a credential**
   - In a **fourth terminal**, run: `npm run wallet`. That starts the wallet dev server on **http://localhost:5174/**.
   - In your browser, open **http://localhost:5174/wallet.html**.
   - Enter a password (e.g. `demo-password`) and click **“Get credential from issuer”**. The wallet calls the issuer at localhost:3000 and stores an encrypted credential (including the nullifier secret needed for proofs).

2. **Verify age on the demo site**
   - Open **http://localhost:5173/** (the demo site).
   - Click **“Verify age”**. A popup opens to **http://localhost:5174/popup.html** with the requesting domain pre-filled.
   - Enter your password and click **“Verify age”** in the popup. The wallet generates a ZK proof (using the WASM + zkey from `public/artifacts`), then sends the proof to the demo site. The demo site forwards it to the verifier; if valid, you see “Age verified.”

3. **Ports in use**
   - **Issuer (3000) / Verifier (3001):** If you get **EADDRINUSE**, another process has that port (e.g. a previous issuer/verifier). Stop it or use another port (`PORT=3002 npm run issuer`).
   - **Demo (5173) / Wallet (5174):** Both Vite configs use `strictPort: true`, so the demo will only run on 5173 and the wallet on 5174. If one says "Port 5173 is in use", something else is using it—e.g. another Vite dev server or the other app. Stop the other process so that:
     - **Demo** runs on **http://localhost:5173**
     - **Wallet** runs on **http://localhost:5174**
   - On Windows, find what’s using a port: `netstat -ano | findstr :5173` then `taskkill /PID <pid> /F` if needed.

4. **What the verifier does**
   - After a successful proof, the verifier stores the nullifier for that domain. Using the same credential on the same site again sends the same nullifier, so the verifier rejects it (one account per credential per site).

---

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
