pragma circom 2.0.0;

include "../../../node_modules/circomlib/circuits/comparators.circom";

// Asserts age >= 18 (age is a field element, 18 fits in 8 bits)
template AgeGte18() {
    signal input age;

    component gte = GreaterEqThan(8);
    gte.in[0] <== age;
    gte.in[1] <== 18;
    gte.out === 1;
}
