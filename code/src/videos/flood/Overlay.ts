import React from "react";
const h = React.createElement;
import { AbsoluteFill, Audio, Sequence, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { CAPS } from "./caps";
import { CUTS, HARD, IMPACTS as IMP, NAT_TOTAL, SHOTS, CTA_AT as CTA } from "./story";
const CTA_AT = CTA, TOTAL = NAT_TOTAL;
const IMPACTS: [number, number][] = IMP;
const CTA_BEATS = { share: 0.0, sent: 2.21, follow: 2.9, followed: 3.86, watch: 4.2, zero: 5.6 };

const U = {
  vo: staticFile("flood/vo_nat.mp3"),
  music: staticFile("lake/music_new.mp3"),
  rain: staticFile("flood/rain.mp3"), rush: staticFile("flood/rush.mp3"), thunder: staticFile("flood/thunder.wav"),
  squeak: staticFile("flood/squeak.wav"), switch: staticFile("flood/switch.wav"),
  plunge: staticFile("lake/plunge.mp3"), belt: staticFile("lake/belt.mp3"), whoosh: staticFile("lake/whoosh.mp3"),
  gasp: staticFile("lake/gasp.mp3"), pop: staticFile("lake/pop.mp3"), tick: staticFile("lake/tick.mp3"), door: staticFile("lake/door.mp3"),
  under: staticFile("lake/under.mp3"),
  ding: staticFile("lake/sfx/ding.wav"), heart: staticFile("lake/sfx/heart.wav"), trickle: staticFile("lake/sfx/trickle.wav"),
  rim: staticFile("lake/sfx/rim.wav"), metal: staticFile("lake/sfx/metal.wav"), boing: staticFile("lake/sfx/boing.wav"),
};
// one quiet sound per story beat (natural VO seconds)
const SFX_NEW: [keyof typeof U, number, number][] = [
  ["ding", 5.66, .16], ["metal", 6.3, .14],      // "Big." "Heavy." a slap on the hood
  ["ding", 7.8, .16],                            // "flood-proof"
  ["thunder", 8.6, .3],                          // "A storm all night"
  ["trickle", 11.2, .25],                        // brown water across the road
  ["plunge", 16.36, .2],                         // he rolls in
  ["heart", 17.05, .2],                          // six inches
  ["trickle", 18.4, .25],                        // water at the doors
  ["heart", 21.55, .24],                         // twelve inches
  ["under", 22.6, .18],                          // under the water
  ["boing", 26.95, .14],                         // lifts like a boat
  ["squeak", 33.5, .3], ["squeak", 33.9, .22],   // bathtub toy
  ["under", 34.5, .18],                          // the road might not be there
  ["rim", 34.36, .2],
  ["belt", 48.5, .4],                            // seatbelt off
  ["switch", 49.0, .5],                          // window switch
  ["thunder", 52.5, .18],
  ["ding", 58.35, .16],                          // four words
  ["gasp", 61.2, .2],                            // rescued
  ["rim", 65.5, .22],                            // "Downstream."
];
const ctaSfx = (): [keyof typeof U, number, number][] => {
  const B = CTA_BEATS;
  const out: [keyof typeof U, number, number][] = [["pop", CTA_AT + B.share, .3], ["tick", CTA_AT + B.sent, .3], ["pop", CTA_AT + B.follow, .35], ["tick", CTA_AT + B.followed, .35]];
  for (let x = B.watch; x < B.zero - 0.05; x += 0.25) out.push(["tick", CTA_AT + x, .22]);
  out.push(["ding", CTA_AT + B.zero, .3]);
  return out;
};
const SFX: [keyof typeof U, number, number][] = [...ctaSfx(), ...SFX_NEW,
  ...SHOTS.filter((x) => x.dis >= 10).map((x) => ["whoosh", Math.max(0, x.a / 30 - 0.18), .1] as [keyof typeof U, number, number])];
/** ambience per shot: rain while it storms (softer in the cab), the rush of the current near the water, nothing at home */
const bed = (f: number, kind: "rain" | "rush") => {
  const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1];
  if (kind === "rain") return s.light !== "storm" ? 0 : s.place === "inside" ? 0.05 : s.place === "under" ? 0.015 : 0.085;
  return s.place === "home" ? 0 : s.place === "under" ? 0.12 : s.light === "golden" ? 0.05 : 0.07;
};
const smoothBed = (kind: "rain" | "rush") => (f: number) => { let v = 0; for (let k = -6; k <= 6; k++) v += bed(Math.max(0, f + k), kind); return v / 13; };

export const Sound: React.FC = () => h(React.Fragment, null,
  h(Audio, { src: U.vo, volume: 1 }),
  h(Audio, { src: U.music, volume: (f: number) => 0.07 * Math.min(1, f / 8) }),
  h(Audio, { src: U.rain, volume: smoothBed("rain") }),
  h(Audio, { src: U.rush, volume: smoothBed("rush") }),
  h(Sequence, { from: Math.round(CTA_AT * 30) - 6, layout: "none" },
    h(Audio, { src: U.music, startFrom: 30 * 30, volume: (f: number) => 0.12 * Math.min(1, f / 12) * Math.min(1, Math.max(0, (TOTAL - Math.round(CTA_AT * 30) + 6 - f) / 24)) })),
  ...CUTS.filter((c) => c < Math.round(CTA_AT * 30) && HARD.has(c)).map((c, i) => h(Sequence, { key: "w" + i, from: Math.max(0, c - 4), durationInFrames: 20, layout: "none" }, h(Audio, { src: U.whoosh, volume: 0.08 }))),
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
const BEATS = { share: 0.0, sent: 1.2, follow: 2.0, followed: 2.9, watch: 3.3, zero: 4.6, ...CTA_BEATS };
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

