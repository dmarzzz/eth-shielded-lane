import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { DmarzMark } from "./DmarzMark";
import { Field, Bloom, Overlay, glass, Title, useBloomPass } from "./Juice";
import { MONO } from "./Fonts";

/**
 * Shielded lane post — the design space figure.
 *
 * One job: place the proposal between the two things a reader already knows. Three options, left
 * to right, ordered by how much of the block is private: privacy as apps (today), the shielded
 * lane (this proposal), a fully private chain.
 *
 * Each option is the same block, drawn the way the hero draws it (ShieldedLaneHero3D.tsx): a glass
 * box holding a crowd of many-coloured transactions is public blockspace, smoked indigo glass is
 * private blockspace. Here it is a flat oblique projection in SVG instead of the three.js scene, so
 * three of them fit on one plate and stay legible small. The colours are the hero's.
 *
 * Frame, type and accent follow the sibling SL-* figures: purple marks the new part.
 *
 * Render: npx remotion still src/index.tsx SL-DesignSpace out/SL-DesignSpace.png --frame=60 --gl=angle
 */

const BG = "#070a0e";
const FG = "#e8eaed";
const SANS = "Inter, system-ui, -apple-system, sans-serif";
const BL = "#7aa2f7"; // public lane / payload
const SL = "#c792ea"; // shielded lane: the new part
const SOFT = "#c9d2e6"; // secondary text
const INK = "#0a0e18";

// the block's own palette, from ShieldedLaneHero3D.tsx
const SPECTRUM = ["#ff6a5c", "#ff8f4a", "#ffb43d", "#f5d43a", "#b8f04a", "#55f0b5", "#4ddcff", "#4e8cff", "#8b6bff", "#c86bff", "#ff5bd8", "#ff6f9c"];
const OUTLINE = "#d6e4ff";
const GLASS_EDGE = "#bcd6ff";
const SMOKE_RIM = "#8fa6ff";
const SMOKE_SLAB = "#4576e8";

const mix = (hex: string, toward: number, t: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (toward - c) * t));
  return `rgb(${ch.join(",")})`;
};

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- page geometry ---- */
const LEFT = 100;
const RIGHT = 1820;
const GAP = 36;
const CARD_W = (RIGHT - LEFT - 2 * GAP) / 3;
const CARD_TOP = 268;
const CARD_H = 556;
const AXIS_Y = CARD_TOP + CARD_H + 46;
const cardCx = (i: number) => LEFT + CARD_W / 2 + i * (CARD_W + GAP);

/* ---- block geometry: one box, oblique projection, depth runs up and to the right ---- */
const DW = 497; // drawing width = card inner width
const DH = 200;
const L = 430; // block length
const H = 128; // block height
const DZ = 222; // block depth, in the same units
const KX = 54 / DZ;
const KY = 40 / DZ;
const OX = (DW - L - DZ * KX) / 2;
const OY = DH - H - 14;
const P = (x: number, y: number, z: number): [number, number] => [OX + x + z * KX, OY + H - y - z * KY];
const poly = (...p: [number, number][]) => p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");

type Box = { x: number; y: number; z: number; w: number; h: number; d: number };
const faces = (b: Box) => {
  const x1 = b.x + b.w, y1 = b.y + b.h, z1 = b.z + b.d;
  return {
    front: poly(P(b.x, b.y, b.z), P(x1, b.y, b.z), P(x1, y1, b.z), P(b.x, y1, b.z)),
    top: poly(P(b.x, y1, b.z), P(x1, y1, b.z), P(x1, y1, z1), P(b.x, y1, z1)),
    side: poly(P(x1, b.y, b.z), P(x1, b.y, z1), P(x1, y1, z1), P(x1, y1, b.z)),
    back: poly(P(b.x, b.y, z1), P(x1, b.y, z1), P(x1, y1, z1), P(b.x, y1, z1)),
    floor: poly(P(b.x, b.y, b.z), P(x1, b.y, b.z), P(x1, b.y, z1), P(b.x, b.y, z1)),
    hull: poly(P(b.x, b.y, b.z), P(x1, b.y, b.z), P(x1, b.y, z1), P(x1, y1, z1), P(b.x, y1, z1), P(b.x, y1, b.z)),
  };
};
const bbox = (b: Box) => {
  const [xa, yb] = P(b.x, b.y, b.z);
  const [xb, ya] = P(b.x + b.w, b.y + b.h, b.z + b.d);
  return { xa, xb, ya, yb };
};

