import express from "express";
import cors from "cors";
import {
  createIssuerKeypair,
  credentialMessage,
  signCredentialMessage,
  pubkeyToHex,
} from "./issuer";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Single issuer for demo; in production load from secure storage
let issuerKeypair: { publicKey: [bigint, bigint]; privateKey: Uint8Array } | null = null;

async function ensureIssuer() {
  if (!issuerKeypair) {
    issuerKeypair = await createIssuerKeypair();
  }
  return issuerKeypair;
}

/** POST /issue: request body { pkX, pkY, revHandle, age } (all as hex strings or numbers). Returns signed credential. */
app.post("/issue", async (req, res) => {
  try {
    const { pkX, pkY, revHandle, age } = req.body;
    if (pkX == null || pkY == null || revHandle == null || age == null) {
      return res.status(400).json({ error: "Missing pkX, pkY, revHandle, or age" });
    }
    const toBigInt = (x: string | number) => (typeof x === "string" ? BigInt(x) : BigInt(x));
    const msg = await credentialMessage(
      toBigInt(pkX),
      toBigInt(pkY),
      toBigInt(revHandle),
      Number(age)
    );
    const { privateKey, publicKey } = await ensureIssuer();
    const sig = await signCredentialMessage(privateKey, msg);
    const pubHex = pubkeyToHex(publicKey);
    res.json({
      credential: {
        pkX: typeof pkX === "string" ? pkX : "0x" + BigInt(pkX).toString(16),
        pkY: typeof pkY === "string" ? pkY : "0x" + BigInt(pkY).toString(16),
        revocationHandle: typeof revHandle === "string" ? revHandle : "0x" + BigInt(revHandle).toString(16),
        age: Number(age),
        sigR8x: "0x" + sig.R8[0].toString(16),
        sigR8y: "0x" + sig.R8[1].toString(16),
        sigS: "0x" + sig.S.toString(16),
        issuerId: "demo-issuer",
      },
      issuerPublicKey: {
        issuerId: "demo-issuer",
        ax: pubHex.ax,
        ay: pubHex.ay,
      },
    });
  } catch (e) {
    console.error("Issue error", e);
    res.status(500).json({ error: "Issuance failed" });
  }
});

/** GET /issuer: return current issuer public key */
app.get("/issuer", async (_req, res) => {
  const { publicKey } = await ensureIssuer();
  res.json(pubkeyToHex(publicKey));
});

/** GET /revoked: return list of revoked handles (empty for demo) */
app.get("/revoked", (_req, res) => {
  res.json({ revoked: [] });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Issuer service listening on", PORT);
});
