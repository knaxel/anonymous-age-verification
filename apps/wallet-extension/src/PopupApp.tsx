import React, { useState, useCallback, useEffect } from "react";
import type { Credential, IssuerPublicKey, ProofInputs } from "@anonymous-age-verification/wallet-lib";
import { generateProof } from "@anonymous-age-verification/wallet-lib";
import { decryptCredential, bytesToField } from "@anonymous-age-verification/crypto";

const STORAGE_KEY = "age_verification_credential_enc";
const ISSUER_KEY = "age_verification_issuer_pubkey";
const MAX_REVOKED = 64;

/** Decode domain string to a field element (circuit public input) */
function domainToField(domain: string): bigint {
  const bytes = new TextEncoder().encode(domain);
  return bytesToField(bytes.length > 0 ? new Uint8Array(bytes) : new Uint8Array([0]));
}

/** Circuit inputs need decimal strings; credential may store hex or comma-separated bytes (from issuer/circomlibjs) */
function toDecimalString(s: string): string {
  if (typeof s !== "string") return String(s);
  const t = s.trim();
  if (/^0x[0-9a-fA-F]+$/i.test(t)) return BigInt(t).toString();
  if (/^\d+$/.test(t)) return t;
  if (/^0x[\d,\s]+$/.test(t)) {
    const bytes = t.slice(2).split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n));
    if (bytes.length > 0) {
      const n = bytes.reduce((acc, b, i) => acc + BigInt(b) * (256n ** BigInt(i)), 0n);
      return n.toString();
    }
  }
  if (/^[\d,\s]+$/.test(t)) {
    const bytes = t.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n));
    if (bytes.length > 0) {
      const n = bytes.reduce((acc, b, i) => acc + BigInt(b) * (256n ** BigInt(i)), 0n);
      return n.toString();
    }
  }
  throw new Error("Invalid number format");
}

export default function PopupApp() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [domain, setDomain] = useState("");

  // Pre-fill domain from URL ?domain=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const d = params.get("domain");
    if (d) setDomain(d);
  }, []);

  const loadCredentialAndSecret = useCallback(
    async (password: string): Promise<{ credential: Credential; nullifierSecret: Uint8Array } | null> => {
      try {
        const enc = localStorage.getItem(STORAGE_KEY);
        if (!enc) {
          setMessage("No credential stored. Open the wallet page and get a credential first.");
          setStatus("error");
          return null;
        }
        const blob = await decryptCredential(
          new Uint8Array(JSON.parse(enc) as number[]),
          password
        );
        const parsed = JSON.parse(new TextDecoder().decode(blob)) as {
          credential?: Credential;
          nullifierSecret?: number[];
        };
        if (!parsed.credential) {
          setMessage("Old credential format. Get a new credential from the wallet page.");
          setStatus("error");
          return null;
        }
        if (!parsed.nullifierSecret || parsed.nullifierSecret.length === 0) {
          setMessage("Missing nullifier secret. Get a new credential from the wallet page.");
          setStatus("error");
          return null;
        }
        return {
          credential: parsed.credential,
          nullifierSecret: new Uint8Array(parsed.nullifierSecret),
        };
      } catch (e) {
        setMessage("Wrong password or corrupted credential.");
        setStatus("error");
        return null;
      }
    },
    []
  );

  const handleVerify = async () => {
    setStatus("loading");
    setMessage("");
    const password = (document.getElementById("password") as HTMLInputElement)?.value;
    if (!password) {
      setMessage("Enter password to unlock credential.");
      setStatus("error");
      return;
    }
    const loaded = await loadCredentialAndSecret(password);
    if (!loaded) return;

    const reqDomain = domain || (document.getElementById("domain") as HTMLInputElement)?.value?.trim() || "http://localhost:5173";
    const issuerStr = localStorage.getItem(ISSUER_KEY);
    if (!issuerStr) {
      setMessage("No issuer public key. Get a credential from the wallet page first.");
      setStatus("error");
      return;
    }

    try {
      const issuer = JSON.parse(issuerStr) as IssuerPublicKey;
      const { credential, nullifierSecret } = loaded;
      const domainField = domainToField(reqDomain);

      const inputs: ProofInputs = {
        domain: domainField.toString(),
        issuerAx: toDecimalString(issuer.ax),
        issuerAy: toDecimalString(issuer.ay),
        revokedLeaves: new Array(MAX_REVOKED).fill("0"),
        pkX: toDecimalString(credential.pkX),
        pkY: toDecimalString(credential.pkY),
        revHandle: toDecimalString(credential.revocationHandle),
        age: credential.age,
        secretKey: bytesToField(nullifierSecret).toString(),
        sigR8x: toDecimalString(credential.sigR8x),
        sigR8y: toDecimalString(credential.sigR8y),
        sigS: toDecimalString(credential.sigS),
      };

      const origin = window.location.origin;
      const wasmUrl = `${origin}/artifacts/age_verification_main_js/age_verification_main.wasm`;
      const zkeyUrl = `${origin}/artifacts/age_verification_final.zkey`;

      const result = await generateProof(inputs, { wasmPath: wasmUrl, zkeyPath: zkeyUrl });

      if (window.opener) {
        const targetOrigin = reqDomain.startsWith("http") ? new URL(reqDomain).origin : reqDomain;
        window.opener.postMessage(
          {
            type: "age-verification-proof",
            proof: result.proof,
            nullifier: result.nullifier,
            publicSignals: result.publicSignals,
          },
          targetOrigin
        );
        setMessage("Proof sent. You can close this window.");
        setStatus("success");
      } else {
        setMessage("Opened standalone. Use \"Verify age\" on the demo site to open this as a popup.");
        setStatus("error");
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e));
      setStatus("error");
    }
  };

  return (
    <div style={{ width: 320, padding: 16, fontFamily: "sans-serif" }}>
      <h2 style={{ marginTop: 0 }}>Age Verification</h2>
      <p style={{ fontSize: 12, color: "#666" }}>
        Prove you are 18+ without revealing identity.
      </p>
      <div style={{ marginBottom: 8 }}>
        <label>Requesting site (domain)</label>
        <input
          id="domain"
          type="text"
          placeholder="e.g. http://localhost:5173"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          style={{ width: "100%", padding: 6, marginTop: 4 }}
        />
      </div>
      <div style={{ marginBottom: 8 }}>
        <label>Password</label>
        <input
          id="password"
          type="password"
          placeholder="Unlock credential"
          style={{ width: "100%", padding: 6, marginTop: 4 }}
        />
      </div>
      <button
        onClick={handleVerify}
        disabled={status === "loading"}
        style={{ width: "100%", padding: 10, marginTop: 8, cursor: status === "loading" ? "wait" : "pointer" }}
      >
        {status === "loading" ? "Generating proof…" : "Verify age"}
      </button>
      {message && (
        <p style={{ fontSize: 12, color: status === "error" ? "#c00" : "#363", marginTop: 12 }}>
          {message}
        </p>
      )}
    </div>
  );
}
