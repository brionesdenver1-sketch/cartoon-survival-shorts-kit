// Part 4 cast: Dave and the two kids, two firefighters, plus the fire's effect cards (smoke, flames, pop, mist).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "../bridge/toon";
import type { Place, FxPlace, Stage, CamInfo } from "../bridge/cast";
import { fxSweat } from "../lake/draw";
import { DAD, KID1, KID2 } from "../lake/cast";
import { fxFlame, fxSmoke, fxPop, fxMist } from "./draw";
import { FPS, SHOTS, V3, ShotDef, hasTag, physOf, poseOf, clamp01, smooth, carPose, carWorld, CarPose, smokeK, flameK,
  T_PULL, T_KID1, T_KID2, T_DAD, T_DONT, T_HOOD, T_JUMP, T_WALK, T_FAR, T_POP, T_RAIL, T_CALL, T_SPRAY, T_OUT, SPEED, FAM_X, hoodOpen } from "./story";

const FF: Outfit = { jacket: "#d9a43a", pants: "#3a3a40", boots: "#1f1f24", hat: "cap", cap: "#c8302a", skin: "#fbf7f0", belt: "#e8e04a" };
const FF2: Outfit = { ...FF, cap: "#f2f0ea" };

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
const WHO = { dad: { i: 1, o: DAD, okey: "dad" }, kid1: { i: 2, o: KID1, okey: "k1" }, kid2: { i: 3, o: KID2, okey: "k2" },
  ff1: { i: 5, o: FF, okey: "ff1" }, ff2: { i: 6, o: FF2, okey: "ff2" } };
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
/** does a walk toward world direction (vx, vz) read screen-left? (side cards face screen-right unless mirrored) */
const mirrorFor = (cam: CamInfo, vx: number, vz: number) => vx * cam.right.x + vz * cam.right.z < 0;

// ---------------- faces through the story (tau = VO seconds) ----------------
const DAD_FACE: [number, Expr][] = [[0, "stern"], [4.4, "smile"], [7.1, "grin"], [8.94, "dazed"], [10.68, "neutral"], [12.97, "smile_closed"], [15.97, "neutral"],
  [17.21, "nervous"], [21.5, "stern"], [25.7, "nervous"], [27.71, "dazed"], [T_DONT, "shock"], [31.3, "nervous"], [38.1, "stern"], [47.1, "stern"],
  [49.6, "nervous"], [54.47, "pained"], [57.74, "dazed"], [59.34, "relief_open"], [60.5, "relief"], [62.3, "grin"]];
const KID_FACE: [number, Expr, Expr][] = [[0, "nervous", "nervous"], [4.4, "grin", "smile"], [8.94, "pained", "pained"], [10.68, "nervous", "nervous"],
  [17.21, "shock", "shock"], [21.5, "nervous", "nervous"], [38.1, "nervous", "nervous"], [T_POP, "shock", "shock"], [44.7, "nervous", "nervous"],
  [57.74, "pained", "dazed"], [59.34, "relief_open", "relief_open"], [60.5, "relief", "grin"], [62.3, "grin", "laugh"]];
const faceAt = <T,>(tbl: T[], tau: number, i: (r: T) => number) => { let r = tbl[0]; for (const x of tbl) if (i(x) <= tau) r = x; return r; };
const dadExpr = (tau: number): Expr => faceAt(DAD_FACE, tau, (r) => r[0])[1];
const kidExpr = (tau: number, k: number): Expr => { const r = faceAt(KID_FACE, tau, (x) => x[0]); return k ? r[2] : r[1]; };