/* ---- the public crowd: cubes, bricks and slabs in every hue, seeded ---- */
type Cube = Box & { c: string };
const CROWD: Cube[] = (() => {
  const rnd = mulberry32(17);
  const out: Cube[] = [];
  const inset = 5;
  for (let i = 0; i < 150; i++) {
    const r = rnd();
    let w: number, h: number, d: number;
    if (r < 0.5) {
      const b = 13 + rnd() * 13;
      [w, h, d] = [b * (0.7 + rnd() * 0.8), b * (0.7 + rnd() * 0.8), b * (0.7 + rnd() * 0.8)];
    } else if (r < 0.9) {
      const b = 26 + rnd() * 20;
      [w, h, d] = [b * (0.6 + rnd() * 0.9), b * (0.6 + rnd() * 0.9), b * (0.6 + rnd() * 0.9)];
    } else {
      const long = 46 + rnd() * 34, thin = 8 + rnd() * 8, mid = 24 + rnd() * 22;
      const axis = rnd();
      if (axis < 0.4) [w, h, d] = [thin, mid, long];
      else if (axis < 0.75) [w, h, d] = [long, mid, thin];
      else [w, h, d] = [mid, long, thin];
    }
    const x = inset + rnd() * (L - 2 * inset - w);
    const y = inset + rnd() * (H - 2 * inset - h);
    const z = inset + rnd() * (DZ - 2 * inset - d);
    out.push({ x, y, z, w, h, d, c: SPECTRUM[Math.floor(rnd() * SPECTRUM.length)] });
  }
  return out;
})();

// privacy as apps: a few pool contracts, the same smoked glass as the lane, among the public txs
const POOLS: Box[] = [
  { x: 54, y: 8, z: 18, w: 52, h: 60, d: 62 },
  { x: 190, y: 48, z: 10, w: 42, h: 46, d: 50 },
  { x: 300, y: 14, z: 22, w: 58, h: 66, d: 66 },
];

type Kind = "apps" | "lane" | "chain";
// where the public compartment ends
const SPLIT: Record<Kind, number> = { apps: L, lane: Math.round(L * 0.78), chain: 0 };

const Smoked: React.FC<{ b: Box; id: string; seed: number }> = ({ b, id, seed }) => {
  const f = faces(b);
  const rnd = mulberry32(seed);
  const nx = Math.max(1, Math.round(b.w / 19));
  const ny = Math.max(1, Math.round(b.h / 42));
  const slabs: React.ReactNode[] = [];
  for (let ix = 0; ix < nx; ix++)
    for (let iy = 0; iy < ny; iy++) {
      const sw = Math.min(9, (b.w / nx) * 0.5);
      const sh = (b.h / ny) * 0.62;
      const cx = b.x + ((ix + 0.5) * b.w) / nx + (rnd() - 0.5) * 5;
      const cy = b.y + ((iy + 0.5) * b.h) / ny + (rnd() - 0.5) * 7;
      const [X, Y] = P(cx - sw / 2, cy + sh / 2, b.z);
      slabs.push(<rect key={`${ix}-${iy}`} x={X} y={Y} width={sw} height={sh} rx={2} fill={SMOKE_SLAB} opacity={0.1 + 0.16 * rnd()} />);
    }
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#161d58" />
          <stop offset="0.5" stopColor="#1d2874" />
          <stop offset="1" stopColor="#10143a" />
        </linearGradient>
      </defs>
      <polygon points={f.top} fill="#2a3690" fillOpacity={0.94} stroke={SMOKE_RIM} strokeOpacity={0.7} strokeWidth={1.2} strokeLinejoin="round" />
      <polygon points={f.side} fill="#0c1030" fillOpacity={0.96} stroke={SMOKE_RIM} strokeOpacity={0.7} strokeWidth={1.2} strokeLinejoin="round" />
      <polygon points={f.front} fill={`url(#${id}-f)`} fillOpacity={0.95} stroke={SMOKE_RIM} strokeOpacity={0.7} strokeWidth={1.2} strokeLinejoin="round" />
      <g style={{ filter: "blur(2.4px)" }}>{slabs}</g>
    </g>
  );
};

const CubeShape: React.FC<{ b: Cube }> = ({ b }) => {
  const f = faces(b);
  const rim = mix(b.c, 255, 0.5);
  return (
    <g>
      <polygon points={f.top} fill={mix(b.c, 255, 0.3)} fillOpacity={0.74} stroke={rim} strokeOpacity={0.75} strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={f.side} fill={mix(b.c, 0, 0.38)} fillOpacity={0.7} stroke={rim} strokeOpacity={0.6} strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={f.front} fill={b.c} fillOpacity={0.62} stroke={rim} strokeOpacity={0.75} strokeWidth={0.8} strokeLinejoin="round" />
    </g>
  );
};

