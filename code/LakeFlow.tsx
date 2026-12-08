import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Sound, Captions, EndCard, ImpactFX } from "./Overlay";
import { CUTS, IMPACTS, CTA_AT } from "./story";
import { PIECES, PLATE } from "./flowEdit";

const FPS = 30;
/** cut points of this edit: the plate's cuts outside the Flow pieces, plus each piece's start and its own punches */
const flowCuts = (): number[] => {
  const inPiece = (f: number) => PIECES.some((p) => f > Math.round(p.at * FPS) && f < Math.round((p.at + p.dur) * FPS));
  const c = new Set<number>(CUTS.filter((f) => !inPiece(f)));
  for (const p of PIECES) { c.add(Math.round(p.at * FPS)); c.add(Math.round((p.at + p.dur) * FPS)); for (const t of p.punch ?? []) c.add(Math.round(t * FPS)); }
  return [...c].sort((a, b) => a - b);
};
const FCUTS = flowCuts();
const editMove = (f: number) => {
  let z = 1;
  const c = FCUTS.filter((x) => x <= f).pop();
  if (c !== undefined && f - c < 8 && f < CTA_AT * FPS) { const u = 1 - (f - c) / 8; z += 0.085 * u * u; }
  let dx = 0, dy = 0;
  for (const [t, g] of IMPACTS) {
    const n = f - Math.round(t * FPS);
    if (n >= 0 && n < 10) { const a = 34 * g * (1 - n / 10) ** 1.5; dx += a * Math.sin(n * 2.9 + t); dy += a * Math.cos(n * 3.7 + t * 2); z += 0.05 * g * (1 - n / 10); }
  }
  return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${z.toFixed(4)})`;
};

export const LakeFlow: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: editMove(f) }}>
        <OffthreadVideo src={staticFile(PLATE)} muted />
        {PIECES.map((p, i) => (
          <Sequence key={i} from={Math.round(p.at * FPS)} durationInFrames={Math.round(p.dur * FPS)}>
            <AbsoluteFill style={{ transform: `scale(${((p.zoom ?? 1) * (1 + 0.06 * Math.min(1, Math.max(0, (f - Math.round(p.at * FPS)) / Math.max(1, Math.round(p.dur * FPS)))))).toFixed(4)})` }}>
              <OffthreadVideo src={staticFile("lake/flow/" + p.file)} startFrom={Math.round(p.from * FPS)} muted
                style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </AbsoluteFill>
          </Sequence>
        ))}
      </AbsoluteFill>
      {React.createElement(ImpactFX)}
      {React.createElement(EndCard)}
      {React.createElement(Captions)}
      {React.createElement(Sound)}
    </AbsoluteFill>
  );
};
