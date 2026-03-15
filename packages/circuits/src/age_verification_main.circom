pragma circom 2.0.0;

include "../../../node_modules/circomlib/circuits/poseidon.circom";
include "../../../node_modules/circomlib/circuits/eddsaposeidon.circom";
include "../../../node_modules/circomlib/circuits/comparators.circom";
include "revocation.circom";

// Main age verification circuit.
// Proves: valid credential (issuer sig), age >= 18, nullifier = H(sk, domain), not revoked.
// Public inputs: domain, nullifier, issuerAx, issuerAy, revokedLeaves[0..MAX_REVOKED-1]
// Private inputs: pkX, pkY, revHandle, age, secretKey, sigR8x, sigR8y, sigS
template AgeVerificationMain(maxRevoked) {
    // === PUBLIC INPUTS ===
    signal input domain;
    signal input issuerAx;
    signal input issuerAy;
    signal input revokedLeaves[maxRevoked];

    // === PUBLIC OUTPUTS (exposed for verification) ===
    signal output nullifier;

    // === PRIVATE INPUTS ===
    signal input pkX;
    signal input pkY;
    signal input revHandle;
    signal input age;
    signal input secretKey;
    signal input sigR8x;
    signal input sigR8y;
    signal input sigS;

    // 1. Credential signature valid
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

    // 2. Age >= 18
    component gte = GreaterEqThan(8);
    gte.in[0] <== age;
    gte.in[1] <== 18;
    gte.out === 1;

    // 3. Nullifier
    component nullifierHash = Poseidon(2);
    nullifierHash.inputs[0] <== secretKey;
    nullifierHash.inputs[1] <== domain;
    nullifier <== nullifierHash.out;

    // 4. Not revoked: revHandle not in revokedLeaves
    component revCheck = RevocationCheck(maxRevoked);
    revCheck.revHandle <== revHandle;
    for (var i = 0; i < maxRevoked; i++) {
        revCheck.revokedLeaves[i] <== revokedLeaves[i];
    }
}

// Instantiate with 64 revoked slots (pad with 0 for unused)
component main = AgeVerificationMain(64);
