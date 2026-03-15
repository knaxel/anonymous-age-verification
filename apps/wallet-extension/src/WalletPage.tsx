import React, { useState } from "react";
import { saveCredentialEncrypted } from "@anonymous-age-verification/wallet-lib";
import type { Credential } from "@anonymous-age-verification/wallet-lib";

const STORAGE_KEY = "age_verification_credential_enc";
const ISSUER_KEY = "age_verification_issuer_pubkey";
const ISSUER_URL = "http://localhost:3000";

export default function WalletPage() {
  const [step, setStep] = useState<"intro" | "issuing" | "done" | "error">("intro");
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");

  const handleGetCredential = async () => {
    setStep("issuing");
    setMessage("");
    try {
      const { generateSecretKey } = await import("@anonymous-age-verification/crypto");
      const { buildEddsa } = await import("circomlibjs");
      const eddsa = await buildEddsa();
      const sk = generateSecretKey();
      const [pkX, pkY] = eddsa.prv2pub(sk);
      const revHandleSk = generateSecretKey();
      const revHandle = BigInt("0x" + Array.from(revHandleSk.slice(0, 31))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(""));
      const age = 18;

      const res = await fetch(`${ISSUER_URL}/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pkX: "0x" + pkX.toString(16),
          pkY: "0x" + pkY.toString(16),
          revHandle: "0x" + revHandle.toString(16),
          age,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || res.statusText);
      }
      const data = await res.json();
      const cred: Credential = data.credential;
      const pwd = password || "demo-password";
      const blob = await saveCredentialEncrypted(cred, pwd);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(blob)));
      localStorage.setItem(ISSUER_KEY, JSON.stringify(data.issuerPublicKey));
      setMessage("Credential saved. You can now verify your age on supported sites.");
      setStep("done");
    } catch (e) {
      setMessage(String(e));
      setStep("error");
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: 24, fontFamily: "sans-serif" }}>
      <h1>Age Verification Wallet</h1>
      <p style={{ color: "#666" }}>
        Get an anonymous credential from the issuer, then use it to prove you are 18+ on websites without revealing your identity.
      </p>

      {step === "intro" && (
        <>
          <p>Set a password to encrypt your credential (or use default for demo):</p>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: "100%", padding: 8, marginBottom: 12 }}
          />
          <button
            onClick={handleGetCredential}
            style={{ padding: "10px 20px", cursor: "pointer" }}
          >
            Get credential from issuer
          </button>
        </>
      )}

      {step === "issuing" && <p>Requesting credential from issuer…</p>}
      {step === "done" && <p style={{ color: "green" }}>{message}</p>}
      {step === "error" && (
        <>
          <p style={{ color: "#c00" }}>{message}</p>
          <button onClick={() => setStep("intro")}>Try again</button>
        </>
      )}
    </div>
  );
}
