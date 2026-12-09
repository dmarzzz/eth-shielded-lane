import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from "remotion";
import { DmarzMark } from "./DmarzMark";
import { Field, Swarm, Bloom, Overlay, glass, IrisEdge, Brackets, emit, Title, HudChrome, SpecTag, useBloomPass } from "./Juice";
import { MONO, DISPLAY } from "./Fonts";

/**
 * Shielded lane thread — spec / state-transition figures.
 *
 * Same language as the anon-credentials thread: real structs, real
 * validity checks, annotated like a spec, "← note" callouts. Legible
 * first. payload/builder = blue, shielded lane = purple,
 * transparent UTXO / vault = amber.
 */

const BG = "#070a0e";
const FG = "#e8eaed";
const DIM = "rgba(232,234,237,0.5)";
const SANS = "Inter, system-ui, -apple-system, sans-serif";

const BL = "#7aa2f7"; // payload / builder (blue)
const SL = "#c792ea"; // shielded lane (purple)
const VA = "#e0af68"; // transparent UTXO / vault (amber)
const AMBER_R = "#f2b661";
const wA = (a: number) => `rgba(255,255,255,${a})`;

const VERB = "#c792ea";
const STR = "#a3be8c";
const PUNC = "rgba(232,234,237,0.42)";
const NOTE = "#7f8896";
const OK = "#9ece6a";
const NO = "#f7768e";

type Seg = { t: string; c?: string; b?: boolean };
// `box`: path of enclosing boxes, outermost first. Consecutive lines that share a prefix are drawn
// inside the same bordered box, so nesting in the data structure is nesting on the page.
type Line = { segs: Seg[]; note?: string; nc?: string; mt?: number; box?: string[] };
const BOX_HUE: Record<string, string> = { block: "#9fb4e6", payload: BL, lane: SL, struct: SL, apply: SL, pay: BL, pub: VA, beacon: "#9fb4e6" };

const s = (t: string, c?: string, b?: boolean): Seg => ({ t, c, b });

type R = { opacity: number; transform: string };
const riseIn = (frame: number, fps: number, delay: number): R => {
  const sp = spring({ frame: frame - delay, fps, config: { damping: 26, stiffness: 130 } });
  return { opacity: Math.max(0, Math.min(1, sp)), transform: `translateY(${interpolate(sp, [0, 1], [14, 0])}px)` };
};

const Shell: React.FC<{
  accent: string;
  title: string;
  footer: string;
  fig: string;
  children: React.ReactNode;
}> = ({ title, footer, fig, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const foot = riseIn(frame, fps, 16);
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: SANS, color: FG }}>
      <Field />
      <Bloom strength={0.6}>
        <div style={{ position: "absolute", top: 84, left: 100, right: 100, ...riseIn(frame, fps, 0) }}>
          <Title>{title}</Title>
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "200px 100px 150px" }}>{children}</AbsoluteFill>
        <div style={{ position: "absolute", bottom: 70, left: 100, right: 480, transform: foot.transform, opacity: foot.opacity * 0.92, fontFamily: MONO, fontSize: 26, color: FG }}>{footer}</div>
      </Bloom>
      <DmarzMark right={100} bottom={40} scale={0.8} still />
      <Overlay />
    </AbsoluteFill>
  );
};

const CodeLine: React.FC<{ line: Line }> = ({ line }) => (
  <div style={{ display: "flex", alignItems: "baseline", marginTop: line.mt ?? 0 }}>
    <span style={{ whiteSpace: "pre" }}>
      {line.segs.map((seg, i) => (
        <span key={i} style={{ color: seg.c ?? FG, fontWeight: seg.b ? 700 : 400, textShadow: emit(seg.c, 0.8) }}>{seg.t}</span>
      ))}
    </span>
    {line.note ? (
      <span style={{ marginLeft: "auto", paddingLeft: 48, color: line.nc ?? NOTE, fontStyle: "italic", whiteSpace: "pre", textShadow: emit(line.nc, 0.8) }}>{"← " + line.note}</span>
    ) : null}
  </div>
);

