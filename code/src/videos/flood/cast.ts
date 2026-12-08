// Part 2 cast: Dave (alone this time), the rescuer, a passer-by, plus the flood's effect cards.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxSplash, fxRing, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "../bridge/toon";
import type { Place, FxPlace, Stage, CamInfo } from "../bridge/cast";
import { fxBubble, fxDrip, fxSweat } from "../lake/draw";
import { FPS, SHOTS, V3, ShotDef, hasTag, physOf, poseOf, clamp01, smooth, carPose, carWorld, CarPose, groundH, HOME_X, BARRIER,
  T_ROLL, T_SLIP, T_LIFT, T_BELT, T_WIN, T_CLIMB, T_AWAY, boatWorld } from "./story";

export const DAD: Outfit = { jacket: "#f2c230", pants: "#3b4f7a", boots: "#5a3b2a", hat: "hair", hair: "#4a3020", skin: "#fbf7f0" };
const RESC: Outfit = { jacket: "#ef6a1e", pants: "#2f3a4f", boots: "#2a2a30", hat: "cap", cap: "#f2c230", skin: "#fbf7f0" };
const WALK: Outfit = { jacket: "#4f8a5a", pants: "#4a4a58", boots: "#3a2a20", hat: "hair", hair: "#2a2020", skin: "#fbf7f0" };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 1.6 ? [1800, 3000, 3.0] : d < 4 ? [1080, 1800, 1.8] : d < 12 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

let SUNV = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUNV.dot(cam.right) * (mirror ? -1 : 1), sy = -SUNV.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const tmp = new THREE.Vector3();
type Who = { i: number; o: Outfit; okey: string };
const WHO = { dad: { i: 1, o: DAD, okey: "dad" }, resc: { i: 5, o: RESC, okey: "resc" }, walk: { i: 6, o: WALK, okey: "walk" } };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, side?: { so: SideOpts; mirror: boolean }): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.8 * scale, z)) / scale;
  const [w, h, k] = tier(d);
  const light = light2D(cam, !!side?.mirror), seed = who.i + 2;
  if (side) {
    const s2: SideOpts = { ...side.so, light, seed };
    return { key: `S|${who.okey}|${fkey(s2)}`, x, y, z, scale, mirror: side.mirror, draw: (p) => bodySide(p, who.o, s2), size: [w, h, k] };
  }
  const f2: FrontOpts = { ...fo, light, seed };
  return { key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, who.o, f2), size: [w, h, k] };
};
const contact = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = "#3a3550";
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot: 0 });
};
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w, h, rot, soft } as FxPlace);
const ring = (out: Stage, t: number, x: number, z: number, w: number, h: number, sp: number, ph: number) => {
  const u = ((t * sp + ph) % 1);
  out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (pp) => fxRing(pp, q(u, 30)), x, y: 0.03, z, w: w * (1 + 0.6 * u), h: h * (1 + 0.6 * u), flat: true });
};

// ---------------- Dave's face through the story (tau = story clock) ----------------
// proud at home; confident at the puddle; worried from "six inches"; deadpan on the gags; steady and sensible in the
// "do it right" replays and the instructions; relieved only once he is in the rescue boat
const DAD_FACE: [number, Expr][] = [[0, "smile"], [3.5, "grin"], [8.57, "neutral"], [13.6, "smile_closed"], [16.4, "neutral"], [17.05, "nervous"],
  [21.55, "shock"], [22.6, "nervous"], [26.3, "shock"], [28.0, "pained"], [31.9, "dazed"], [33.45, "neutral"], [36, "nervous"],
  [39.0, "stern"], [46.5, "stern"], [50.0, "nervous"], [51.5, "stern"], [60.9, "relief_open"], [62.4, "relief"], [63.6, "neutral"], [66.0, "relief"], [68.8, "grin"]];
const faceAt = <T,>(tbl: T[], tau: number, i: (r: T) => number) => { let r = tbl[0]; for (const x of tbl) if (i(x) <= tau) r = x; return r; };
const dadExpr = (tau: number): Expr => faceAt(DAD_FACE, tau, (r) => r[0])[1];
const facePop = (tau: number) => {
  let s = 1;
  for (const [t0] of DAD_FACE) { const u = (tau - t0) / 0.25; if (u > 0 && u < 1) s += 0.1 * Math.sin(u * Math.PI) * (1 - u * 0.5); }
  return s;
};
const SEAT: V3 = [-0.4, 0.38, 0.08];
/** screen sign of the truck's -x (driver side) */
const outSign = (p: CarPose, cam: CamInfo) => { const a = carWorld(p, [0, 1, 0]), b = carWorld(p, [-1, 1, 0]); return (b[0] - a[0]) * cam.right.x + (b[2] - a[2]) * cam.right.z < 0 ? 1 : -1; };
/** out through the open driver window and up onto the roof edge, legs over the side (u 0..1 over 1.6 s) */
const climbAt = (u: number): { l: V3; roll: number; mode: "sit" | "fall" } => {
  const m = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  if (u < 0.4) { const k = smooth(u / 0.4); return { l: m(SEAT, [-0.86, 0.98, -0.05], k), roll: 0.35 * k, mode: "sit" }; }
  const k = smooth((u - 0.4) / 0.6), l = m([-0.86, 0.98, -0.05], [-0.98, 1.22, -0.2], k);
  l[1] += 0.28 * Math.sin(k * Math.PI);
  return { l, roll: 0.35 * (1 - k), mode: k < 0.6 ? "fall" : "sit" };
};

