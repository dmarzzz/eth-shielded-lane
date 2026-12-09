# ADR-0013: The lane's pool is unmodified Orchard; deposits become lane ops funded by receipts

- Status: proposed. The direction (reuse Zcash code and progress as far as the core requirements allow) was set by dmarzzz on 2026-09-20. The mechanism below has not been reviewed by a cryptographer or a client developer, and none of the ADRs it would amend have been edited yet.
- Date: 2026-09-20
- Deciders: dmarzzz
- Would supersede: ADR-0001 (pool semantics), the v0 row of ADR-0005, the deposit tree in ADR-0009
- Would amend: ADR-0012 (stage 0 and its note-format constraint), OQ-1
- Evidence: docs/research/07-zcash-code-reuse.md

## Context
The lane verifies proofs natively in clients. ADR-0008 forbids the payload from spending notes, so no contract ever verifies a lane proof. The BN254 and Poseidon choices in v0 were inherited from EIP-8182, which needed the EVM. The lane does not. EIP-8182 was declined for Hegotá, so its fork slot no longer argues for it either.

Zcash's Orchard stack is MIT/Apache, in production, needs no trusted setup, and is the stack Tachyon and Ragu are being built on. Zakura Common is a faster fork of the same crates. The owner's stated goal is to ride that code and that roadmap, and design requirements outside the core ones may bend to do so.

The core requirements that may not bend:

- R1. Private and public state are decoupled: one writer per structure, delayed reads (ADR-0009).
- R2. The lane commutes with the payload: no account reads, fees from shielded value (ADR-0006).
- R3. Validity is per op and a lane cannot be invalid (ADR-0010).
- R4. Inclusion is enforced by the committee, by hash (ADR-0007, ADR-0010).
- R5. The vault is a turnstile: a pool bug cannot inflate ETH (ADR-0009).
- R6. There is a path to prunable state (ADR-0005 v2).

## Decision
The pool is the Orchard protocol with its circuit and verifying key unmodified. Everything Ethereum-specific lives outside the proof: in the op envelope, the sighash, and the receipt rule.

### Lane op
```
struct LaneOp {
    bundle     : OrchardBundle      // ZIP-225 Orchard fields, byte for byte: actions, flags,
                                    // valueBalance (int64), anchor, proof, spend auth sigs, binding sig
    credit_out : Option<{ recipient: address, value_gwei: uint64 }>
}
sighash = H("eth-shielded-lane/v0", chain_id, bundle effects, credit_out)
op_hash = H(op)                     // covers the signatures too
receipt = sum of settled, unconsumed receipts under op_hash     // zero for every op except a Shield
```

- Values are gwei. `valueBalance` is spends minus outputs, as in Zcash.
- `fee = valueBalance - credit_out.value + receipt.value`, with absent fields as zero. `fee` MUST be at least the lane base fee. This keeps R2: the fee is shielded value that the bundle gives up.
- The spend authorization and binding signatures sign `sighash`. The orchard verifier takes the sighash from the caller, so binding `credit_out` needs no circuit change. A receipt is found by `op_hash`, so the op never has to name a receipt index that does not exist yet when the op is built. A bundle lifted from Zcash or from another chain fails on signatures.
- `nActions` is between 1 and `MAX_ACTIONS_PER_OP`. Wallets pad to two, as Zcash wallets do.

### Deposits become Shield ops
The deposit tree, the second anchor, the per-input selector and the tree tag in ADR-0009 are removed. They existed so the EVM could write shielded commitments. The EVM cannot compute Sinsemilla at reasonable gas, and changing the circuit would forfeit the audited verifying key. Zcash already has the answer: shielding is a bundle with a negative value balance, funded from the transparent side.

1. The wallet builds a Shield op: dummy spends, real outputs, `valueBalance = -(value) + fee`. It computes `op_hash`.
2. The wallet sends a payload transaction to the vault: `deposit(op_hash)` with `value` ETH, a whole number of gwei. The vault appends a receipt `(k, depositor, value_gwei, op_hash)` to a keccak accumulator. No Zcash hash is computed in the EVM.
3. Receipts cross to the shielded domain as EIP-7685-style requests carrying the full receipt, processed only for FULL payloads at least two blocks old. This is the EIP-6110 pattern and replaces the deposit root ring.
4. The Shield op is effective in lane N if `valueBalance + receipt.value >= lane_base_fee`, where `receipt.value` sums every settled, unconsumed receipt under its `op_hash`. It consumes all of them, and any excess is fee. Summing is what stops a grief: someone who sees the deposit in the public mempool and front-runs it with a dust deposit under the same `op_hash` only adds to the fee. A receipt that settles after the op was applied is refunded by rule 5. Nobody else can claim the deposit, because the receipt commits to the op, and the op's outputs are fixed by its proof and signatures.
5. A receipt not consumed within `RECEIPT_EXPIRY` blocks is refunded to `depositor` through the credit outbox.

