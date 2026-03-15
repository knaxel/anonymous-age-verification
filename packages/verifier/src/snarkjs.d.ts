declare module "snarkjs" {
  export const groth16: {
    verify(vkey: object, publicSignals: string[], proof: object): Promise<boolean>;
  };
}
