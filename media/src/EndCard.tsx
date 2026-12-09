import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DmarzMark } from "./DmarzMark";
import { MONO } from "./Fonts";
import { REPO_QR, REPO_URL } from "./RepoQR";

/**
 * The closing card. The QR code and the repo link are the point, so they are big and centred.
 * "made by" and the dmarz lockup sit bottom middle: the only place the name appears.
 * The QR sits on a light panel with a full quiet zone, dark on light, so any phone camera reads it.
 */
const K = 1.5; // lockup scale
const LOCK_W = 282 * K, LOCK_H = 100 * K;

export const QR: React.FC<{ size: number }> = ({ size }) => {
  const n = REPO_QR.length, quiet = 4;
  const m = size / (n + quiet * 2);
  return (
    <svg width={size} height={size} style={{ borderRadius: 16, display: "block" }}>
      <rect width={size} height={size} fill="#f4f1e8" />
      {REPO_QR.flatMap((row, y) =>
        row.split("").map((c, x) => (c === "1" ? <rect key={`${x}-${y}`} x={(x + quiet) * m} y={(y + quiet) * m} width={m + 0.4} height={m + 0.4} fill="#070a18" /> : null))
      )}
    </svg>
  );
};

export const EndCard: React.FC<{ a?: number; cycleOffset?: number }> = ({ a = 1, cycleOffset = 6.3 }) => (
  <AbsoluteFill style={{ opacity: a, transform: `translateY(${((1 - a) * 10).toFixed(2)}px)`, fontFamily: MONO, color: "#e8eaed" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 84, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontSize: 26, letterSpacing: "0.22em", textTransform: "uppercase", color: "#f2b661", marginBottom: 26 }}>research + spec</div>
      <QR size={560} />
      <div style={{ fontSize: 40, fontWeight: 700, marginTop: 30, color: "#ffffff", whiteSpace: "nowrap" }}>{REPO_URL.replace("https://", "")}</div>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 26 }}>
      <div style={{ fontSize: 24, letterSpacing: "0.34em", textTransform: "uppercase", color: "#9aa3b5" }}>made by</div>
      <div style={{ position: "relative", width: LOCK_W, height: LOCK_H }}>
        <DmarzMark right={0} bottom={0} scale={K} cycleOffset={cycleOffset} wordmark />
      </div>
    </div>
  </AbsoluteFill>
);

// Standalone, to look at it and to tack onto other films.
export const SL_EndCard: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#04060b" }}>
      <EndCard a={Math.min(1, f / 8)} cycleOffset={0} />
    </AbsoluteFill>
  );
};