Writers after this change: the payload writes accounts and the receipt log. The lane writes the notes tree, the nullifier set, the outbox and receipt consumption. Deposit to first spend stays at two blocks plus one lane.

### Op validity
`op_effective` keeps its shape from spec section 4: anchor in the notes root ring as of lane N-1, no nullifier already revealed or seen earlier in canonical order, fee at or above base fee (which is where a negative value balance without a receipt fails), then `BatchValidator` over proofs and signatures with per-op fallback. A failed op is a no-op. R3 and R4 are unchanged.

### State
`ShieldedState` loses `deposit_anchor` handling and gains `settled_receipts`. The notes tree is Orchard's: depth 32, Sinsemilla. The nullifier set is Orchard's. v0 state cost is the same as before: every nullifier is kept.

### Which code verifies
- Consensus verification links the upstream `orchard` crate until the Zakura fork has a published audit. The two keep the same API, so this is a link-time choice.
- Wallet proving may use Zakura Common from day one. A wrong proof from a fast prover is a no-op, not a consensus fault.
- The whole shielded state transition is a pure function of the lane sequence and settled receipts (ADR-0011). It ships as one library behind a C ABI that every client links, as clients do with c-kzg-4844 and blst. A bug in it is a correlated failure, not a chain split, and R5 caps the loss at the vault balance.

### v2
v2 stops being an open proof-system question for this project. Zcash plans Tachyon as a new pool beside Orchard with a migration between them. The lane does the same: add the Tachyon pool when Ragu and the Tachyon circuits are audited, migrate value through the lane. OQ-1 narrows to "can a client verify one Ragu aggregate inside a slot", which needs the benchmarks Ragu has not published yet.

## What this costs
- Stage 0 of ADR-0012 cannot be this pool. Neither Zcash pool runs as an EVM contract, because the contract would have to hash into the note commitment tree (research note 07). The constraint "note format fixed at stage 0" goes away with it. Stage 0 becomes a prototype instead of a product: the state-transition library plus a shadow lane on a devnet. Stages 1 to 4 are unchanged.
- Size. A two-action Orchard op is 9137 bytes (arithmetic from ZIP-225), against roughly 1 KB assumed in OQ-16. 100 ops per lane is about 0.9 MB that every node downloads each slot. 1320 of those bytes per op are in-band ciphertexts that Tachyon removes, and 7264 are the proof that aggregation removes. v0 throughput is bandwidth-bound well before it is verification-bound. OQ-16 and OQ-6 must be redone with these numbers.
- Verification time is unmeasured. ADR-0010 and ADR-0011 already moved proof verification off the attestation path, so the budget is a slot, not three seconds.
- The framing "EIP-8182 v2" (ADR-0001, README section 8) no longer holds. The honest framing is "Orchard, enshrined, with Ethereum's inclusion rule".
- The project becomes downstream of Zcash's schedule for v2.

## Safety review of the unusual parts
- Unmodified circuit. The verifying key is pinned by hash to a named upstream release. Orchard ZSA changes the circuit and is a separate, later decision (OQ-11).
- Units. The vault rejects deposits that are not whole gwei or that exceed 2^63 - 1 gwei. Credits are already gwei (EIP-4895).
- Cross-chain confusion. Keys and note encryption are identical to Zcash Orchard, so address encoding MUST use a distinct prefix. Replay is already closed by the sighash.
- Dummy-spend nullifiers enter the nullifier set, as on Zcash. The circuit derives them, so a Shield op cannot pick a victim's future nullifier without the victim's nullifier key.
- Shield ops are linkable to their deposit. Deposits were already public.
- `MAX_MONEY` in the Zcash wallet crates is sized for ZEC and is below ETH supply in gwei (OQ-21).

## Alternatives
- Keep EIP-8182's Groth16 BN254 pool: keeps stage 0 as a contract and tiny proofs, reuses no Zcash code, needs a ceremony, and leaves v2 as an unsolved proof-system port.
- Sapling on BLS12-381: consensus clients already link the curve, proofs are 192 bytes each and the existing parameters could be reused unmodified. Zcash is moving away from it, there is no path from it to Tachyon, and it still cannot run as a contract because of the Pedersen tree.
- Orchard with the two-tree selector from ADR-0009: forks the circuit, forfeits the audited verifying key, and still needs Sinsemilla in the EVM.
- Wait for Tachyon: no audited code exists to ride yet.

## Consequences if accepted
- Spec v0.3: section 2 (state), section 3 (ops), section 4 (validity), section 9 (crossings), section 10 (v2), constants.
- ADR-0001, ADR-0005, ADR-0009 and ADR-0012 get status lines pointing here.
- Figures SL-Writers, SL-State and the deposit film show a deposit tree and would need a pass. The thread's "the catch" tweet about BN254 tooling would no longer describe the design.
- New open questions: OQ-20 (shared library and its governance), OQ-21 (units and `MAX_MONEY`), OQ-22 (lane bandwidth at Orchard sizes).
