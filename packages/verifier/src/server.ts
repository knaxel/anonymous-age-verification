import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import {
  verifyProofWithSnark,
  getVerificationKey,
  validateDomain,
  type VerifyBody,
} from "./verify";

export interface IssuerRegistry {
  issuers: Array<{
    issuerId: string;
    verificationKey: object;
    revocationRoot?: string;
  }>;
}

// In-memory nullifier store (use DB in production)
const usedNullifiers = new Map<string, { domain: string; at: number }>();

// Default issuer registry: load from file or use mock
function loadIssuerRegistry(): IssuerRegistry {
  const vkeyPath = path.join(
    __dirname,
    "../../circuits/build/verification_key.json"
  );
  if (!fs.existsSync(vkeyPath)) {
    return {
      issuers: [],
    };
  }
  const vkey = JSON.parse(fs.readFileSync(vkeyPath, "utf-8"));
  return {
    issuers: [
      {
        issuerId: "demo-issuer",
        verificationKey: vkey,
      },
    ],
  };
}

const registry = loadIssuerRegistry();
const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/issuers", (_req, res) => {
  res.json({
    issuers: registry.issuers.map((i) => ({
      issuerId: i.issuerId,
      revocationRoot: i.revocationRoot,
    })),
  });
});

app.post("/verify", async (req, res) => {
  try {
    const body = req.body as VerifyBody;
    const { proof, nullifier, domain, publicSignals } = body;
    const issuerId = body.issuerId || registry.issuers[0]?.issuerId;

    if (!proof || !nullifier || !domain || !Array.isArray(publicSignals)) {
      return res.status(400).json({ ok: false, error: "Missing proof, nullifier, domain, or publicSignals" });
    }

    if (!validateDomain(domain)) {
      return res.status(400).json({ ok: false, error: "Invalid domain" });
    }

    const key = `${domain}:${nullifier}`;
    if (usedNullifiers.has(key)) {
      return res.status(400).json({ ok: false, error: "Nullifier already used" });
    }

    const vkey = getVerificationKey(registry, issuerId!);
    if (!vkey) {
      return res.status(400).json({ ok: false, error: "Unknown issuer" });
    }

    const valid = await verifyProofWithSnark(proof, publicSignals, vkey);
    if (!valid) {
      return res.status(400).json({ ok: false, error: "Invalid proof" });
    }

    usedNullifiers.set(key, { domain, at: Date.now() });
    res.json({ ok: true });
  } catch (e) {
    console.error("Verify error", e);
    res.status(500).json({ ok: false, error: "Verification failed" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log("Verifier listening on", PORT);
});