const hexA2 = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const renderLines = (items: { line: Line; i: number }[], depth: number, rule?: number): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  let k = 0;
  while (k < items.length) {
    const key = items[k].line.box?.[depth];
    if (key === undefined) {
      const { line, i } = items[k];
      out.push(
        <div key={`l${i}`}>
          {rule === i ? <div style={{ height: 1, background: wA(0.1), margin: "14px 0" }} /> : null}
          <CodeLine line={line} />
        </div>
      );
      k++;
      continue;
    }
    let e = k;
    while (e < items.length && items[e].line.box?.[depth] === key) e++;
    const hue = BOX_HUE[key] ?? "#9fb4e6";
    out.push(
      <div
        key={`b${depth}-${items[k].i}`}
        style={{
          border: `1px solid ${hexA2(hue, depth === 0 ? 0.42 : 0.6)}`,
          borderLeft: `3px solid ${hexA2(hue, 0.9)}`,
          borderRadius: 10,
          background: hexA2(hue, depth === 0 ? 0.035 : 0.07),
          boxShadow: `inset 0 0 24px ${hexA2(hue, 0.06)}`,
          padding: "5px 14px 7px",
          margin: "7px 0",
        }}
      >
        {renderLines(items.slice(k, e), depth + 1, rule)}
      </div>
    );
    k = e;
  }
  return out;
};

const Card: React.FC<{ accent: string; lines: Line[]; rule?: number; fontSize?: number; width?: number; lh?: number; pad?: number; tag?: string }> = ({ accent, lines, rule, fontSize, width, lh, pad, tag }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bloomPass = useBloomPass();
  return (
    <div
      style={{
        ...riseIn(frame, fps, 8),
        position: "relative",
        width: width ?? 1540,
        borderRadius: 18,
        ...glass(accent, bloomPass),
      }}
    >
      <IrisEdge />
      <Brackets color={accent} />
      <div style={{ padding: `${pad ?? 40}px 52px`, fontFamily: MONO, fontSize: fontSize ?? 32, lineHeight: lh ?? 1.62 }}>
        {renderLines(lines.map((line, i) => ({ line, i })), 0, rule)}
      </div>
    </div>
  );
};

/* ===== FRAME 1 — the block: two lanes ===== */
export const SL_Block: React.FC = () => (
  <Shell
    accent={SL}
    title="block structure"
    fig="fig 02/07"
    footer="the shielded lane is part of the block, not part of the payload"
  >
    <Card
      accent={SL}
      tag="spec v0.2 · sec 1, 3, 6"
      width={1700}
      lines={[
        { box: ["block"], segs: [s("block ", VERB), s("N", FG, true)], note: "payload + shielded lane", nc: "#9fb4e6" },
        { box: ["block", "payload"], segs: [s("payload         ", BL, true), s(": ", PUNC), s("ExecutionPayload", STR)], note: "the builder's block", nc: BL },
        { box: ["block", "payload"], segs: [s("  pay_outbox()  ", FG), s(": ", PUNC), s("credits from earlier lanes, paid first", STR)], note: "like withdrawals, EIP-4895" },
        { box: ["block", "payload"], segs: [s("  txs[]         ", FG), s(": ", PUNC), s("Deposit", VA), s(" { vault, commitment, value }", FG)], note: "appends to the deposit tree" },
        { box: ["block", "payload"], segs: [s("                  … every other tx, as today", PUNC)] },
        { box: ["block", "lane"], segs: [s("shielded_lane   ", SL, true), s(": ", PUNC), s("ShieldedLane", STR)], note: "built by the FOCIL committee (16)", nc: SL },
        { box: ["block", "lane"], segs: [s("  ops           ", FG), s(": ", PUNC), s("LaneOp[]", STR), s("  = Transfer | Unshield", PUNC)], note: "nullifiers revealed only here" },
        { box: ["block", "lane"], segs: [s("  anchors       ", FG), s(": ", PUNC), s("notes ≤ ", STR), s("N-1", SL, true), s(", deposits ≤ ", STR), s("N-2", VA, true)], note: "known before the payload exists" },
        { box: ["block", "lane"], segs: [s("  validity      ", FG), s(": ", PUNC), s("per op. a bad or conflicting op is a no-op", STR)], note: "a lane can't be invalid", nc: OK },
        { box: ["block", "lane"], segs: [s("  gas           ", FG), s(": ", PUNC), s("gas(lane) ≤ LANE_GAS_LIMIT", STR)], note: "own budget, own base fee" },
        { box: ["block", "lane"], segs: [s("  fees, tips    ", FG), s(": ", PUNC), s("paid from consumed value", STR)], note: "never reads an account", nc: OK },
        { box: ["beacon"], segs: [s("beacon block ", VERB), s("N", FG, true), s(" : shielded_lane_root, shielded_state_root", FG), s("[N-1]", SL, true)], note: "root checked one slot late" },
      ]}
      fontSize={24}
      lh={1.46}
      pad={20}
    />
  </Shell>
);

