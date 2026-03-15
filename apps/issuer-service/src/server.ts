import express from "express";
import cors from "cors";
import {
  createIssuerKeypair,
  credentialMessage,
  signCredentialMessage,
  signatureToHex,
  pubkeyToHexAsync,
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

/** Parse pkX/pkY/revHandle from hex string, decimal string, or comma-separated bytes (e.g. from browser field elements). */
function parseToBigInt(x: string | number): bigint {
  if (typeof x === "number" && !Number.isNaN(x)) return BigInt(x);
  const s = String(x).trim();
  if (/^0x[0-9a-fA-F]+$/i.test(s)) return BigInt(s);
  if (/^\d+$/.test(s)) return BigInt(s);
  if (/^[\d,\s]+$/.test(s)) {
    const bytes = s.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n));
    if (bytes.length > 0) return bytes.reduce((acc, b, i) => acc + BigInt(b) * (256n ** BigInt(i)), 0n);
  }
  throw new Error("Invalid number format");
}

/** POST /issue: request body { pkX, pkY, revHandle, age } (hex strings, numbers, or comma-separated bytes). Returns signed credential. */
app.post("/issue", async (req, res) => {
  try {
    const { pkX, pkY, revHandle, age } = req.body;
    if (pkX == null || pkY == null || revHandle == null || age == null) {
      return res.status(400).json({ error: "Missing pkX, pkY, revHandle, or age" });
    }
    const pkXBig = parseToBigInt(pkX);
    const pkYBig = parseToBigInt(pkY);
    const revHandleBig = parseToBigInt(revHandle);
    const msg = await credentialMessage(pkXBig, pkYBig, revHandleBig, Number(age));
    const { privateKey, publicKey } = await ensureIssuer();
    const sig = await signCredentialMessage(privateKey, msg);
    const [sigHex, pubHex] = await Promise.all([signatureToHex(sig), pubkeyToHexAsync(publicKey)]);
    res.json({
      credential: {
        pkX: "0x" + pkXBig.toString(16),
        pkY: "0x" + pkYBig.toString(16),
        revocationHandle: "0x" + revHandleBig.toString(16),
        age: Number(age),
        sigR8x: sigHex.sigR8x,
        sigR8y: sigHex.sigR8y,
        sigS: sigHex.sigS,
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
  res.json(await pubkeyToHexAsync(publicKey));
});

/** GET /revoked: return list of revoked handles (empty for demo) */
app.get("/revoked", (_req, res) => {
  res.json({ revoked: [] });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Issuer service listening on", PORT);
});
