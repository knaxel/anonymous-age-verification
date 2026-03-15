import React, { useState, useEffect } from "react";

const VERIFIER_URL = "http://localhost:3001";
// Wallet runs on 5174; demo runs on 5173. Popup must open the wallet origin.
const WALLET_ORIGIN = "http://localhost:5174";

export default function App() {
  const [status, setStatus] = useState<"unverified" | "loading" | "verified" | "error">("unverified");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== WALLET_ORIGIN) return;
      if (event.data?.type === "age-verification-proof") {
        if (event.data.proof && event.data.nullifier && event.data.publicSignals) {
          verifyProof(event.data);
        } else {
          setMessage(event.data?.message || "Wallet did not return a proof.");
          setStatus("error");
        }
      } else if (event.data?.type === "age-verification-request") {
        setMessage(event.data?.message || "Complete verification in the wallet popup.");
        setStatus("error");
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
    setStatus("unverified");
    const popupUrl = `${WALLET_ORIGIN}/popup.html?domain=${encodeURIComponent(window.location.origin)}`;
    const win = window.open(popupUrl, "age-wallet", "width=400,height=520");
    if (!win) {
      setMessage("Popup blocked. Allow popups for this site and try again.");
      setStatus("error");
      return;
    }
    setMessage("Enter your password in the wallet popup and click Verify age.");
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