/* ===== FRAME 2 — what a node keeps ===== */
export const SL_State: React.FC = () => (
  <Shell
    accent={SL}
    fig="fig 04/07"
    title="shielded state"
    footer="note set and nullifier history live in history and are proven on demand"
  >
    <Card
      accent={SL}
      tag="spec v0.2 · sec 2"
      rule={6}
      lines={[
        { box: ["struct"], segs: [s("ShieldedState", SL, true), s(" {", PUNC)] },
        { box: ["struct"], segs: [s("  notes_root_ring      ", FG), s(": ", PUNC), s("bytes32[8192]", STR)], note: "~256 KB, written by the lane only" },
        { box: ["struct"], segs: [s("  nullifier_window     ", FG), s(": ", PUNC), s("last W blocks", STR)], note: "the leading edge only" },
        { box: ["struct"], segs: [s("  credit_outbox        ", FG), s(": ", PUNC), s("Credit[]", STR)], note: "paid by the next full payload" },
        { box: ["struct"], segs: [s("  pending_burn         ", FG), s(": ", PUNC), s("uint256", STR)], note: "lane base fees, debited from the vault" },
        { box: ["struct"], segs: [s("}", PUNC)] },
        { segs: [s("EIP-8182 today", NO, true), s(": mapping(uint256 => bool) nullifiers", FG)], note: "forever", nc: NO },
        { segs: [s("                ~192 B of new state per transfer", NO)] },
        { segs: [s("v2", OK, true), s(": older nullifiers proven absent by the user (PCD), tachyon-style", FG)], mt: 14 },
      ]}
      fontSize={30}
    />
  </Shell>
);

/* ===== FRAME 3 — unshield: back to public money ===== */
export const SL_Unshield: React.FC = () => (
  <Shell
    accent={VA}
    title="unshield"
    fig="fig 07/07"
    footer="the lane writes the outbox. the next payload pays it"
  >
    <Card
      accent={VA}
      tag="ADR-0009 · sec 3, 5"
      width={1700}
      lines={[
        { box: ["struct"], segs: [s("LaneOp::Unshield", SL, true)], note: "one op, lives in the shielded lane", nc: SL },
        { box: ["struct"], segs: [s("  proof           ", FG), s(": ", PUNC), s("Groth16 ", STR), s("(v0)", PUNC)], note: "checked after attesting, before N+1" },
        { box: ["struct"], segs: [s("  notes_anchor    ", FG), s(": ", PUNC), s("bytes32", STR)], note: "∈ notes_root_ring, ≤ N-1" },
        { box: ["struct"], segs: [s("  deposit_anchor  ", FG), s(": ", PUNC), s("bytes32", STR)], note: "∈ deposit_root_ring, ≤ N-2" },
        { box: ["struct"], segs: [s("  nullifiers      ", FG), s(": ", PUNC), s("bytes32[2]", STR)], note: "∉ nullifier_state (v0 set, v2 window)" },
        { box: ["struct"], segs: [s("  out_commitments ", FG), s(": ", PUNC), s("bytes32[2]", STR)], note: "the change notes, still shielded" },
        { box: ["struct"], segs: [s("  fee             ", FG), s(": ", PUNC), s("uint256", STR)] },
        { box: ["struct", "pub"], segs: [s("credit_out      ", VA, true), s(": { recipient: ", PUNC), s("address", VA), s(", value: ", PUNC), s("uint256", VA), s(" }", PUNC)], note: "the only public part", nc: VA },
        { box: ["struct"], segs: [s("  proof asserts   ", PUNC), s("sum(in) == sum(out) + credit_out.value + fee", STR)] },
        { box: ["apply"], segs: [s("block ", VERB), s("N", FG, true), s(" · shielded lane · ", SL), s("apply_lane", FG, true)], note: "reads no account, runs even if the payload is withheld", nc: SL },
        { box: ["apply"], segs: [s("  nullifier_state.add", VERB), s("(op.nullifiers);  ", FG), s("insert", VERB), s("(notes, change);  ", FG), s("credit_outbox.push", VERB), s("(op.credit_out)", FG)] },
        { box: ["pay"], segs: [s("block ", VERB), s("N+1", FG, true), s(" · payload · ", BL), s("pay_outbox()", BL, true)], note: "first thing in the payload", nc: BL },
        { box: ["pay"], segs: [s("  vault −= value;  balance[recipient] += value", FG)], note: "no gas, no code, no user tx", nc: OK },
      ]}
      fontSize={24}
      lh={1.46}
      pad={20}
    />
  </Shell>
);