// ---------------- where the family is ----------------
type Pos = { mode: "seat" | "exit" | "stand" | "walk" | "hop"; x: number; z: number; y: number; vx: number; vz: number; l?: V3; u?: number };
const PARKED = carPose(30);
const SEATL: Record<"dad" | "kid1" | "kid2", { l: V3; s: number }> = {
  dad: { l: [-0.4, 0.36, 0.08], s: 0.85 }, kid1: { l: [-0.38, 0.36, -0.8], s: 0.8 }, kid2: { l: [0.4, 0.36, -0.8], s: 0.72 },
};
const OUTL: Record<"dad" | "kid1" | "kid2", V3> = { dad: [1.35, 0, 0.1], kid1: [1.4, 0, -1.0], kid2: [1.45, 0, -1.25] };
const SPOT: Record<"dad" | "kid1" | "kid2", [number, number]> = { dad: [0.1, -8.35], kid1: [-2.6, -8.6], kid2: [-3.4, -8.4] };
const GDX = { dad: 0, kid1: -1.0, kid2: -1.8 }, GZ0 = { dad: -8.45, kid1: -8.6, kid2: -8.35 }, GZ1 = { dad: -10.3, kid1: -10.05, kid2: -10.6 };
const HOP_T = { kid1: T_RAIL, kid2: T_RAIL + 0.25, dad: T_RAIL + 0.5 };
const mv = (a: [number, number], b: [number, number], k: number, y = 0): Pos => ({ mode: k > 0 && k < 1 ? "walk" : "stand", x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, y, vx: b[0] - a[0], vz: b[1] - a[1] });
/** the group walking away: x of Dave (kids are offset ahead of him) */
const groupX = (tau: number) => tau < T_FAR ? -1.2 - 3.4 * clamp01((tau - T_WALK) / 1.0) : -29.4 - 3.2 * clamp01((tau - T_FAR) / 2.6);
const famAt = (k: "dad" | "kid1" | "kid2", tau: number): Pos => {
  const t0 = k === "dad" ? T_DAD : k === "kid1" ? T_KID1 : T_KID2, ex = 0.6;
  if (tau < t0) return { mode: "seat", x: 0, z: 0, y: 0, vx: 0, vz: 0, l: SEATL[k].l };
  if (tau < t0 + ex) { const u = (tau - t0) / ex, a = SEATL[k].l, b = OUTL[k], e = smooth(u); return { mode: "exit", x: 0, z: 0, y: 0, vx: 0, vz: 0, u, l: [a[0] + (b[0] - a[0]) * e, a[1] * (1 - e) + 0.12 * Math.sin(e * Math.PI), a[2] + (b[2] - a[2]) * e] }; }
  const out = carWorld(PARKED, OUTL[k]), door: [number, number] = [out[0], out[2]];
  if (tau < T_WALK) {
    if (k === "dad") {
      if (tau < 27.65) return mv(door, SPOT.dad, 0);
      if (tau < 31.0) return mv(door, [2.75, -7.75], clamp01((tau - 27.65) / 0.8));
      return mv([2.75, -7.75], [-1.2, -8.45], clamp01((tau - 31.0) / 2.4));
    }
    return mv(door, SPOT[k], clamp01((tau - t0 - ex) / 0.9));
  }
  // walking away with the group, then over the guardrail
  const gx = groupX(tau) + GDX[k];
  const walking = (tau > T_WALK && tau < T_WALK + 1.0) || (tau > T_FAR && tau < T_FAR + 2.6);
  let z = GZ0[k], y = 0, mode: Pos["mode"] = walking ? "walk" : "stand";
  const ht = HOP_T[k];
  if (tau > ht) { const u = clamp01((tau - ht) / 0.6); z = GZ0[k] + (GZ1[k] - GZ0[k]) * smooth(u); y = 0.45 * Math.sin(u * Math.PI); if (u < 1) mode = "hop"; }
  const x = k === "dad" && tau < T_FAR && tau >= T_WALK ? gx : gx;
  if (tau < T_WALK + 1.0 && k !== "dad") { const s = SPOT[k], e = clamp01((tau - T_WALK) / 1.0); return { mode: "walk", x: s[0] + (gx - s[0]) * e, z: s[1] + (GZ0[k] - s[1]) * e, y: 0, vx: -1, vz: 0 }; }
  return { mode, x, z, y, vx: -1, vz: GZ1[k] - GZ0[k] };
};

