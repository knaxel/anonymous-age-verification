/** Polyfill Buffer for dependencies (e.g. circomlibjs) that expect it in the browser */
import { Buffer } from "buffer";
(globalThis as typeof globalThis & { Buffer: typeof Buffer }).Buffer = Buffer;

import React from "react";
import ReactDOM from "react-dom/client";
import WalletPage from "./WalletPage";

function showError(msg: string) {
  const root = document.getElementById("root");
  if (root) {
    root.innerHTML = `<h1>Age Verification Wallet</h1><p style="color:#c00">${msg}</p>`;
  }
}

try {
  const rootEl = document.getElementById("root");
  if (!rootEl) {
    showError("Root element #root not found.");
  } else {
    ReactDOM.createRoot(rootEl).render(
      <React.StrictMode>
        <WalletPage />
      </React.StrictMode>
    );
  }
} catch (e) {
  showError("Failed to load wallet: " + String(e));
}