/* ===== FRAME 4 — inclusion: focil already enforces it ===== */
export const SL_Focil: React.FC = () => (
  <Shell
    accent={SL}
    fig="fig 05/07"
    title="lane inclusion"
    footer="EIP-7805 FOCIL · 16-member committee · 8 KiB per inclusion list"
  >
    <Card
      accent={SL}
      tag="ADR-0010 · sec 7"
      rule={6}
      lines={[
        { segs: [s("committee member ", FG), s("i", SL, true), s(" lists lane op ", FG), s("T", SL, true)], note: "each op is listable by r of 16" },
        { segs: [s("proposer's lane omits ", FG), s("hash(T)", SL, true)] },
        { segs: [s("attesters check, by t=3:", FG)], mt: 14 },
        { segs: [s("    every listed op hash ", FG), s("∈", SL, true), s(" lane", FG)], note: "no proof verified, no state read", nc: OK },
        { segs: [s("    every op body in the lane is available", FG)] },
        { segs: [s("  → block rejected", NO, true)], mt: 6 },
        { segs: [s("and if ", FG), s("T", SL, true), s(" is bad, or conflicts with another op?", FG)] },
        { segs: [s("    it is included anyway and applies as a ", FG), s("no-op", STR)], note: "first in canonical order wins" },
        { segs: [s("  → nobody can make a block invalid through the lane", OK, true)], mt: 6 },
        { segs: [s("own gas budget → ", FG), s("\"block full\"", STR), s(" is per lane", FG)], note: "closes the FOCIL escape hatch", mt: 10 },
      ]}
      fontSize={29}
    />
  </Shell>
);

/* ===== FRAME 5 — the separation property ===== */
export const SL_Writers: React.FC = () => (
  <Shell
    accent={OK}
    fig="fig 03/07"
    title="state writers"
    footer="neither side reads what the other wrote in the same block"
  >
    <Card
      accent={OK}
      tag="ADR-0009"
      rule={6}
      width={1700}
      lines={[
        { segs: [s("structure              writer     the other side reads it", NOTE)] },
        { segs: [s("notes tree + roots     ", FG), s("lane       ", SL, true), s("never", PUNC)], mt: 6 },
        { segs: [s("nullifier set          ", FG), s("lane       ", SL, true), s("never", PUNC)] },
        { segs: [s("credit outbox          ", FG), s("lane       ", SL, true), s("payload, at the start of the next full payload", VA)] },
        { segs: [s("deposit tree + roots   ", FG), s("payload    ", BL, true), s("lane, two blocks late, full payloads only", VA)] },
        { segs: [s("accounts, vault ETH    ", FG), s("payload    ", BL, true), s("never", PUNC)] },
        { segs: [s("shielded_state", SL, true), s("[N] = f( shielded_state[N-1], lane[N], deposit roots ≤ N-2 )", FG)] },
        { segs: [s("    no payload, full, empty or withheld, can change it", OK)], mt: 2 },
        { segs: [s("same shape as the beacon chain and the EVM today:", FG)], mt: 16 },
        { segs: [s("    requests in ", FG), s("(EIP-6110, EIP-7685)", STR), s(", system credits out ", FG), s("(EIP-4895)", STR)] },
      ]}
      fontSize={29}
    />
  </Shell>
);

/* ===== FRAME 6 — how it works, in three steps ===== */
const STEPS: { n: string; hue: string; name: string; lines: string[]; where: string }[] = [
  { n: "1", hue: BL, name: "deposit", lines: ["send ETH with a normal", "transaction. you get", "a private note."], where: "public lane · included by builders" },
  { n: "2", hue: SL, name: "pay privately", lines: ["send shielded transfers.", "nobody can read the sender,", "the receiver or the amount."], where: "shielded lane · listed by the lane committee" },
  { n: "3", hue: VA, name: "withdraw", lines: ["unshield to any address.", "the next block pays it out,", "no second transaction."], where: "shielded lane → paid out in public lane" },
];
export const SL_HowItWorks: React.FC = () => {
  const bloomPass = useBloomPass();
  return (
    <Shell accent={SL} title="how it works" fig="" footer="deposits and withdrawals are public. everything in between is private.">
      <div style={{ display: "flex", alignItems: "stretch", gap: 0, width: 1720 }}>
        {STEPS.map((st, i) => (
          <React.Fragment key={st.n}>
            <div style={{ position: "relative", flex: "1 1 0", minWidth: 0, borderRadius: 18, padding: "30px 32px 28px", ...glass(st.hue, bloomPass), borderTop: `4px solid ${st.hue}`, display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 92, lineHeight: 1, color: st.hue }}>{st.n}</span>
                <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 40, color: "#ffffff" }}>{st.name}</span>
              </div>
              <div style={{ marginTop: 22, fontFamily: MONO, fontSize: 29, lineHeight: "42px", color: FG }}>
                {st.lines.map((l) => (
                  <div key={l} style={{ whiteSpace: "nowrap" }}>{l}</div>
                ))}
              </div>
              <div style={{ marginTop: "auto", paddingTop: 26, fontFamily: MONO, fontSize: 23, lineHeight: "32px", color: st.hue }}>{st.where}</div>
            </div>
            {i < STEPS.length - 1 ? (
              <div style={{ width: 62, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 44, color: "#c9d2e6" }}>→</div>
            ) : null}
          </React.Fragment>
        ))}
      </div>
    </Shell>
  );
};