// ---------------- smoke, flames, pop, mist ----------------
const smoke = (out: Stage, t: number, ph: number, p: CarPose, driving: boolean) => {
  const sK = smokeK(ph);
  if (sK <= 0.01) return;
  const fk = flameK(ph), steam = ph > T_OUT;
  const shade = steam ? 0 : fk > 0.5 ? 2 : sK > 0.55 ? 1 : 0;
  const n = Math.round(6 + 16 * sK);
  for (let i = 0; i < n; i++) {
    const u = ((t * (driving ? 0.9 : 0.32) + hh(i, 1)) % 1), v = i % 3;
    let at: V3, size: number;
    if (driving) {
      const a = u * 1.1, l: V3 = [(hh(i, 2) - 0.5) * 0.7, 0.95 + 0.7 * a + 0.5 * a * a, 1.7 - 16 * a];
      at = carWorld(p, l); size = (0.35 + 1.4 * u) * (0.5 + 0.6 * sK);
    } else {
      const a = u * 3.6, base = carWorld(p, [(hh(i, 2) - 0.5) * 0.9, 0.95, 1.0 + 0.9 * hh(i, 3)]);
      at = [base[0] - 0.8 * a + 0.2 * Math.sin(i + t), base[1] + 1.0 * a + 0.22 * a * a, base[2] + 0.35 * a * Math.sin(i * 2.1)];
      size = (0.5 + 1.9 * u) * (0.55 + 0.6 * sK);
    }
    const alpha = q(Math.min(0.9, sK * (steam ? 0.6 : 0.95)) * (1 - u) ** 0.8, 6);
    if (alpha <= 0) continue;
    card(out, `smoke|${shade}|${alpha}|${v}`, 256, 256, (pp) => fxSmoke(pp, shade, alpha, v), at, size, size, hh(i, 4) * 6, true);
  }
};
const ANCH: [V3, number][] = [[[0, 0.62, 2.24], 0.05], [[-0.45, 0.88, 2.14], 0.14], [[0.45, 0.88, 2.14], 0.16], [[-0.55, 0.94, 0.7], 0.33], [[0.55, 0.94, 0.7], 0.36],
  [[0.97, 0.55, 1.38], 0.55], [[-0.97, 0.55, 1.38], 0.58], [[0, 1.0, 0.72], 0.85], [[0.2, 0.96, 1.4], 0.8]];