const BlockDrawing: React.FC<{ kind: Kind }> = ({ kind }) => {
  const xs = SPLIT[kind];
  const whole: Box = { x: 0, y: 0, z: 0, w: L, h: H, d: DZ };
  const pub: Box = { x: 0, y: 0, z: 0, w: xs, h: H, d: DZ };
  const priv: Box = { x: xs, y: 0, z: 0, w: L - xs, h: H, d: DZ };
  const items = useMemo(() => {
    const pools = kind === "apps" ? POOLS : [];
    const cubes = CROWD.filter((c) => {
      if (c.x + c.w > xs - 5) return false;
      // nothing sits in front of a pool: a contract has to read as a contract
      return !pools.some((p) => {
        const a = bbox(c), q = bbox(p);
        const overlap = a.xa < q.xb + 2 && a.xb > q.xa - 2 && a.ya < q.yb + 2 && a.yb > q.ya - 2;
        return overlap && c.z < p.z + p.d;
      });
    });
    const all: { b: Box; cube?: Cube; pool?: number }[] = [...cubes.map((c) => ({ b: c, cube: c })), ...pools.map((p, i) => ({ b: p, pool: i }))];
    // painter's order: far to near, low to high, left to right
    return all.sort((p, q) => q.b.z + q.b.d / 2 - (p.b.z + p.b.d / 2) || p.b.y - q.b.y || p.b.x - q.b.x);
  }, [kind, xs]);
  const fw = faces(whole);
  const fp = faces(pub);
  return (
    <svg width={DW} height={DH} viewBox={`0 0 ${DW} ${DH}`} style={{ display: "block" }}>
      {xs > 0 ? (
        <>
          <polygon points={fp.floor} fill="rgba(120,150,255,0.07)" />
          <polygon points={fp.back} fill="rgba(120,150,255,0.035)" stroke={GLASS_EDGE} strokeOpacity={0.26} strokeWidth={1} />
          <line x1={P(0, 0, 0)[0]} y1={P(0, 0, 0)[1]} x2={P(0, 0, DZ)[0]} y2={P(0, 0, DZ)[1]} stroke={GLASS_EDGE} strokeOpacity={0.26} strokeWidth={1} />
          {items.map((it, i) => (it.cube ? <CubeShape key={i} b={it.cube} /> : <Smoked key={i} b={it.b} id={`ds-pool-${it.pool}`} seed={41 + (it.pool ?? 0)} />))}
          <polygon points={fp.front} fill="rgba(150,180,255,0.045)" />
          <polygon points={fp.top} fill="rgba(200,226,255,0.06)" />
        </>
      ) : null}
      {xs < L ? <Smoked b={priv} id={`ds-${kind}`} seed={101} /> : null}
      {/* one continuous outline: the block is one object, whatever is inside it */}
      <g fill="none" stroke={OUTLINE} strokeOpacity={0.85} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
        <polygon points={fw.hull} />
        <polyline points={poly(P(0, H, 0), P(L, H, 0), P(L, 0, 0))} />
        <line x1={P(L, H, 0)[0]} y1={P(L, H, 0)[1]} x2={P(L, H, DZ)[0]} y2={P(L, H, DZ)[1]} />
      </g>
    </svg>
  );
};

/* ---- copy ---- */
type Fact = { k: string; v: string[]; hue?: string };
type Option = { kind: Kind; label: string; tag?: string; proposal?: boolean; facts: Fact[]; examples?: string };
const OPTIONS: Option[] = [
  {
    kind: "apps",
    label: "privacy as apps",
    tag: "today",
    facts: [
      { k: "private:", v: ["transfers inside", "each pool"] },
      { k: "lives in:", v: ["contracts, one", "anonymity set per pool"] },
    ],
    examples: "RAILGUN, Privacy Pools, Tornado Cash",
  },
  {
    kind: "lane",
    label: "shielded lane",
    tag: "this proposal",
    proposal: true,
    facts: [
      { k: "private:", v: ["ETH transfers"] },
      { k: "lives in:", v: ["the protocol,", "one anonymity set"] },
      { k: "public:", v: ["apps and trading,", "as today"], hue: BL },
    ],
  },
  {
    kind: "chain",
    label: "fully private chain",
    facts: [
      { k: "private:", v: ["all state, every app"] },
      { k: "lives in:", v: ["the protocol,", "whole chain"] },
    ],
  },
];

type R = { opacity: number; transform: string };
const riseIn = (frame: number, fps: number, delay: number): R => {
  const sp = spring({ frame: frame - delay, fps, config: { damping: 26, stiffness: 130 } });
  return { opacity: Math.max(0, Math.min(1, sp)), transform: `translateY(${interpolate(sp, [0, 1], [14, 0])}px)` };
};

const ROW_H = 68; // two lines: every fact row is the same height, so rows line up across the three

