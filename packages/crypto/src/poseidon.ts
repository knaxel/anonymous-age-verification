import { buildPoseidon } from "circomlibjs";

let poseidonInstance: ((inputs: bigint[]) => bigint) | null = null;

export async function getPoseidon(): Promise<(inputs: bigint[]) => bigint> {
  if (!poseidonInstance) {
    const p = await buildPoseidon();
    poseidonInstance = p as (inputs: bigint[]) => bigint;
  }
  return poseidonInstance;
}

export async function poseidonHash(inputs: (bigint | number)[]): Promise<bigint> {
  const P = await getPoseidon();
  const bigints = inputs.map((x) => (typeof x === "number" ? BigInt(x) : x));
  return P(bigints);
}

export function toHex(n: bigint): string {
  return "0x" + n.toString(16);
}

export function fromHex(s: string): bigint {
  return BigInt(s);
}
