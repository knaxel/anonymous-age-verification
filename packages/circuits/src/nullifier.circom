pragma circom 2.0.0;

include "../../../node_modules/circomlib/circuits/poseidon.circom";

// Computes nullifier = Poseidon(secret_key, domain)
// Used for anti-Sybil: one nullifier per (user, domain)
template Nullifier() {
    signal input secretKey;
    signal input domain;

    signal output nullifier;

    component poseidon = Poseidon(2);
    poseidon.inputs[0] <== secretKey;
    poseidon.inputs[1] <== domain;

    nullifier <== poseidon.out;
}
