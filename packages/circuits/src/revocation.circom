pragma circom 2.0.0;

// Prove revocation_handle is NOT in the revoked list (fixed size)
// For each revoked leaf, assert rev_handle != leaf (inverse exists)
template RevocationCheck(n) {
    signal input revHandle;
    signal input revokedLeaves[n];

    // For each i: (revHandle - revokedLeaves[i]) * inv[i] === 1  =>  revHandle != revokedLeaves[i]
    // Use 1 - (revHandle - leaf) * inv === 0 when revHandle != leaf; when equal, no valid inv exists
    component inv[n];
    for (var i = 0; i < n; i++) {
        inv[i] = NonEqual();
        inv[i].in[0] <== revHandle;
        inv[i].in[1] <== revokedLeaves[i];
    }
}

// Helper: assert a !== b (both field elements). When a==b, (a-b) has no inverse.
template NonEqual() {
    signal input in[2];
    signal diff;
    diff <== in[0] - in[1];
    signal inv;
    inv <-- diff != 0 ? 1 / diff : 0;
    diff * inv === 1;
}