/* ===== FRAME 7 — roadmap, laid out like the L1 strawmap: forks left to right, layers top to bottom ===== */
const FORKS: { name: string; when: string }[] = [
  { name: "Glamsterdam", when: "Dec 2026 target" },
  { name: "Hegotá", when: "~mid 2027" },
  { name: "I*", when: "~early 2028" },
  { name: "J*", when: "~late 2028" },
  { name: "K*", when: "~mid 2029" },
  { name: "L*", when: "Dec 2029 target" },
];
type Kind = "headliner" | "scheduled" | "proposed" | "stage" | "later" | "declined";
type RBox = { id: string; col: number; row: number; slot?: number; kind: Kind; name: string; sub: string };
const RBOXES: RBox[] = [
  { id: "epbs", col: 0, row: 0, kind: "headliner", name: "ePBS", sub: "EIP-7732" },
  { id: "focil", col: 1, row: 0, kind: "headliner", name: "FOCIL", sub: "EIP-7805" },
  { id: "bals", col: 0, row: 1, kind: "headliner", name: "BALs", sub: "EIP-7928" },
  { id: "frames", col: 1, row: 1, kind: "headliner", name: "frame txs", sub: "EIP-8141" },
  { id: "s0", col: 0, row: 2, kind: "stage", name: "stage 0", sub: "pool contract, no fork needed" },
  { id: "s1", col: 1, row: 2, kind: "stage", name: "stage 1", sub: "forced inclusion, no relayers" },
  { id: "s2", col: 2, row: 2, kind: "stage", name: "stage 2", sub: "mailboxes + gas for listed txs" },
  { id: "s3", col: 3, row: 2, kind: "stage", name: "stage 3", sub: "the shielded lane, live by end of 2028" },
  { id: "s4", col: 4, row: 2, kind: "later", name: "stage 4", sub: "proof upgrade, prunable state" },
];
const RLINKS: [string, string][] = [["focil", "s1"], ["frames", "s1"], ["s0", "s1"], ["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["epbs", "focil"]];
const RROWS = ["consensus", "execution", "this proposal"];
export const SL_Roadmap: React.FC = () => {
  const LBL = 190, COLW = 240, GAPX = 14, ROWH = 156, HEAD = 92, W = LBL + FORKS.length * COLW + 170;
  const colX = (c: number) => LBL + c * COLW;
  const rowY = (r: number) => HEAD + r * ROWH;
  const rect = (b: RBox) => {
    const half = b.slot !== undefined;
    const h = half ? 54 : 104;
    return { x: colX(b.col) + GAPX / 2, y: rowY(b.row) + (half ? 12 + b.slot! * 62 : (ROWH - h) / 2), w: COLW - GAPX, h };
  };
  const style = (k: Kind): React.CSSProperties =>
    k === "headliner" ? { background: "#e8eaed", color: "#0a0e18", border: "1px solid #e8eaed" }
    : k === "stage" ? { background: "rgba(199,146,234,0.16)", color: "#f3e8ff", border: `2px solid ${SL}` }
    : k === "later" ? { background: "transparent", color: "#d9c8ee", border: `2px dashed ${SL}` }
    : k === "declined" ? { background: "rgba(8,10,20,0.92)", color: "#9aa3b5", border: `1px dashed ${NO}` }
    : { background: "rgba(255,255,255,0.06)", color: FG, border: `1px solid ${wA(0.3)}` };
  const byId = Object.fromEntries(RBOXES.map((b) => [b.id, rect(b)]));
  const NSX = colX(FORKS.length) + 6;
  return (
    <Shell accent={SL} title="Ethereum Shielded Lane Roadmap" fig="" footer="">
      <div style={{ position: "relative", width: W, height: HEAD + 3 * ROWH + 6, fontFamily: MONO }}>
        {/* fork columns */}
        {FORKS.map((f, c) => (
          <div key={f.name} style={{ position: "absolute", left: colX(c), top: 0, width: COLW, height: HEAD + 3 * ROWH, borderLeft: `1px solid ${wA(0.14)}`, background: c % 2 ? "transparent" : "rgba(255,255,255,0.02)" }}>
            <div style={{ padding: "6px 0 0 14px", fontSize: 30, fontWeight: 700, color: "#ffffff" }}>{f.name}</div>
            <div style={{ padding: "2px 0 0 14px", fontSize: 16, color: AMBER_R, whiteSpace: "nowrap" }}>{f.when}</div>
          </div>
        ))}
        {/* layer rows */}
        {RROWS.map((r, i) => (
          <div key={r} style={{ position: "absolute", left: 0, top: rowY(i), width: colX(FORKS.length), height: ROWH, borderTop: `1px solid ${wA(0.14)}` }}>
            <div style={{ position: "absolute", left: 0, top: ROWH / 2 - 14, fontSize: 21, letterSpacing: "0.08em", textTransform: "uppercase", color: i === 2 ? SL : NOTE, fontWeight: i === 2 ? 700 : 400 }}>{r}</div>
          </div>
        ))}
        {/* dependencies */}
        <svg width={W} height={HEAD + 3 * ROWH + 6} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <marker id="rm-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#c9d2e6" />
            </marker>
          </defs>
          {RLINKS.map(([a, b]) => {
            const A = byId[a], B = byId[b];
            if (a === "focil" && b === "s1") {
              const F = byId.frames;
              return <path key="focil-frames" d={`M ${A.x + A.w / 2} ${A.y + A.h} L ${F.x + F.w / 2} ${F.y}`} fill="none" stroke="#c9d2e6" strokeWidth={2} opacity={0.85} />;
            }
            const same = Math.abs(A.y - B.y) < 40;
            const d = same ? `M ${A.x + A.w} ${A.y + A.h / 2} L ${B.x - 2} ${B.y + B.h / 2}` : `M ${(a === "frames" ? A.x + A.w / 2 : A.x + A.w - 18)} ${A.y + A.h} L ${(a === "frames" ? A.x + A.w / 2 : A.x + A.w - 18)} ${B.y - 3}`;
            return <path key={a + b} d={d} fill="none" stroke="#c9d2e6" strokeWidth={2} markerEnd="url(#rm-arr)" opacity={0.85} />;
          })}
          <path d={`M ${byId.s4.x + byId.s4.w} ${byId.s4.y + byId.s4.h / 2} L ${NSX - 2} ${byId.s4.y + byId.s4.h / 2}`} fill="none" stroke="#c9d2e6" strokeWidth={2} strokeDasharray="6 6" markerEnd="url(#rm-arr)" />
        </svg>
        {RBOXES.map((b) => {
          const r = rect(b);
          return (
            <div key={b.id} style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, boxSizing: "border-box", borderRadius: 10, padding: b.slot !== undefined ? "5px 12px" : "12px 14px", ...style(b.kind) }}>
              <div style={{ fontSize: b.slot !== undefined ? 20 : 25, fontWeight: 700, whiteSpace: "nowrap", textDecoration: b.kind === "declined" ? "line-through" : "none" }}>{b.name}</div>
              <div style={{ fontSize: b.slot !== undefined ? 14 : 16, lineHeight: "21px", opacity: 0.85 }}>{b.sub}</div>
            </div>
          );
        })}
        {/* north star, as on the strawmap */}
        <div style={{ position: "absolute", left: NSX, top: rowY(2) + 10, width: 172, height: ROWH - 20, boxSizing: "border-box", borderRadius: 10, background: "#000", border: "2px solid #ffffff", padding: "12px 12px", color: "#fff" }}>
          <div style={{ fontSize: 14, letterSpacing: "0.12em", color: AMBER_R }}>NORTH STAR</div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4, whiteSpace: "nowrap" }}>private L1</div>
          <div style={{ fontSize: 14, lineHeight: "19px", opacity: 0.85 }}>L1 shielded transfers, from the L1 strawmap</div>
        </div>
        {/* legend */}
        <div style={{ position: "absolute", left: NSX, top: 6, width: 170, fontSize: 15, lineHeight: "26px", color: "#c9d2e6" }}>
          <div><span style={{ display: "inline-block", width: 14, height: 14, background: "#e8eaed", borderRadius: 3, marginRight: 8, verticalAlign: "-2px" }} />fork headliner</div>
          <div><span style={{ display: "inline-block", width: 12, height: 12, border: `2px solid ${SL}`, borderRadius: 3, marginRight: 8, verticalAlign: "-2px" }} />proposed here</div>
          <div><span style={{ display: "inline-block", width: 12, height: 12, border: `2px dashed ${SL}`, borderRadius: 3, marginRight: 8, verticalAlign: "-2px" }} />after the lane</div>
        </div>
      </div>
    </Shell>
  );
};


