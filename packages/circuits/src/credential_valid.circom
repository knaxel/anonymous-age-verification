pragma circom 2.0.0;

include "../../../node_modules/circomlib/circuits/poseidon.circom";
include "../../../node_modules/circomlib/circuits/eddsaposeidon.circom";

// Verifies issuer's EdDSA-Poseidon signature over M = Poseidon(pk_x, pk_y, rev_handle, age)
template CredentialValid() {
    signal input pkX;
    signal input pkY;
    signal input revHandle;
    signal input age;

    signal input issuerAx;
    signal input issuerAy;
    signal input sigR8x;
    signal input sigR8y;
    signal input sigS;

    component msgHash = Poseidon(4);
    msgHash.inputs[0] <== pkX;
    msgHash.inputs[1] <== pkY;
    msgHash.inputs[2] <== revHandle;
    msgHash.inputs[3] <== age;

    component verifier = EdDSAPoseidonVerifier();
    verifier.enabled <== 1;
    verifier.Ax <== issuerAx;
    verifier.Ay <== issuerAy;
    verifier.S <== sigS;
    verifier.R8x <== sigR8x;
    verifier.R8y <== sigR8y;
    verifier.M <== msgHash.out;
}
