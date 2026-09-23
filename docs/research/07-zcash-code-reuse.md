# Zcash code reuse: primary-source notes

Last reviewed: 2026-09-20. Every number below was read from the linked source on that date. Arithmetic built on those numbers is labeled as arithmetic.

## Why this note exists

ADR-0001 took EIP-8182's note model (Poseidon, Groth16 over BN254) as the pool. The owner's goal as of 2026-09-20 is to reuse as much Zcash code and ongoing Zcash work as possible. This note records what exists to be reused and what the Orchard wire format costs. The decision is in ADR-0013.

## Zakura and Zakura Common

- Zakura is "a consensus-compatible Zcash full node written in Rust, built for scale", forked from Zebra (github.com/zakura-core/zakura README). It is a node for the Zcash chain. Nothing in the node itself applies to an Ethereum lane.
- Zakura Common (github.com/zakura-core/common) is the reusable part: forks of the Zcash cryptography and protocol crates, each licensed Apache-2.0/MIT. Crates and their upstreams as listed in the repo:

| Zakura crate | Fork of |
|---|---|
| zakura-orchard | orchard 0.15.5 |
| zakura-sapling-crypto | sapling-crypto 0.7.0 |
| zakura-proofs | zcash_proofs 0.30.0 |
| zakura-primitives | zcash_primitives 0.30.0 |
| zakura-keys | zcash_keys 0.16.1 |
| zakura-halo2-proofs, -gadgets, -poseidon | halo2_proofs 0.3.5, halo2_gadgets 0.5.0, halo2_poseidon 0.1.0 |
| zakura-pasta-curves | pasta_curves 0.5.2 |
| zakura-sinsemilla | sinsemilla 0.1.0 |
| zakura-reddsa, zakura-redjubjub | reddsa 0.5.2, redjubjub 0.8.0 |
| zakura-bellman, zakura-bls12-381, zakura-jubjub, zakura-pairing | bellman 0.14.0, bls12_381 0.8.0, jubjub 0.10.0, pairing 0.23.0 |

- The repo states it keeps semantic versioning against upstream, with listed exceptions. Inference: a consumer can switch between the upstream crate and the Zakura fork at link time.
- Performance claims from the Zakura Common announcement (zakura.com/announcements/zakura-common/), vendor numbers, not reproduced here: mobile proof generation "more than 14x faster", Sinsemilla hashing "more than 21x faster", trial decryption "more than 1.5x faster", zk-SNARK verification "between 4x and 8x faster", transaction creation from over 3 seconds to under 200 ms in many cases. The announcement says Tachyon has moved onto the same libraries.
- Audit status of the Zakura forks: not stated in either repo or in the announcement as of the review date.

## Upstream orchard crate

- License: "MIT OR Apache-2.0" (docs.rs orchard 0.15.5; github.com/zcash/orchard README).
- The verifier takes the signed message from the caller: `BatchValidator::add_bundle<V: Copy + Into<i64>>(bundle: &Bundle<Authorized, V>, sighash: [u8; 32])`. `Bundle` is generic over the value-balance type `V`. Inference: a non-Zcash chain can define its own sighash and its own value type without touching the circuit or the crate.
- `BatchValidator::validate` checks all proofs and signatures in the batch and returns one boolean.

## Orchard wire format (ZIP-225)

- One action is 820 bytes: cv 32, nullifier 32, rk 32, cmx 32, ephemeralKey 32, encCiphertext 580, outCiphertext 80.
- Proof bytes for a bundle: "2720 + 2272 * nActionsOrchard".
- One spend authorization signature per action, 64 bytes each. One binding signature per bundle, 64 bytes.
- One anchor per bundle, 32 bytes. `flagsOrchard` is one byte with `enableSpendsOrchard` and `enableOutputsOrchard`. `valueBalanceOrchard` is an `int64`, "the net value of Orchard spends minus outputs".

Arithmetic, two-action bundle (the builder's usual padding): actions 1640 + proof 7264 + action signatures 128 + binding signature 64 + anchor 32 + flags 1 + value balance 8 = 9137 bytes. Of that, 1320 bytes are the in-band note ciphertexts and 7264 bytes are the proof.

Arithmetic, value range: an `int64` of gwei reaches about 9.2 billion ETH, so ETH supply fits if notes are denominated in gwei. It does not fit in wei (2^63 wei is about 9.2 ETH). The beacon chain and EIP-4895 withdrawals already denominate in gwei.

## EVM verifier availability

- EIP-2537 (BLS12-381 precompiles at 0x0b to 0x11) is Final and is listed in the Pectra meta EIP-7600, which activated on mainnet at epoch 364032. OQ-1's earlier wording, "the EVM only has BN254 pairing precompiles", was out of date.
- There is still no precompile for the Pasta curves, Jubjub, Sinsemilla or the Sapling Pedersen hash. Inference: neither Zcash pool can be run as an EVM contract at reasonable gas, because the contract would have to hash into the note commitment tree. Sapling's proof could be checked through EIP-2537, its tree could not.

## What this means for reuse

- Usable as is: the Orchard circuit and verifying key, the orchard crate (bundle building, proving, batch verification), Sinsemilla tree code, RedPallas signatures, key derivation and address logic, note encryption and wallet scanning from the librustzcash family.
- Not usable: anything in a Zcash node (Zebra, Zakura), the Zcash transaction format outside the Orchard bundle, ZIP-244 sighash, Zcash fee rules.
- Open: `zcash_protocol` enforces a `MAX_MONEY` bound sized for ZEC. ETH supply in gwei exceeds it. This is recalled from the crate, not re-read on the review date, and is tracked as OQ-21.

## Sources

- https://github.com/zakura-core/common
- https://github.com/zakura-core/zakura
- https://zakura.com/announcements/zakura-common/
- https://z.cash/ecosystem/zakura/
- https://docs.rs/orchard/latest/orchard/bundle/struct.BatchValidator.html
- https://github.com/zcash/orchard
- https://zips.z.cash/zip-0225
- https://eips.ethereum.org/EIPS/eip-2537
- https://eips.ethereum.org/EIPS/eip-7600
