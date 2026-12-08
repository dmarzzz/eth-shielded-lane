# Changelog

## 2026-12-08
- Status note added at the top of the README after the Ethereum Foundation's BN254 warning of 2026-12-06. The v0 pool (Groth16 over BN254) and stage 0 of ADR-0012 have to be replaced, the shielded protocol is treated as a parameter with a post-quantum requirement, and FOCIL's place in Hegotá is in question after the core developer call of 2026-12-03. OQ-10 reopened. Section 8's framing for the first public post marked superseded. No ADR or spec text changed.
- `media/figures/SL-DesignSpace.png` added with its source: three blocks on one axis, from privacy as contract pools, through the shielded lane, to a fully private chain.
- `media/figures/SL-Timing.png` redrawn against EIP-7805 as published: committee lists from t=0 to the view freeze at t=9, merge between t=9 and the commit, execution is the payload then the lane (no block-end ops since ADR-0009). ADR-0008 still says 8 s and 11 s; the spec text is unchanged.

## 2026-09-22
- `artifacts.yaml` added (artifact manifest v1): deployment, codebases and content with current and earlier versions. Films renamed to carry their version (`SL-Film-v6.mp4`, `SL-DepositFlow-v2.mp4`, `SL-UnshieldFlow-v2.mp4`); the previous builds restored from git history beside them as `-v5` and `-v1`. README section 12 says how to keep the manifest right.

## 2026-09-20
- ADR-0013 proposed: the lane's pool is unmodified Orchard, linked from the upstream or Zakura Common crates, and deposits become Shield ops funded by vault receipts. Not applied to the spec or to the ADRs it would amend. OQ-20 (shared library governance), OQ-21 (units and `MAX_MONEY`) and OQ-22 (lane bandwidth at Orchard sizes) opened.
- Research note 07: what Zakura Common contains, the orchard verifier API, ZIP-225 byte sizes, EIP-2537 status. OQ-1 corrected: the EVM has had BLS12-381 precompiles since Pectra.

## 2026-09-19
- Media redone in its final look: plain figure titles, no chrome, nesting in data structures drawn as boxes, calmer glow, the author's logo. The explainer film now shows three block states (filling, proposed and attested, sealed), gives the viewer a breath before transactions arrive, and ends on a card with a QR code to this repository. Sources for everything are in `media/src/`.
- Second red team, two reports: `docs/redteam-2026-09-19-crossings.md` (the separation property and both crossings) and `docs/redteam-2026-09-19-consensus-alternatives.md` (fork choice, incentives, attester load, alternatives table, staged path).
- ADR-0009: one writer per structure. Deposits get their own payload-written tree, read by lanes two blocks late; the deposit queue and block-end drain are removed. Unshields become system credits paid from a lane-written outbox at the start of the next full payload (EIP-4895 pattern, vault as turnstile); the transparent-UTXO unshield and its claim transaction are removed. Supersedes parts of ADR-0003 and ADR-0004.
- ADR-0010: validity is per op and a lane cannot be invalid. Fixes the attack where one user sends conflicting ops to two listers and no valid block exists. Inclusion is checked by hash; listers are partitioned with redundancy `r` (OQ-18 opened).
- ADR-0011: the lane root is verified one slot late and shielded state is its own domain committed in the beacon state. Makes ADR-0008's withholding claim true.
- Spec draft v0.2 rewritten around the three ADRs. Crossings table now gives earliest blocks: deposit N+2, respend N+1, unshield credit N+1.
- Roadmap table corrected against EIP-8081: FOCIL and EIP-8141 are SFI for Hegotá, EIP-8250 and EIP-8272 are PFI, EIP-8182 was declined on 2026-09-14.
- Consistency pass after v0.2: status notes on ADR-0001, 0005, 0006, 0007; README ADR table marks 0004 superseded; OQ-9 and OQ-14 rewritten, OQ-19 (network privacy of lane gossip) opened; spec gains a gossip-privacy line, the engine API additions and a constants table; ADR-0000 gains the orderflow position (public txs sent privately, private ops gossiped publicly).
- ADR-0012: one design, delivered as a sequence of EIPs. Resolves OQ-14.
- Last adversarial pass on the separation: deposit leaves are computed by the vault from the ETH received (no opaque leaves), nullifier derivation carries a tree tag, deposit roots cross as EIP-7685-style requests mirrored in the beacon state, unshields queue with an excess fee instead of being dropped at a cap, reorg-induced no-ops are not lister faults.
- `media/` added: seven figures, the explainer film and the two crossing animations, with their Remotion sources. README gains a pictures section and direct links to the five sources the design combines.
- First red team de-personalized: section headings name bodies of work, not people, and the method note says plainly that the objections are simulated.
- Thread audit against spec v0.2: the timing figure now shows a lane merge (no aggregator at v0), a hash check before attesting, and the payload depending only on the outbox of earlier lanes.
- Prior art noted: the single-writer notes model is an instance of the "new forms of state" direction (ethresear.ch 24052, 2026-02), which Native UTXOs (25368) already builds on.

## 2026-09-18
- Thesis rewritten from the owner's own narrative: builders keep the contentious lane (propAMM prioritization, JIT routing), MCP and encrypted mempools are a net negative over contended state, MCP is free in the uncontended lane, and state decoupling with a transfer path between the two is the design requirement that decides everything. ADR-0000 gains a "Positions this design takes" list; OQ-17 opened on builder economics of an end-of-block lane.
- Explainer film (Remotion + three.js) built for the thread: v1 build/gossip/commit/reveal/execute; v2 one-block cue and orderly-execution counters; v3 (27.7 s) single glass hull with internal partition, proposer + 512-attester field with quorum counter, PTC vote, six-row swimlane timeline, AgX color pipeline, HDRI-style lighting, DOF/bloom/grain, easing pass, end card. 4K ProRes master rendered. v4 seal-caption sequencing fix; v5 committee re-staged as list-keepers (per-node list stacks, list replication instead of tx bouncing, sealed-slab tags, combined lane list at t=8) after the owner read the ring as a mixer.
- Launch-video quality research: 23 reference films measured, craft/pipeline gap analysis, public-company compliance checklist. Synthesis in docs/launch-video-quality.md.

## 2026-09-17
- ADR-0000 (partition by contention) written as the founding decision; README thesis rewritten around it.
- Red team (docs/redteam-2026-09-17.md). Fixes: v0 nullifier state is a set, not a bitfield; conflicting lanes are invalid rather than repaired; tips paid as transparent UTXOs; v0 lane is the union of committee lists with no aggregator; OQ-15 (attester verification budget) and OQ-16 (lane-specific IL) opened; ADR-0005 v2 wording corrected.
- ADR-0008: nullifier reveals only in the lane; parallel-build timing argument written down; OQ-7 answered. Spec crossings table updated.
- Dossier created from two research passes.
- Pass 1: Tachyon, Native UTXOs (Nero), FOCIL, EIP-8182, PQ private ETH surveyed; composition verdict written.
- Pass 2: Ethereum privacy and block-pipeline roadmap surveyed; MCP literature reviewed and rejected as the model for the side block; two-lane block and transparent-UTXO unshield path drafted.
- ADR-0001 through ADR-0007 recorded. OQ-1 through OQ-14 opened.