const flames = (out: Stage, t: number, ph: number, p: CarPose, whatif: boolean, cam: CamInfo) => {
  const fk = flameK(ph);
  ANCH.forEach(([l, th], i) => {
    if (fk <= th) return;
    const h = (0.22 + 0.95 * (fk - th) / (1 - th)) * (0.9 + 0.12 * Math.sin(t * 9 + i));
    const v = (Math.floor(t * 12) + i * 3) % 8, w = carWorld(p, l);
    card(out, `flame|${v}`, 300, 400, (pp) => fxFlame(pp, v), [w[0], w[1] + h * 0.42, w[2]], h * 0.72, h);
  });
  if (whatif && ph > T_HOOD) {
    // the hood comes up and the fire, fed fresh air, leaps up out of the bay
    const k = smooth((ph - T_HOOD) / 0.4), bay = carWorld(p, [0, 0.95, 1.35]);
    for (let j = 0; j < 4; j++) {
      const v = (Math.floor(t * 14) + j * 2) % 8, h = (1.3 + 0.5 * (j % 2)) * k * (0.92 + 0.1 * Math.sin(t * 11 + j));
      card(out, `flame|${v}`, 300, 400, (pp) => fxFlame(pp, v), [bay[0] + (j - 1.5) * 0.28, bay[1] + h * 0.42, bay[2] + 0.12 * (j % 2)], h * 0.75, h);
    }
    if (ph > T_JUMP) {
      // ... and a tongue of it jumps out toward whoever is standing at the hood (the camera)
      const u = smooth((ph - T_JUMP) / 0.35), toward = [cam.pos.x - bay[0], cam.pos.y - bay[1], cam.pos.z - bay[2]];
      const at: V3 = [bay[0] + toward[0] * 0.3 * u, bay[1] + 0.3 + toward[1] * 0.3 * u, bay[2] + toward[2] * 0.3 * u];
      const v = Math.floor(t * 14) % 8, h = 0.8 + 0.6 * u;
      card(out, `flame|${v}`, 300, 400, (pp) => fxFlame(pp, v), at, h * 0.9, h);
    }
    void hoodOpen;
  }
  if (ph > T_POP && ph < T_POP + 0.3) {
    const u = (ph - T_POP) / 0.3, w = carWorld(p, [0.98, 0.36, 1.38]);
    card(out, `pop${q(u, 10)}`, 400, 400, (pp) => fxPop(pp, q(u, 10)), [w[0], w[1] + 0.1, w[2] - 0.2], 0.9 + 0.6 * u, 0.9 + 0.6 * u);
  }
  if (ph > T_SPRAY && ph < T_OUT + 1.2) for (let j = 0; j < 4; j++) {
    const v = (Math.floor(t * 8) + j) % 6;
    card(out, `mist|${v}`, 256, 256, (pp) => fxMist(pp, v), [1.5 + 0.3 * Math.sin(j * 2), 1.0 + 0.25 * j, -7.25 + 0.2 * Math.cos(j)], 1.1, 1.1, 0, true);
  }
};