export const SL_DesignSpace: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: SANS, color: FG }}>
      <Field />
      <Bloom strength={0.6}>
        <Body frame={frame} fps={fps} />
      </Bloom>
      <DmarzMark right={100} bottom={40} scale={0.8} still />
      <Overlay />
    </AbsoluteFill>
  );
};

// Bloom renders its children four times; the pass flag has to be read inside it.
const Body: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const bloomPass = useBloomPass();
  const axis = riseIn(frame, fps, 16);
  return (
    <>
      <div style={{ position: "absolute", top: 84, left: LEFT, right: 100, ...riseIn(frame, fps, 0) }}>
        <Title>{"design space"}</Title>
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 28, lineHeight: "36px", color: FG, whiteSpace: "nowrap" }}>where private transfers live on Ethereum</div>
      </div>

      <div style={{ position: "absolute", top: CARD_TOP, left: LEFT, width: RIGHT - LEFT, height: CARD_H, display: "flex", gap: GAP, ...riseIn(frame, fps, 8) }}>
        {OPTIONS.map((o) => {
          const hue = o.proposal ? SL : SOFT;
          return (
            <div
              key={o.kind}
              style={{
                position: "relative",
                boxSizing: "border-box",
                flex: "1 1 0",
                minWidth: 0,
                borderRadius: 18,
                padding: o.proposal ? "20px 26px 0" : "23px 26px 0",
                ...glass(o.proposal ? SL : BL, bloomPass),
                ...(o.proposal ? { borderTop: `4px solid ${SL}` } : {}),
              }}
            >
              <BlockDrawing kind={o.kind} />
              <div style={{ display: "flex", alignItems: "center", gap: 16, height: 44, marginTop: 14 }}>
                <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 34, color: "#ffffff", whiteSpace: "nowrap" }}>{o.label}</span>
                {o.tag ? (
                  <span
                    style={{
                      fontFamily: MONO,
                      fontWeight: 700,
                      fontSize: 20,
                      lineHeight: "30px",
                      padding: "0 12px",
                      borderRadius: 8,
                      whiteSpace: "nowrap",
                      ...(o.proposal ? { background: SL, color: INK, border: `1.5px solid ${SL}` } : { color: SOFT, border: `1.5px solid ${SOFT}` }),
                    }}
                  >
                    {o.tag}
                  </span>
                ) : null}
              </div>
              <div style={{ marginTop: 16, fontFamily: MONO, fontSize: 25, lineHeight: "34px" }}>
                {o.facts.map((f, i) => (
                  <div key={f.k} style={{ display: "grid", gridTemplateColumns: "152px 1fr", minHeight: ROW_H, marginTop: i ? 12 : 0 }}>
                    <span style={{ fontWeight: 700, color: f.hue ?? hue, whiteSpace: "nowrap" }}>{f.k}</span>
                    <div style={{ color: FG }}>
                      {f.v.map((l) => (
                        <div key={l} style={{ whiteSpace: "nowrap" }}>{l}</div>
                      ))}
                    </div>
                  </div>
                ))}
                {o.examples ? <div style={{ marginTop: 12, fontSize: 21, color: SOFT, whiteSpace: "nowrap" }}>{o.examples}</div> : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* the axis: how much of the block is private */}
      <div style={{ position: "absolute", inset: 0, ...axis }}>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={LEFT} y1={AXIS_Y} x2={RIGHT - 20} y2={AXIS_Y} stroke={FG} strokeWidth={2} />
          <polygon points={`${RIGHT},${AXIS_Y} ${RIGHT - 24},${AXIS_Y - 9} ${RIGHT - 24},${AXIS_Y + 9}`} fill={FG} />
          <line x1={LEFT + 1} y1={AXIS_Y - 10} x2={LEFT + 1} y2={AXIS_Y + 10} stroke={FG} strokeWidth={2} />
          {OPTIONS.map((o, i) => (
            <line key={o.kind} x1={cardCx(i)} y1={AXIS_Y - 14} x2={cardCx(i)} y2={AXIS_Y + (o.proposal ? 14 : 0)} stroke={o.proposal ? SL : FG} strokeWidth={o.proposal ? 4 : 2} />
          ))}
        </svg>
        <div style={{ position: "absolute", left: LEFT, top: AXIS_Y + 18, fontFamily: MONO, fontSize: 24, lineHeight: "30px", color: FG, whiteSpace: "nowrap" }}>nothing private in the protocol</div>
        <div style={{ position: "absolute", right: 1920 - RIGHT, top: AXIS_Y + 18, fontFamily: MONO, fontSize: 24, lineHeight: "30px", color: FG, whiteSpace: "nowrap" }}>everything private</div>
      </div>
    </>
  );
};
