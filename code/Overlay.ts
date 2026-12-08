import React from "react";
const h = React.createElement;
import { AbsoluteFill, Audio, Sequence, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { CAPS } from "./caps";
import { CUTS, HARD, IMPACTS as IMP, NAT_TOTAL, SHOTS } from "./story";
import { NEW_CTA_S, CTA_BEATS, EDL } from "./retime";
// v8.2: everything on the new (Justin, trimmed, natural speed) VO timeline
const CTA_AT = NEW_CTA_S, TOTAL = NAT_TOTAL;
const IMPACTS: [number, number][] = IMP;

const U = {
  vo: staticFile("lake/vo_nat.mp3"),
  music: staticFile("lake/music_new.mp3"),
  plunge: staticFile("lake/plunge.mp3"),
  belt: staticFile("lake/belt.mp3"),
  shatter: staticFile("lake/shatter.mp3"),
  whoosh: staticFile("lake/whoosh.mp3"),
  gasp: staticFile("lake/gasp.mp3"),
  pop: staticFile("lake/pop.mp3"),
  dial: staticFile("lake/dial.mp3"),
  tick: staticFile("lake/tick.mp3"),
  door: staticFile("lake/door.mp3"),
  under: staticFile("lake/under.mp3"),
  ele: staticFile("lake/ele.mp3"),
  cta: staticFile("lake/cta.mp3"),
  ding: staticFile("lake/sfx/ding.wav"), scratch: staticFile("lake/sfx/scratch.wav"), heart: staticFile("lake/sfx/heart.wav"),
  trickle: staticFile("lake/sfx/trickle.wav"), boing: staticFile("lake/sfx/boing.wav"), rim: staticFile("lake/sfx/rim.wav"),
  trombone: staticFile("lake/sfx/trombone.wav"), glass: staticFile("lake/sfx/glass.wav"), metal: staticFile("lake/sfx/metal.wav"),
};
// v8.3 SFX pass: natural-speed VO timeline (seconds), one per story beat, every hit on its picture
const SFX_NEW: [keyof typeof U, number, number][] = [
  ["ding", 5.64, .18],       // "perfect afternoon"
  ["metal", 6.62, .35],      // "wrong pedal": the car lurches
  ["plunge", 8.36, .35],     // the splash
  ["trickle", 10.2, .3],     // "For now." water creeping in
  ["heart", 10.86, .28],     // feet / ankles / knees
  ["ding", 19.2, .2],        // "Luckily"
  ["heart", 21.84, .25],     // "Unluckily"
  ["door", 24.7, .3], ["metal", 24.74, .3], ["boing", 24.86, .28], // shoulder into the door, bounces off
  ["rim", 26.06, .25],       // "Nothing."
  ["under", 26.4, .2],       // underwater
  ["ele", 28.4, .25],        // the elephant
  ["trombone", 30.66, .14],  // "not stronger"
  ["ding", 33.14, .2],       // cold-water scientist
  ["pop", 36.83, .2], ["pop", 37.05, .2], ["pop", 37.27, .2], ["pop", 37.49, .2], // four badges
  ["belt", 39.42, .45],      // "Off.": the belt unlatches
  ["whoosh", 43.2, .14],     // "Break it": he grabs the tool
  ["shatter", 44.77, .4], ["glass", 44.77, .4], // the corner hit: the glass bursts
  ["metal", 46.6, .25], ["glass", 46.64, .28], // windshield: hit, spiderweb
  ["rim", 47.82, .26],       // "...but it holds." deadpan
  ["under", 52.7, .2],       // swim up
  ["gasp", 53.85, .28],      // they break the surface
  ["ding", 53.99, .2],       // "Twenty seconds later"
  ["rim", 60.66, .26],       // "still asked which lake"
];
// the 911 ring: a short, quiet ring (the old 6 s ring was far too loud), faded out after one ring
const RING_AT = 15.74;
const ctaSfx = (): [keyof typeof U, number, number][] => {
  const B = { share: 0.0, sent: 1.2, follow: 2.0, followed: 2.9, watch: 3.3, zero: 4.6, ...((CTA_BEATS as Record<string, number> | null) ?? {}) };
  const out: [keyof typeof U, number, number][] = [["pop", CTA_AT + B.share, .3], ["tick", CTA_AT + B.sent, .3], ["pop", CTA_AT + B.follow, .35], ["tick", CTA_AT + B.followed, .35]];
  for (let x = B.watch; x < B.zero - 0.05; x += 0.25) out.push(["tick", CTA_AT + x, .22]);
  out.push(["ding", CTA_AT + B.zero, .3]);
  return out;
};
const SFX: [keyof typeof U, number, number][] = [...ctaSfx(), ...SFX_NEW,
  ...SHOTS.filter((x) => x.dis >= 10).map((x) => ["whoosh", Math.max(0, x.a / 30 - 0.18), .12] as [keyof typeof U, number, number])];

export const Sound: React.FC = () => h(React.Fragment, null,
  h(Audio, { src: U.vo, volume: 1 }),
  h(Audio, { src: U.music, volume: (f: number) => 0.075 * Math.min(1, f / 8) }),
  // the bed comes back under the end card: same track from its main groove, faded in after the first pass resolves
  h(Sequence, { from: Math.round(CTA_AT * 30) - 6, layout: "none" },
    h(Audio, { src: U.music, startFrom: 30 * 30, volume: (f: number) => 0.12 * Math.min(1, f / 12) * Math.min(1, Math.max(0, (TOTAL - Math.round(CTA_AT * 30) + 6 - f) / 24)) })),
  // short CTA: "Send this to someone who drives." + "Like, and subscribe" (the middle and end of cta.mp3 are cut)
  // v8: the old cta.mp3 is in the previous narrator's voice, so it is left out until a Justin CTA line exists
  // a whoosh on every hard cut
  h(Sequence, { from: Math.round(RING_AT * 30), durationInFrames: 42, layout: "none" }, h(Audio, { src: U.dial, volume: (f: number) => 0.06 * Math.min(1, Math.max(0, (42 - f) / 14)) })),
  ...CUTS.filter((c) => c < Math.round(CTA_AT * 30) && HARD.has(c)).map((c, i) => h(Sequence, { key: "w" + i, from: Math.max(0, c - 4), durationInFrames: 20, layout: "none" }, h(Audio, { src: U.whoosh, volume: 0.09 }))),
  ...SFX.map(([k, t, v], i) => h(Sequence, { key: i, from: Math.round(t * 30), layout: "none" }, h(Audio, { src: U[k], volume: v * 0.7 }))),
);

export const Captions: React.FC = () => {
  const t = useCurrentFrame() / 30;
  if ((getInputProps() as { noCaps?: boolean }).noCaps) return null; // clean plates (reference images)
  const c = CAPS.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  let cur = 0;
  c.w.forEach(([, s], i) => { if (t >= s) cur = i; });
  return h(AbsoluteFill, { style: { justifyContent: "flex-end", alignItems: "center", paddingBottom: 330 } },
    h("div", { style: { maxWidth: 920, textAlign: "center", fontFamily: "Inter, 'SF Pro Display', -apple-system, Helvetica, Arial, sans-serif",
      fontWeight: 800, fontSize: 62, lineHeight: 1.15, letterSpacing: -0.5, color: "#fff",
      WebkitTextStroke: "10px #1a1a26", paintOrder: "stroke fill", textShadow: "0 3px 6px rgba(0,0,0,0.45)" } },
      ...c.w.map(([w], i) => h("span", { key: i, style: { color: i === cur ? "#ffd633" : "#fff" } }, w + (i === c.w.length - 1 ? "" : " ")))));
};

// ---------------- end card: share / like / subscribe ----------------
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const backOut = (x: number) => { const u = clamp(x) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
const pop = (r: number, r0: number, d = 0.28) => (r < r0 ? 0 : backOut((r - r0) / d));
const tap = (r: number, r0: number) => (r < r0 || r > r0 + 0.25 ? 1 : 1 - 0.18 * Math.sin(((r - r0) / 0.25) * Math.PI));
const INK = "#1a1a26";
const svg = (d: string, fill: string, size: number) => h("svg", { width: size, height: size, viewBox: "0 0 24 24" }, h("path", { d, fill }));
const THUMB = "M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.2 1 6.6 7.6C6.2 7.9 6 8.4 6 9v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-2z";
const SHARE = "M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z";
const BELL = "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.1-1.6-5.6-4.5-6.3V4c0-.8-.7-1.5-1.5-1.5S10.5 3.2 10.5 4v.7C7.6 5.4 6 7.9 6 11v5l-2 2v1h16v-1l-2-2z";
const HAND = "M9 11.2V5.5a1.5 1.5 0 013 0v4.3l5.6 1.3c1 .2 1.6 1.2 1.4 2.2l-1 4.9c-.2.9-1 1.6-2 1.6H11c-.6 0-1.2-.3-1.6-.8L5.3 14a1.4 1.4 0 012-2z";
const box = (x: number, y: number, sc: number, child: React.ReactNode, extra: React.CSSProperties = {}) =>
  h("div", { style: { position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${sc})`, ...extra } }, child);
const circleBtn = (icon: React.ReactNode, bg: string, label: string) => h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 14 } },
  h("div", { style: { width: 190, height: 190, borderRadius: 95, background: bg, border: `10px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 14px 0 rgba(0,0,0,0.35)" } }, icon),
  h("div", { style: { fontFamily: FONT, fontWeight: 900, fontSize: 54, color: "#fff", WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill" } }, label));
const FONT = "Inter, 'SF Pro Display', -apple-system, Helvetica, Arial, sans-serif";

/** v8 CTA: "Send this to someone who drives with their kids. And follow YOUR CHANNEL, because one minute is all you get."
 *  share arrow pops on "Send" and is tapped on "kids", follow pill pops on "follow" and is tapped on "Minute",
 *  a one-minute stopwatch sweeps its last seconds and hits 0:00 (red flash + ring) on "all you get". Beats are seconds after CTA_AT. */
const BEATS = { share: 0.0, sent: 1.2, follow: 2.0, followed: 2.9, watch: 3.3, zero: 4.6, ...((CTA_BEATS as Record<string, number> | null) ?? {}) };
export const EndCard: React.FC = () => {
  const t = useCurrentFrame() / 30, r = t - CTA_AT;
  if (r < 0) return null;
  const B = BEATS;
  const dim = 0.2 * clamp(r / 0.4);
  const sent = r > B.sent, followed = r > B.followed;
  const share = box(250, 720, pop(r, B.share) * tap(r, B.sent) * (!sent ? 1 + 0.05 * Math.sin(r * 8) : 1), circleBtn(svg(SHARE, sent ? "#fff" : INK, 110), sent ? "#2fbf71" : "#ffffff", sent ? "SENT!" : "SHARE"));
  const pill = h("div", { style: { display: "flex", alignItems: "center", gap: 18, padding: "28px 58px", borderRadius: 30, background: followed ? "#d9d9de" : "#ff1f1f", border: `10px solid ${INK}`, boxShadow: "0 14px 0 rgba(0,0,0,0.35)",
    fontFamily: FONT, fontWeight: 900, fontSize: 72, letterSpacing: 1, whiteSpace: "nowrap", color: followed ? "#4a4a55" : "#fff" } }, followed ? "FOLLOWING \u2713" : "+ FOLLOW");
  const follow = box(720, 740, pop(r, B.follow) * tap(r, B.followed) * (r > B.follow + 0.3 && !followed ? 1 + 0.05 * Math.sin(r * 9) : 1), pill);
  const hx = 720 + 300 * (1 - clamp((r - (B.followed - 0.4)) / 0.35)) + 70, hy = 780 + 220 * (1 - clamp((r - (B.followed - 0.4)) / 0.35)) + 30;
  const hand = r > B.followed - 0.4 && r < B.followed + 0.8 ? box(hx, hy, tap(r, B.followed), svg(HAND, "#fff", 160), { filter: `drop-shadow(5px 6px 0 ${INK})`, opacity: Math.min(1, (B.followed + 0.8 - r) / 0.25) }) : null;
  // stopwatch: 0:05 -> 0:00 between watch and zero, then a red flash and a ring
  const left = Math.max(0, 5 * (1 - clamp((r - B.watch) / (B.zero - B.watch))));
  const zeroHit = r >= B.zero;
  const ang = (1 - left / 60) * Math.PI * 2;
  const shake = zeroHit && r < B.zero + 0.5 ? 10 * Math.sin((r - B.zero) * 60) * (1 - (r - B.zero) / 0.5) : 0;
  const face = zeroHit ? (Math.floor((r - B.zero) * 6) % 2 ? "#ffd633" : "#ff4a3a") : "#fffaf0";
  const watch = r > B.watch - 0.2 ? box(540 + shake, 470, 0.66 * pop(r, B.watch - 0.2, 0.3), h("svg", { width: 420, height: 470, viewBox: "0 0 420 470" },
    h("rect", { x: 175, y: 4, width: 70, height: 50, rx: 10, fill: "#c9ccd2", stroke: INK, strokeWidth: 9 }),
    h("circle", { cx: 210, cy: 260, r: 195, fill: face, stroke: INK, strokeWidth: 14 }),
    h("path", { d: `M210 260 L210 90 A170 170 0 ${ang > Math.PI ? 1 : 0} 1 ${210 + 170 * Math.sin(ang)} ${260 - 170 * Math.cos(ang)} Z`, fill: "rgba(230,70,60,0.45)" }),
    h("line", { x1: 210, y1: 260, x2: 210 + 150 * Math.sin(ang), y2: 260 - 150 * Math.cos(ang), stroke: "#d4312f", strokeWidth: 14, strokeLinecap: "round" }),
    h("circle", { cx: 210, cy: 260, r: 18, fill: INK }),
    h("text", { x: 210, y: 360, textAnchor: "middle", fontFamily: FONT, fontWeight: 900, fontSize: 64, fill: INK }, `0:0${Math.ceil(left - 1e-6)}`))) : null;
  const ring = zeroHit && r < B.zero + 0.6 ? h("div", { style: { position: "absolute", left: 540 - 300 * (0.6 + (r - B.zero)), top: 450 - 300 * (0.6 + (r - B.zero)), width: 600 * (0.6 + (r - B.zero)), height: 600 * (0.6 + (r - B.zero)), borderRadius: "50%", border: "16px solid #ffd633", opacity: 1 - (r - B.zero) / 0.6 } }) : null;
  const badge = box(540, 200, pop(r, 0.15), h("div", { style: { padding: "18px 44px", borderRadius: 999, background: "#ffd633", border: `9px solid ${INK}`, fontFamily: FONT, fontWeight: 900, fontSize: 58, color: INK, whiteSpace: "nowrap" } }, "YOUR CHANNEL"));
  return h(AbsoluteFill, null,
    h(AbsoluteFill, { style: { background: `linear-gradient(180deg, rgba(10,14,30,${dim}) 0%, rgba(10,14,30,0) 45%, rgba(10,14,30,0) 100%)` } }),
    badge, share, follow, hand, watch, ring);
};

/** comic impact frame on the story's big hits: white burst lines + a quick flash */
export const ImpactFX: React.FC = () => {
  const f = useCurrentFrame();
  const hit = IMPACTS.map(([t, g]) => ({ n: f - Math.round(t * 30), g })).find((x) => x.n >= 0 && x.n < 6);
  if (!hit) return null;
  const k = 1 - hit.n / 6, N = 22;
  const rays = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 + (i % 2) * 0.09, r0 = 430 + 60 * ((i * 37) % 5) - 140 * (1 - k), r1 = 1400;
    const w = 26 * hit.g * k;
    const x0 = 540 + Math.cos(a) * r0, y0 = 960 + Math.sin(a) * r0 * 1.5, x1 = 540 + Math.cos(a) * r1, y1 = 960 + Math.sin(a) * r1 * 1.5;
    const px = -Math.sin(a) * w, py = Math.cos(a) * w;
    return h("polygon", { key: i, points: `${x0},${y0} ${x1 + px},${y1 + py} ${x1 - px},${y1 - py}`, fill: "#ffffff", opacity: 0.85 });
  });
  void rays; // v8: no anime speed-line burst; the hit is the shake + this quick flash
  return null; // v8.1: no white flash frames (read as glitches); the hit is the shake + SFX
};

/** v8 callback: "They still asked which lake." -> a phone speech bubble pops on the last story phrase */
export const WhichLake: React.FC = () => {
  const t = useCurrentFrame() / 30;
  if (EDL.length < 3) return null;
  const [na, nb] = EDL[EDL.length - 2];
  const r = t - (na + 0.35);
  if (r < 0 || t >= nb) return null;
  return h(AbsoluteFill, null, box(650, 400, pop(r, 0, 0.25) * (1 + 0.04 * Math.sin(r * 14)), h("div", { style: { position: "relative", padding: "26px 44px", borderRadius: 36, background: "#ffffff", border: `9px solid ${INK}`,
    fontFamily: FONT, fontWeight: 900, fontSize: 70, color: INK, whiteSpace: "nowrap", boxShadow: "0 12px 0 rgba(0,0,0,0.3)" } }, "WHICH LAKE?",
    h("div", { style: { position: "absolute", left: 60, bottom: -46, width: 0, height: 0, borderLeft: "26px solid transparent", borderRight: "26px solid transparent", borderTop: `46px solid ${INK}` } }))));
};