/* ===== FRAME 8 — censorship budget, one builder vs many includers ===== */
const CNode: React.FC<{ x: number; y: number; hue: string; label: string; r?: number }> = ({ x, y, hue, label, r = 27 }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={hexA2(hue, 0.16)} stroke={hue} strokeWidth={2.5} />
    <text x={x} y={y + 11} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={32} fill={hue}>{label}</text>
  </g>
);
const CENSOR_W = 770;
export const SL_Censor: React.FC = () => {
  const bloomPass = useBloomPass();
  const card = (hue: string): React.CSSProperties => ({ position: "relative", flex: "1 1 0", minWidth: 0, borderRadius: 18, padding: "26px 32px 24px", ...glass(hue, bloomPass), borderTop: `4px solid ${hue}` });
  const kicker = (hue: string): React.CSSProperties => ({ fontFamily: MONO, fontWeight: 700, fontSize: 26, letterSpacing: "0.14em", color: hue });
  const head: React.CSSProperties = { marginTop: 8, fontFamily: MONO, fontWeight: 700, fontSize: 36, color: "#ffffff", whiteSpace: "nowrap" };
  const cap: React.CSSProperties = { fontFamily: MONO, fontSize: 29, color: FG, whiteSpace: "nowrap" };
  const cell = 46;
  const Bar: React.FC<{ n: number; solid: number; hue: string }> = ({ n, solid, hue }) => (
    <div style={{ display: "flex", gap: 8 }}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} style={{ width: cell, height: cell, borderRadius: 6, border: `2px solid ${hue}`, background: i < solid ? hue : hexA2(hue, 0.14), boxShadow: i < solid ? `0 0 18px ${hexA2(hue, 0.5)}` : undefined }} />
      ))}
    </div>
  );
  return (
    <Shell accent={SL} title="censorship budget" fig="" footer="to censor a tx you have to bribe every committee member who could list it.">
      <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 1720 }}>
        <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
          <div style={card(BL)}>
            <div style={kicker(BL)}>TODAY</div>
            <div style={head}>one builder picks what gets in</div>
            <svg width={CENSOR_W} height={170} viewBox={`0 0 ${CENSOR_W} 170`} style={{ display: "block", marginTop: 6 }}>
              <text x={0} y={94} fontFamily={MONO} fontSize={29} fill={FG}>your tx</text>
              <line x1={120} y1={86} x2={300} y2={86} stroke={wA(0.45)} strokeWidth={2} strokeDasharray="6 7" />
              <CNode x={345} y={86} hue={NO} label="$" r={38} />
              <text x={345} y={162} textAnchor="middle" fontFamily={MONO} fontSize={27} fill={NO}>builder, bribed</text>
              <line x1={392} y1={86} x2={560} y2={86} stroke={NO} strokeWidth={2} strokeDasharray="6 7" />
              <text x={476} y={70} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={26} fill={NO}>✕</text>
              <rect x={572} y={50} width={150} height={72} rx={10} fill={hexA2(BL, 0.12)} stroke={BL} strokeWidth={2.5} />
              <text x={647} y={94} textAnchor="middle" fontFamily={MONO} fontSize={29} fill={BL}>block</text>
            </svg>
            <div style={cap}>bribe one party and the tx stays out.</div>
          </div>
          <div style={card(SL)}>
            <div style={kicker(SL)}>SHIELDED LANE</div>
            <div style={head}>3 of the 16 can list your tx</div>
            <svg width={CENSOR_W} height={170} viewBox={`0 0 ${CENSOR_W} 170`} style={{ display: "block", marginTop: 6 }}>
              {Array.from({ length: 16 }).map((_, i) => {
                const inWindow = i >= 9 && i <= 11;
                const honest = i === 11;
                const x = 30 + (i % 8) * 66;
                const y = 44 + Math.floor(i / 8) * 76;
                if (!inWindow) return <circle key={i} cx={x} cy={y} r={24} fill="none" stroke={wA(0.28)} strokeWidth={2} />;
                return <CNode key={i} x={x} y={y} hue={honest ? OK : NO} label={honest ? "✓" : "$"} />;
              })}
              <line x1={258} y1={120} x2={258} y2={152} stroke={OK} strokeWidth={2.5} />
              <line x1={258} y1={152} x2={647} y2={152} stroke={OK} strokeWidth={2.5} />
              <line x1={647} y1={152} x2={647} y2={124} stroke={OK} strokeWidth={2.5} />
              <rect x={572} y={50} width={150} height={72} rx={10} fill={hexA2(SL, 0.12)} stroke={SL} strokeWidth={2.5} />
              <text x={647} y={94} textAnchor="middle" fontFamily={MONO} fontSize={29} fill={SL}>lane</text>
            </svg>
            <div style={cap}>one of the 3 honest and the tx gets in.</div>
          </div>
        </div>
        <div style={{ position: "relative", borderRadius: 18, padding: "24px 32px 22px", ...glass(SL, bloomPass) }}>
          <div style={kicker("#c9d2e6")}>COST TO KEEP ONE TX OUT OF ONE BLOCK</div>
          <div style={{ display: "grid", gridTemplateColumns: "300px 890px 1fr", alignItems: "center", rowGap: 16, marginTop: 18 }}>
            <div style={{ ...cap, color: BL }}>today</div>
            <Bar n={1} solid={1} hue={BL} />
            <div style={{ ...cap, fontWeight: 700, fontSize: 34 }}>1 × bribe</div>
            <div style={{ ...cap, color: SL }}>shielded lane</div>
            <Bar n={16} solid={3} hue={SL} />
            <div style={{ ...cap, fontWeight: 700, fontSize: 34 }}>3 × bribe</div>
          </div>
          <div style={{ marginTop: 16, fontFamily: MONO, fontSize: 25, color: NOTE, whiteSpace: "nowrap" }}>r = 3 in spec v0.2, provisional. a higher r costs throughput (open question 18).</div>
        </div>
      </div>
    </Shell>
  );
};

