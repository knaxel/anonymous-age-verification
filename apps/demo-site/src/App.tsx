import React, { useState, useEffect } from "react";

const VERIFIER_URL = "http://localhost:3001";

export default function App() {
  const [status, setStatus] = useState<"unverified" | "loading" | "verified" | "error">("unverified");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "age-verification-request" || event.data?.type === "age-verification-proof") {
        if (event.data.proof && event.data.nullifier && event.data.publicSignals) {
          verifyProof(event.data);
        } else {
          setMessage(event.data?.message || "Wallet responded. For full flow, use Node verifier + circuits.");
          setStatus("error");
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const verifyProof = async (data: { proof: object; nullifier: string; publicSignals: string[] }) => {
    setStatus("loading");
    try {
      const res = await fetch(`${VERIFIER_URL}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proof: data.proof,
          nullifier: data.nullifier,
          domain: window.location.origin,
          publicSignals: data.publicSignals,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setStatus("verified");
        setMessage("Age verified. You can access 18+ content.");
      } else {
        setStatus("error");
        setMessage(json.error || "Verification failed");
      }
    } catch (e) {
      setStatus("error");
      setMessage(String(e));
    }
  };

  const handleVerifyClick = () => {
    setMessage("");
    setStatus("loading");
    const win = window.open(
      "/wallet.html",
      "age-wallet",
      "width=400,height=500"
    );
    if (!win) {
      setMessage("Popup blocked. Allow popups and try again.");
      setStatus("error");
      return;
    }
    setTimeout(() => {
      win.postMessage(
        { type: "request-age-verification", domain: window.location.origin },
        window.location.origin
      );
    }, 500);
    setStatus("unverified");
    setMessage("Complete verification in the wallet popup.");
  };

  return (
    <div style={{ maxWidth: 560, margin: "40px auto", padding: 24, fontFamily: "sans-serif" }}>
      <h1>Age Verification Demo</h1>
      <p style={{ color: "#666" }}>
        This site requires you to prove you are 18+ using an anonymous credential. Your identity is never revealed.
      </p>

      {status === "unverified" && (
        <button
          onClick={handleVerifyClick}
          style={{ padding: "12px 24px", fontSize: 16, cursor: "pointer" }}
        >
          Verify age
        </button>
      )}
      {status === "loading" && <p>Verifying…</p>}
      {status === "verified" && (
        <p style={{ color: "green", fontWeight: "bold" }}>Verified. Welcome.</p>
      )}
      {status === "error" && message && (
        <p style={{ color: "#c00" }}>{message}</p>
      )}

      <hr style={{ margin: "24px 0" }} />
      <p style={{ fontSize: 12, color: "#888" }}>
        Run the issuer (port 3000), verifier (port 3001), and this app (npm run dev). Get a credential from the wallet page first.
      </p>
    </div>
  );
}