const dave = (s: ShotDef, t: number, tau: number, p: CarPose, cam: CamInfo, out: Stage) => {
  const alt = hasTag(s, "alt");
  const fo: FrontOpts = { mode: "sit", expr: alt ? (tau > 43.9 ? "stern" : "neutral") : dadExpr(tau), blink: lidAt(t, 1), look: 0, tilt: (p.roll * 57) * 0.5 };
  let l: V3 = SEAT, roll = 0;
  const wob = !alt && tau > T_SLIP - 0.4 && tau < T_LIFT + 1 ? 0.02 * Math.sin(tau * 21) : 0;
  const climbing = hasTag(s, "climb") || hasTag(s, "rescue");
  if (climbing && tau >= T_CLIMB) {
    const u = clamp01((tau - T_CLIMB) / 1.6), c = climbAt(u);
    l = c.l; roll = c.roll * outSign(p, cam); fo.mode = c.mode; fo.tilt = 0;
    if (u >= 1) fo.look = 0;
  }
  if (hasTag(s, "rescue") && tau > 62.0) return; // in the boat (drawn with the boat)
  if (!climbing || tau < T_CLIMB) {
    if (hasTag(s, "belt") || (s.place === "inside" && tau < T_BELT)) fo.seatbelt = tau < T_BELT ? 1 : 1 - clamp01((tau - T_BELT) / 0.3);
    else if (!alt && tau < T_BELT) fo.seatbelt = 1;
    if (hasTag(s, "belt")) {
      if (tau > T_BELT - 0.5 && tau < T_BELT + 0.3) fo.reach = [262, 880];          // thumb on the buckle
      else if (tau > T_WIN - 0.25 && tau < T_WIN + 0.9) fo.reach = [470, 820];       // finger on the window switch
    }
  }
  const W = carWorld(p, l);
  const pl = person(cam, WHO.dad, W[0], W[1] + wob, W[2], fo, 0.85 * (roll ? 1 : facePop(tau)));
  if (roll) pl.roll = roll;
  out.places.push(pl);
  // sweat when he is worried (only when the camera is not right on him)
  if (!alt && tau < T_CLIMB && (fo.expr === "nervous" || fo.expr === "pained" || fo.expr === "shock")) {
    const head = carWorld(p, [SEAT[0], 1.25, SEAT[2] + 0.04]);
    if (Math.hypot(cam.pos.x - head[0], cam.pos.y - head[1], cam.pos.z - head[2]) > 0.75) for (let i = 0; i < 2; i++) {
      const ph = ((tau * 1.6 + i * 0.5) % 1), dir = i ? 1 : -1, d = dir * (0.15 + 0.16 * ph);
      card(out, `sweat${i}`, 100, 140, fxSweat, [head[0] + cam.right.x * d, head[1] + 0.12 + 0.12 * ph - 0.25 * ph * ph, head[2] + cam.right.z * d], 0.06, 0.085, dir * 0.4);
    }
  }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t), lt = t - s.a / FPS;
  if (cam.sun) SUNV = cam.sun.clone().normalize();
  const p = poseOf(s, t);
  const truck = !hasTag(s, "nocar") && s.place !== "home" && s.place !== "under";
  if (truck && !(hasTag(s, "rescue") && tau > T_AWAY + 0.2)) dave(s, t, tau, p, cam, out);
  else if (hasTag(s, "rescue")) dave(s, t, tau, p, cam, out);
  const afloat = !hasTag(s, "alt") && physOf(s, t) > T_LIFT;
  // water round the truck: rings while it sits or floats in the current, a bow wave when it rolls in
  if (truck && !hasTag(s, "alt") && physOf(s, t) > T_ROLL) {
    for (let i = 0; i < 2; i++) ring(out, t, p.x, p.z, 5.2, 6.6, 0.4, i / 2);
    const ph = physOf(s, t);
    if (ph > T_ROLL && ph < T_ROLL + 1.0) { const u = (ph - T_ROLL) / 1.0, w = carWorld(p, [0, 0, 2.6]); card(out, `splash${q(u, 30)}`, 800, 800, (pp) => fxSplash(pp, q(u, 30)), [w[0], 0.55, w[2]], 2.2, 1.6); }
  }
  void afloat;
  // home: Dave proud next to the new pickup; "Big. Heavy." he slaps the hood; thumbs-up on "flood-proof"
  if (s.place === "home") {
    const g = groundH(HOME_X);
    if (id === 2) {
      const x = HOME_X + 1.0, z = -5.9;
      out.places.push(person(cam, WHO.dad, x, g, z, { mode: "stand", expr: dadExpr(tau), blink: lidAt(t, 1), wave: tau > 5.6 && tau < 6.9 ? q(Math.abs(Math.sin((tau - 5.6) * 7)), 10) : undefined }, 1));
      contact(out, x, g, z);
    } else {
      const x = HOME_X + 1.6, z = -5.75;
      out.places.push(person(cam, WHO.dad, x, g, z, { mode: "stand", expr: "grin", blink: lidAt(t, 1), wave: tau > 7.6 ? 0.9 : undefined, tilt: 4 }, 1));
      contact(out, x, g, z);
    }
  }
  // under the water: silt and bubbles drifting with the current
  if (s.place === "under") {
    for (let i = 0; i < 10; i++) { const u = ((t * (0.3 + 0.2 * hh(i, 4)) + hh(i, 5)) % 1); const sz = 0.03 + 0.05 * hh(i, 6);
      card(out, "bubble", 100, 100, fxBubble, [cam.pos.x + 1.5 + 3 * hh(i, 7), -0.95 + u * 0.9, cam.pos.z - 2 + 4 * hh(i, 8) + 0.6 * u], sz, sz, 0, true); }
  }
  // the passer-by walks up to the barricade and stops at the water's edge
  if (hasTag(s, "walker")) {
    const k = smooth((lt) / 2.6), x = BARRIER[0] - 8.0 + 6.9 * k, z = 1.9, g = groundH(x);
    const walking = lt < 2.5;
    const dir = cam.right.x > 0 ? 1 : -1;
    if (walking) out.places.push(person(cam, WHO.walk, x, g, z, { mode: "stand" }, 0.98, { so: { mode: "march", phase: q((lt * 2) % 1, 16), expr: "neutral", blink: lidAt(t, 6), stride: 0.8 }, mirror: dir < 0 }));
    else out.places.push(person(cam, WHO.walk, x, g, z, { mode: "stand", expr: lt > 3.0 ? "stern" : "neutral", blink: lidAt(t, 6), facing: 0 }, 0.98));
    contact(out, x, g, z, 0.98);
  }
  // the rescue: the rescuer in the boat; Dave steps down from the roof into it, then sits watching the truck float away
  if (hasTag(s, "rescue")) {
    const rW = boatWorld(tau, [0.35, 0.12, -0.7]);
    out.places.push(person(cam, WHO.resc, rW[0], rW[1], rW[2], { mode: "stand", expr: tau < 62.2 ? "stern" : "smile_closed", blink: lidAt(t, 5), wave: tau > 61.3 && tau < 62.3 ? 0.7 : undefined }, 0.95));
    if (tau > 62.0) {
      const k = smooth((tau - 62.0) / 0.6);
      const roof = carWorld(carPose(Math.min(tau, T_AWAY)), [-0.98, 1.22, -0.2]), seat = boatWorld(tau, [-0.3, 0.0, 0.5]);
      const at: V3 = [roof[0] + (seat[0] - roof[0]) * k, roof[1] + (seat[1] - roof[1]) * k + 0.25 * Math.sin(k * Math.PI), roof[2] + (seat[2] - roof[2]) * k];
      out.places.push(person(cam, WHO.dad, at[0], at[1], at[2], { mode: k < 1 ? "fall" : "sit", expr: dadExpr(tau), blink: lidAt(t, 1) }, 0.85));
      for (let i = 0; i < 2; i++) { const u = ((t * 1.3 + hh(i, 1)) % 1); card(out, "drip", 80, 120, fxDrip, [at[0] + (hh(i, 3) - 0.5) * 0.3, at[1] + (0.9 - 0.7 * u) * 0.85, at[2]], 0.035, 0.055, 0); }
    }
    for (let i = 0; i < 2; i++) { const b = boatWorld(tau, [0, 0, 0]); ring(out, t, b[0], b[2], 3.6, 4.6, 0.5, i / 2); }
  }
  // CTA: on the bank, Dave and the rescuer by the boat; Dave waves on "follow"
  if (hasTag(s, "cta")) {
    const d: V3 = [-13.75, groundH(-13.75), 13.3], r: V3 = [-12.85, groundH(-12.85), 14.15];
    out.places.push(person(cam, WHO.dad, d[0], d[1], d[2], { mode: "stand", expr: dadExpr(tau), blink: lidAt(t, 1), wave: tau > 68.9 ? q(Math.sin(t * 9), 20) : undefined }, 1));
    out.places.push(person(cam, WHO.resc, r[0], r[1], r[2], { mode: "stand", expr: "smile_closed", blink: lidAt(t, 5), facing: 0 }, 1));
    contact(out, d[0], d[1], d[2]); contact(out, r[0], r[1], r[2]);
    for (let i = 0; i < 2; i++) { const u = ((t * 1.2 + hh(i, 2)) % 1); card(out, "drip", 80, 120, fxDrip, [d[0] + (hh(i, 3) - 0.5) * 0.4, d[1] + 1.1 - 0.9 * u, d[2] + 0.05], 0.04, 0.06, 0); }
  }
  return out;
};
void [bodySide, T_WIN];