/* ===== FRAME 9 — survey teaser: the real questions, results still shielded ===== */
const SURVEY_QS: { title: string; opts: string[] }[] = [
  { title: "would you use this?", opts: ["yes, regularly", "for a few things", "only if clearly legal", "i have something else", "no need"] },
  { title: "what would you use it for?", opts: ["funding a fresh wallet", "paying / getting paid", "a private balance", "my own accounts", "my agents' payments"] },
  { title: "ETH only at first. ok?", opts: ["fine", "want stablecoins soon", "dealbreaker"] },
  { title: "only transfers are private. enough?", opts: ["yes, a clean wallet", "want private apps too", "not enough"] },
  { title: "what would you pay per transfer?", opts: ["nothing extra", "up to 10¢", "up to $1", "up to $5", "more than $5"] },
];
export const SL_Survey: React.FC = () => {
  const bloomPass = useBloomPass();
  const panel: React.CSSProperties = { position: "relative", borderRadius: 16, padding: "20px 24px 18px", ...glass(SL, bloomPass) };
  return (
    <Shell accent={SL} title="survey results" fig="" footer="5 questions, about a minute. anonymous results next week.">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22, width: 1720 }}>
        {SURVEY_QS.map((q, qi) => (
          <div key={qi} style={panel}>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 23, color: "#ffffff", whiteSpace: "nowrap", marginBottom: 12 }}>
              <span style={{ color: SL }}>{qi + 1}</span> {q.title}
            </div>
            {q.opts.map((o, oi) => (
              <div key={oi} style={{ display: "grid", gridTemplateColumns: "236px 1fr 52px", alignItems: "center", columnGap: 12, height: 34 }}>
                <div style={{ fontFamily: MONO, fontSize: 17, color: FG, whiteSpace: "nowrap", overflow: "hidden" }}>{o}</div>
                <div style={{ height: 18, borderRadius: 5, border: `1.5px solid ${hexA2(SL, 0.75)}`, background: `repeating-linear-gradient(115deg, ${hexA2(SL, 0.42)} 0 9px, ${hexA2(SL, 0.2)} 9px 18px)` }} />
                <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 17, color: SL, textAlign: "right" }}>??%</div>
              </div>
            ))}
          </div>
        ))}
        <div style={{ ...panel, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 14, borderTop: `4px solid ${SL}` }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 40, color: "#ffffff", textAlign: "center", lineHeight: 1.15 }}>shielded until<br />next week</div>
          <div style={{ fontFamily: MONO, fontSize: 21, color: SL, whiteSpace: "nowrap" }}>shielded-lane-survey.vercel.app</div>
        </div>
      </div>
    </Shell>
  );
};
