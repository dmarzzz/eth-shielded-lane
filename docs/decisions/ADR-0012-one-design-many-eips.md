# ADR-0012: One design, delivered as a sequence of EIPs

- Status: accepted
- Date: 2026-09-19 (staging compressed the same day so the lane lands by end of 2028)
- Deciders: dmarzzz
- Resolves: OQ-14

## Context
EIP-8182 was declined for Hegotá on 2026-09-14 in favor of the frames path (EIP-8141, EIP-8250, EIP-8272, with FOCIL). A shielded lane enshrines more than 8182 did, so pitching it as one EIP for one fork is not credible. The design does decompose: each piece is useful without the ones after it, and the early pieces are already scheduled.

## Decision
The shielded lane is presented as one target design that switches on in stages, each stage its own EIP or set of EIPs.

| Stage | Rides | What ships | What it buys by itself |
|---|---|---|---|
| 0 | no fork (target: end of 2026) | A shielded pool as a contract, with the final note format, nullifier derivation and deposit leaf format | Private transfers today, with relayers, and an anonymity set that carries forward |
| 1 | Hegotá (about mid 2027) | Nothing new from this proposal: FOCIL (EIP-7805) and frame transactions (EIP-8141) land, plus keyed nonces and recent roots if included | The stage 0 pool gets forced inclusion and no longer needs relayers |
| 2 | I* (about early 2028) | The two mailboxes and the shielded state domain, together with a gas carve-out that only inclusion-list transactions can consume | Single-writer state (ADR-0009, ADR-0011), exits with no user transaction, and FOCIL's block-full excuse closed |
| 3 | J* (about late 2028) | The lane: lane inclusion lists, the committee duty, per-op validity, the beacon block fields | Builder-free inclusion for shielded ops with their own resource budget (ADR-0010). Target: live by end of 2028 |
| 4 | K* or later | One aggregate proof per lane and windowed nullifiers | State and verification costs stop growing with usage. Research-gated (OQ-1, OQ-2, OQ-3) |

Fork dates other than the Glamsterdam and L* targets are estimates from the EF's stated average of 7.2 months per fork (protocol priorities post, 2026-09-07). The schedule is aggressive: stage 3 lands about a year after Hegotá, and it assumes stages 2 and 3 are each accepted into the first fork they could ride.

Constraint that makes the staging real: the note format, the nullifier derivation (including the tree tag) and the deposit leaf format are fixed at stage 0, so the stage 0 pool's notes are the lane's notes and the anonymity set carries across every stage without a migration.

## Alternatives
- Pitch the lane as one EIP: the fork just declined a smaller version of that.
- Pitch only the state model: drops the inclusion argument, which is the part of the thesis that is about builders.
- Stop at stage 1: legitimate outcome. If measurement after stages 0 and 1 shows private transfers are included reliably and cheaply, stages 3 and 4 need a new justification.

## Consequences
- Each stage has its own exit criterion and can be argued on its own.
- Stage 0 depends on nothing this dossier invents.
- The thread and README describe the end state and say plainly that it arrives in pieces.