export type FireStage = Stage & { ball?: V3 };
export const stage = (id: number, t: number, cam: CamInfo): FireStage => {
  const out: FireStage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t), ph = physOf(s, t), lt = t - s.a / FPS;
  if (cam.sun) SUNV = cam.sun.clone().normalize();
  const p = poseOf(s, t);
  const driving = ph < T_PULL + 1.6;
  smoke(out, t, ph, p, driving && ph < T_PULL);
  flames(out, t, ph, p, hasTag(s, "whatif"), cam);
  if (hasTag(s, "nocast")) return out;
  void lt; void SPEED;

  // ---- the family ----
  for (const k of ["dad", "kid1", "kid2"] as const) {
    const pos = famAt(k, ph);
    const who = WHO[k], kidN = k === "kid1" ? 0 : 1;
    const expr: Expr = k === "dad" ? dadExpr(tau) : kidExpr(tau, kidN);
    const blink = lidAt(t, who.i);
    if (pos.mode === "seat" || pos.mode === "exit") {
      const sc = SEATL[k].s;
      const fo: FrontOpts = { mode: pos.mode === "exit" && (pos.u ?? 0) > 0.5 ? "fall" : "sit", expr, blink, look: 0, tilt: (p.roll * 57) * 0.5 };
      if (k === "dad" && pos.mode === "seat") {
        fo.seatbelt = ph < 22.9 ? 1 : 1 - clamp01((ph - 22.9) / 0.3);
        if (ph > 22.75 && ph < 23.4) fo.reach = [262, 760];                         // engine off: hand on the key
        if (hasTag(s, "drive") && ph > 12.97 && ph < 14.18) fo.wave = q(0.5 + 0.4 * Math.sin((ph - 12.97) * 5), 10); // shrug: "just steam"
      }
      if (k !== "dad" && ph > 8.94 && ph < 10.7) fo.wave = 0.9;                  // hand over the nose at the smell
      const w = carWorld(p, pos.l!);
      out.places.push(person(cam, who, w[0], w[1], w[2], fo, sc));
      continue;
    }
    const sc = k === "dad" ? 1 : k === "kid1" ? 0.8 : 0.7;
    const y = pos.y;
    let pl: Place;
    if (pos.mode === "walk" || pos.mode === "hop") {
      const mirror = mirrorFor(cam, pos.vx, pos.vz);
      pl = person(cam, who, pos.x, y, pos.z, { mode: "stand" }, sc, { so: { mode: "march", phase: q((t * 2.2) % 1, 16), expr, blink, stride: 0.75 }, mirror });
    } else if (k === "dad" && ph > 28.45 && ph < T_DONT) {
      // reaching for the hood
      pl = person(cam, who, pos.x, y, pos.z, { mode: "stand" }, sc, { so: { mode: "push", expr, blink }, mirror: mirrorFor(cam, -1, 0) });
    } else {
      const fo: FrontOpts = { mode: "stand", expr, blink, facing: 0 };
      if (k === "dad" && ph > T_CALL && ph < 49.6) fo.prop = ["phone", ph < T_CALL + 0.5 ? 1 : 0.1];
      if (k === "dad" && ph > 54.45 && ph < 56.3) fo.tilt = 6;                          // leaning toward the car
      if (k === "kid1" && ph > 54.6 && ph < 56.3) fo.wave = 0.6;                       // holding Dad back
      if (k === "dad" && ph > 62.3) fo.wave = q(Math.abs(Math.sin(t * 7)), 10);         // waves on "follow"
      if (k !== "dad" && ph > T_DONT && ph < T_DONT + 0.8) fo.expr = "shock";
      pl = person(cam, who, pos.x, y, pos.z, fo, sc);
    }
    out.places.push(pl);
    if (y < 0.05) contact(out, pos.x, 0, pos.z, sc);
    // sweat on the worried faces (never right at the lens)
    if (k === "dad" && (expr === "nervous" || expr === "shock") && cam.pos.distanceTo(tmp.set(pos.x, 1.5, pos.z)) > 2) for (let i = 0; i < 2; i++) {
      const ph2 = ((t * 1.6 + i * 0.5) % 1), dir = i ? 1 : -1, d = dir * (0.17 + 0.16 * ph2);
      card(out, `sweat${i}`, 100, 140, fxSweat, [pos.x + cam.right.x * d, y + 1.6 + 0.12 * ph2 - 0.25 * ph2 * ph2, pos.z + cam.right.z * d], 0.07, 0.1, dir * 0.4);
    }
    // kid 2's basketball: carried, bounced on "basketball court"
    if (k === "kid2") {
      const bounce = ph > 40.67 && ph < 42.43 ? Math.abs(Math.sin((ph - 40.67) * Math.PI * 1.6)) : -1;
      const by = bounce >= 0 ? 0.12 + 0.55 * bounce : y + 0.5;
      out.ball = [pos.x + cam.right.x * 0.26, by, pos.z + cam.right.z * 0.26];
    }
  }
  // ---- firefighters ----
  if (ph > T_SPRAY - 0.6) {
    const mirror = mirrorFor(cam, -1, 0.5);
    out.places.push(person(cam, WHO.ff1, 4.5, 0, -8.6, { mode: "stand" }, 1, { so: { mode: "push", expr: ph > T_OUT ? "neutral" : "stern", blink: lidAt(t, 5) }, mirror }));
    contact(out, 4.5, 0, -8.6);
  }
  if (ph > 52.2) {
    const fo: FrontOpts = { mode: "stand", expr: ph < 59.3 ? "stern" : "smile_closed", blink: lidAt(t, 6), facing: 0 };
    if (ph > 52.74 && ph < 54.4) fo.wave = 0.75;                                       // "never go back": a raised hand
    out.places.push(person(cam, WHO.ff2, FAM_X + 3.0, 0, -8.55, fo, 1));
    contact(out, FAM_X + 3.0, 0, -8.55);
  }
  return out;
};
void bodySide; void T_KID1;
