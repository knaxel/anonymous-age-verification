import React, { useState, useCallback } from "react";
import type { Credential, IssuerPublicKey } from "@anonymous-age-verification/wallet-lib";

const STORAGE_KEY = "age_verification_credential_enc";
const ISSUER_KEY = "age_verification_issuer_pubkey";

export default function PopupApp() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [domain, setDomain] = useState("");

  const loadCredential = useCallback(async (password: string): Promise<Credential | null> => {
    try {
      const enc = localStorage.getItem(STORAGE_KEY);
      if (!enc) {
        setMessage("No credential stored. Get one from the issuer first.");
        setStatus("error");
        return null;
      }
      const { loadCredentialEncrypted } = await import("@anonymous-age-verification/wallet-lib");
      const cred = await loadCredentialEncrypted(
        new Uint8Array(JSON.parse(enc) as number[]),
        password
      );
      return cred;
    } catch (e) {
      setMessage("Wrong password or corrupted credential.");
      setStatus("error");
      return null;
    }
  }, []);

  const handleVerify = async () => {
    setStatus("loading");
    setMessage("");
    const password = (document.getElementById("password") as HTMLInputElement)?.value;
    if (!password) {
      setMessage("Enter password to unlock credential.");
      setStatus("error");
      return;
    }
    const cred = await loadCredential(password);
    if (!cred) return;

    const reqDomain = domain || (document.getElementById("domain") as HTMLInputElement)?.value || "demo.local";
    try {
      const issuerStr = localStorage.getItem(ISSUER_KEY);
      if (!issuerStr) {
        setMessage("No issuer public key. Get a credential from the issuer first.");
        setStatus("error");
        return;
      }
      // For proof generation we need WASM + zkey; in browser these can be loaded from a URL.
      // Here we simulate: send a message to the opener (demo site) that the user approved.
      const targetOrigin = reqDomain.startsWith("http") ? new URL(reqDomain).origin : `https://${reqDomain}`;
      if (window.opener) {
        window.opener.postMessage(
          {
            type: "age-verification-request",
            domain: reqDomain,
            credentialPresent: true,
            message: "Proof generation requires circuit artifacts. Run the full stack (Node) to generate proofs.",
          },
          targetOrigin
        );
        setMessage("Request sent to site. For full proof, use the Node wallet-lib with built circuits.");
      } else {
        setMessage("Open this wallet from a site that requests age verification.");
      }
      setStatus("success");
    } catch (e) {
      setMessage(String(e));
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
        <label>Domain</label>
        <input
          id="domain"
          type="text"
          placeholder="e.g. example.com"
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
