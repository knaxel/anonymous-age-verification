# System Architecture

## Overview

The anonymous age verification system has three main parties:

1. **Issuer** (government or trusted authority): Verifies identity once and issues an anonymous credential.
2. **User / Wallet**: Holds the credential and generates zero-knowledge proofs for websites.
3. **Verifier** (relying party / website): Verifies proofs and enforces one account per credential per domain via nullifiers.

## High-Level Flow

```mermaid
flowchart TB
  subgraph user [User Device]
    Wallet[Browser Wallet]
    Cred[Encrypted Credential]
    ZKProver[ZK Prover]
    Wallet --> Cred
    Wallet --> ZKProver
  end

  subgraph issuer [Issuer]
    IdCheck[Identity Verification]
    BlindSig[Blind Signer]
    RevAcc[Revocation Accumulator]
    IdCheck --> BlindSig
    BlindSig --> RevAcc
  end

  subgraph verifier [Relying Party]
    VerifierAPI[Node.js Verifier]
    NullifierDB[(Used Nullifiers)]
    IssuerRegistry[Issuer Public Keys]
    VerifierAPI --> NullifierDB
    VerifierAPI --> IssuerRegistry
  end

  User1[User] -->|"1. Verify identity"| IdCheck
  User1 -->|"2. Blind issuance"| BlindSig
  BlindSig -->|"3. Anonymous credential"| Wallet
  User1 -->|"4. ZK proof + nullifier"| VerifierAPI
  VerifierAPI -->|"5. Verify; store nullifier"| NullifierDB
  Issuer -->|Publish keys + revocation root| IssuerRegistry
```

## Components

### 1. Circuits (`packages/circuits`)

- **age_verification_main.circom**: Main circuit that composes credential validity, age ≥ 18, nullifier derivation, and revocation check.
- **nullifier.circom**: `nullifier = Poseidon(secret_key, domain)`.
- **age_gte_18.circom**: Range check for age attribute.
- **credential_valid.circom**: EdDSA-Poseidon signature verification over credential message.
- **revocation.circom**: Proves revocation_handle is not in the revoked list (fixed-size exclusion).

Build: compile with Circom 2, then run trusted setup (Phase 1 + Phase 2) to produce `.zkey` and `verification_key.json`.

### 2. Crypto (`packages/crypto`)

- Poseidon hash (via circomlibjs).
- Key generation and derivation (PBKDF2 for storage key).
- Encrypt/decrypt credential storage (AES-GCM).

### 3. Wallet library (`packages/wallet-lib`)

- Build proof inputs from credential + domain.
- Call snarkjs to generate Groth16 proof.
- Encode/decode and encrypt credential for storage.

### 4. Verifier (`packages/verifier`)

- HTTP API: `POST /verify` (proof, nullifier, domain, publicSignals), `GET /issuers`.
- Verifies proof with snarkjs using issuer verification key.
- Stores used nullifiers in memory (use DB in production) to prevent reuse.

### 5. Issuer service (`apps/issuer-service`)

- `POST /issue`: accepts (pkX, pkY, revHandle, age), signs credential message M = Poseidon(pkX, pkY, revHandle, age) with EdDSA-Poseidon, returns credential + issuer public key.
- `GET /issuer`, `GET /revoked`.
- For full privacy, issuance should use a blind signature protocol so the issuer never sees M.

### 6. Wallet UI (`apps/wallet-extension`)

- **Wallet page**: get credential from issuer, encrypt and store locally.
- **Popup**: unlock with password, (optionally) generate proof and send to requesting site.

### 7. Demo site (`apps/demo-site`)

- "Verify age" button; opens wallet popup; sends proof to verifier API; shows success/failure.

## Data Flow

- **Issuance**: User proves identity at issuer → generates keypair locally → sends public key + revocation handle + age to issuer (or blinded) → issuer signs → user stores credential encrypted.
- **Verification**: User enters domain and password → wallet builds witness and runs circuit WASM + snarkjs → sends (proof, nullifier, publicSignals) to site → site forwards to verifier → verifier checks proof and nullifier uniqueness → returns ok/fail.

## Deployment Notes

- Verifier and issuer can run on separate hosts; verifier needs the verification key and (optionally) revocation list for each issuer.
- Circuits must be built and trusted setup run once per circuit version; verification key is then static for that circuit.
