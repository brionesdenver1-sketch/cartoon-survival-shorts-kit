// The family (dad + two kids) and the researcher as lit flat cards, plus the lake's effect cards.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxBurst, fxSplash, fxRing, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts } from "../bridge/toon";
import type { Place, FxPlace, Stage, CamInfo } from "../bridge/cast";
import { fxPhone, fxElephant, fxArrow, fxMiniCar, fxHammer, fxShard, fxBubble, fxRay, fxGush, fxStopwatch, fxIcon, fxClipboard, fxDrip, fxSweat, fxShock, fxVein, fxHandTool, fxTarget, fxRedX, fxCube, fxBuckle } from "./draw";
import {
  FPS, SHOTS, V3, ShotDef, hasTag, physOf, clamp01, smooth, carPose, carWorld, CarPose, SEATS, T_HIT, T_ROLL, T_BELT, T_BREAK, T_CRACK, T_SMASH, T_KID1, T_KID2, T_DAD, T_WIN,
  SITE, BANK, cabinWater,
} from "./story";

export const DAD: Outfit = { jacket: "#f2c230", pants: "#3b4f7a", boots: "#5a3b2a", hat: "hair", hair: "#4a3020", skin: "#fbf7f0" };
export const KID1: Outfit = { jacket: "#e2453c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#3a2418", build: "kid", skin: "#fbf7f0" };
export const KID2: Outfit = { jacket: "#3fa34d", pants: "#3b3f52", boots: "#f4f1ea", hat: "cap", cap: "#3f6fb5", build: "kid", skin: "#fbf7f0" };
export const PROF: Outfit = { jacket: "#f4f4f0", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#9a9a9a", build: "stout", skin: "#fbf7f0" };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 1.6 ? [1800, 3000, 3.0] : d < 4 ? [1080, 1800, 1.8] : d < 12 ? [480, 800, 0.8] : [240, 400, 0.4];
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

let SUNV = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
let LNAME: "day" | "golden" = "day";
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
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUNV.x, SUNV.z) || 1, ox = -SUNV.x / hl, oz = -SUNV.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUNV.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h, tc = hexOf([0.42, 0.44, 0.62], 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(LNAME === "day" ? [0.2, 0.21, 0.33] : [0.24, 0.2, 0.33], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w, h, rot, soft } as FxPlace);

// ---------------- expressions through the story ----------------
// every VO line gets its own face (tau = VO seconds, from words.txt); later entries win
// v8.3: nobody smiles once the car is in the water, until they are safe on the shore
const DAD_FACE: [number, Expr][] = [[0, "smile"], [6.73, "shock"], [8.93, "nervous"], [12.57, "shock"], [13.21, "nervous"], [14.41, "stern"],
  [17.13, "nervous"], [19.53, "pained"], [21.45, "dazed"], [22.2, "stern"], [22.53, "pained"], [23.89, "shock"], [24.81, "nervous"], [32.49, "pained"],
  [33.6, "dazed"], [34.73, "stern"], [42.97, "shock"], [43.5, "stern"], [44.1, "neutral"], [44.57, "stern"], [46.49, "stern"], [52.21, "relief_open"],
  [56, "relief"], [63.61, "grin"]];
const KID_FACE: [number, Expr, Expr][] = [[0, "smile", "grin"], [6.73, "shock", "shock"], [8.93, "nervous", "nervous"], [12.57, "shock", "nervous"],
  [13.74, "shock", "shock"], [17.13, "nervous", "nervous"], [19.53, "shock", "nervous"], [23.89, "shock", "shock"], [34.73, "nervous", "nervous"],
  [45.13, "shock", "shock"], [46.49, "shock", "nervous"], [48.97, "nervous", "shock"], [52.21, "relief_open", "relief_open"], [56, "relief", "grin"], [63.61, "grin", "laugh"]];
const faceAt = <T,>(tbl: T[], tau: number, i: (r: T) => number) => { let r = tbl[0]; for (const x of tbl) if (i(x) <= tau) r = x; return r; };
const dadExpr = (tau: number): Expr => faceAt(DAD_FACE, tau, (r) => r[0])[1];
const kidExpr = (tau: number, k: number): Expr => { const r = faceAt(KID_FACE, tau, (x) => x[0]); return k ? r[2] : r[1]; };
/** squash-pop on every new face: the card jumps ~14 % and settles in a quarter second */
const facePop = (tau: number) => {
  let s = 1;
  for (const [t0] of DAD_FACE) { const u = (tau - t0) / 0.25; if (u > 0 && u < 1) s += 0.14 * Math.sin(u * Math.PI) * (1 - u * 0.5); }
  return s;
};

// in-car poses: soles sit just in front of the cushions (car-local), cards scaled to fit the cabin
const SEAT_CARD: Record<"dad" | "kid1" | "kid2", { l: V3; s: number }> = {
  dad: { l: [SEATS.dad[0], 0.36, 0.08], s: 0.85 },
  kid1: { l: [SEATS.kid1[0], 0.36, -0.8], s: 0.8 },
  kid2: { l: [SEATS.kid2[0], 0.36, -0.8], s: 0.72 },
};
const WHO = { dad: { i: 1, o: DAD, okey: "dad" }, kid1: { i: 2, o: KID1, okey: "k1" }, kid2: { i: 3, o: KID2, okey: "k2" } };

/** climbing out through the smashed driver window (car-local path), u = 0..1 over 0.9 s: up to the window, out head first, into the water */
const EXIT_A: V3 = [-0.55, 0.85, -0.15], EXIT_B: V3 = [-1.2, 1.12, -0.1], EXIT_C: V3 = [-1.8, 0.55, 0.05];
const exitAt = (u: number): { l: V3; roll: number } => {
  const m = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  if (u < 0.35) return { l: m([-0.5, 0.4, -0.2], [EXIT_A[0], EXIT_A[1] - 0.15, EXIT_A[2]], smooth(u / 0.35)), roll: 0.5 * smooth(u / 0.35) };
  if (u < 0.7) { const k = (u - 0.35) / 0.35; return { l: m([EXIT_A[0], EXIT_A[1] - 0.15, EXIT_A[2]], EXIT_B, k), roll: 0.5 + 0.95 * smooth(k) }; }
  const k = (u - 0.7) / 0.3; return { l: m(EXIT_B, EXIT_C, k * k), roll: 1.45 + 0.35 * k };
};
/** screen sign of the car's -x (door side): +1 when it points screen-left (so a CCW roll leads with the head) */
const outSign = (p: CarPose, cam: CamInfo) => { const a = carWorld(p, [0, 1, 0]), b = carWorld(p, [-1, 1, 0]); return (b[0] - a[0]) * cam.right.x + (b[2] - a[2]) * cam.right.z < 0 ? 1 : -1; };

const inCar = (s: ShotDef, t: number, tau: number, p: CarPose, cam: CamInfo, out: Stage) => {
  const lt = t - s.a / FPS;
  for (const k of ["dad", "kid1", "kid2"] as const) {
    const sc = SEAT_CARD[k];
    let l: V3 = sc.l;
    const expr: Expr = k === "dad" ? dadExpr(tau) : kidExpr(tau, k === "kid1" ? 0 : 1);
    const t0 = k === "kid1" ? T_KID1 : k === "kid2" ? T_KID2 : T_DAD;
    if (tau > t0 + 0.9) continue; // out of the car (drawn as a swimmer by the exit shots)
    const fo: FrontOpts = { mode: "sit", expr, blink: lidAt(t, WHO[k].i), look: 0, tilt: (p.roll * 57) * 0.5 };
    let roll = 0;
    if (k !== "dad" && tau > T_HIT + 0.6) l = [k === "kid1" ? -0.12 : 0.42, sc.l[1] + 0.26, sc.l[2]]; // up on their knees on the back seat, clear of the water, where we can see them
    if (k !== "dad" && tau > T_SMASH + 0.3 && tau < t0) l = [sc.l[0] * 0.6 - 0.25, sc.l[1] + 0.1, sc.l[2] + 0.35]; // waiting by the window
    if (tau >= t0) { const u = (tau - t0) / 0.9, e = exitAt(u); l = e.l; roll = e.roll * outSign(p, cam); fo.mode = u < 0.3 ? "sit" : "fall"; fo.tilt = 0; }
    const wob = tau > T_HIT && tau < 9.6 ? 0.03 * Math.sin(tau * 25) : 0;
    if (k === "dad") {
      if (tau < T_BELT + 0.3) fo.seatbelt = tau < T_BELT ? 1 : 1 - clamp01((tau - T_BELT) / 0.3);
      // the phone in his hand: dialling in front of the chest, then at the ear
      if (hasTag(s, "phone") && tau > 14.5) fo.prop = ["phone", tau < 16.9 ? 1 : 0.1];
      // seatbelt: hand to the buckle, then to the window switch on the door
      if (hasTag(s, "belt")) {
        if (tau > T_BELT - 0.6 && tau < T_BELT + 0.35) fo.reach = [262, 880];
      }
      // the window breaker: held low, raised on "break it", one hard strike
      if (hasTag(s, "tool") && !hasTag(s, "crack") && tau > T_WIN - 0.45 && tau < T_WIN + 1.2) fo.reach = [470, 820]; // finger on the window switch
      if (hasTag(s, "tool") && (hasTag(s, "crack") || tau > T_WIN + 1.2)) {
        const T0 = hasTag(s, "crack") ? T_CRACK : T_SMASH;
        const kk = tau < T0 - 1.5 ? 0.95 - 0.95 * smooth((tau - (T0 - 2.1)) / 0.4) : tau < T0 - 0.1 ? 0 : tau < T0 ? (tau - (T0 - 0.1)) / 0.1 * 0.72 : 0.72 + 0.05 * smooth((tau - T0) / 0.3);
        fo.prop = ["breaker", kk];
      }
      // shove: side view, shoulder into the driver door
      const pushing = (hasTag(s, "push") && tau >= 22.3 && tau < 24.7) || (hasTag(s, "push2") && lt < 1.9);
      if (pushing) {
        const push = hasTag(s, "push2") ? Math.max(0, Math.sin(lt * 6)) * (1 - 0.4 * lt / 1.9) : Math.max(0, Math.sin((tau - 22.3) * 7));
        const Wp = carWorld(p, [l[0] + 0.28, l[1], l[2] - 0.3]);
        out.places.push(person(cam, WHO[k], Wp[0], Wp[1] + wob, Wp[2], fo, sc.s * 0.82, { so: { mode: "push", pose: q(push, 20), expr: "pained", blink: 0 }, mirror: outSign(p, cam) > 0 }));
        continue;
      }
    }
    const W = carWorld(p, l);
    const pl = person(cam, WHO[k], W[0], W[1] + wob, W[2], fo, sc.s * (roll ? 1 : facePop(tau)));
    if (roll) pl.roll = roll;
    if (k === "dad" && hasTag(s, "tool") && !hasTag(s, "crack")) pl.mirror = true;
    out.places.push(pl);
  }
  // a couple of sweat drops on Dave when he is nervous (not when the camera is close)
  if (s.place === "inside" && tau < T_DAD) {
    const head = carWorld(p, [SEAT_CARD.dad.l[0], 1.2, SEAT_CARD.dad.l[2] + 0.04]);
    const far = Math.hypot(cam.pos.x - head[0], cam.pos.y - head[1], cam.pos.z - head[2]) > 0.75;
    const R = cam.right, face = dadExpr(tau);
    if (far && (face === "nervous" || face === "pained")) for (let i = 0; i < 2; i++) {
      const ph = ((tau * 1.6 + i * 0.5) % 1), dir = i ? 1 : -1, d = dir * (0.15 + 0.16 * ph);
      card(out, `sweat${i}`, 100, 140, fxSweat, [head[0] + R.x * d, head[1] + 0.12 + 0.12 * ph - 0.25 * ph * ph, head[2] + R.z * d], 0.06, 0.085, dir * 0.4);
    }
  }
  // the side window bursts into little cubes at the corner hit (water level is the same inside and out: no gush)
  if (tau >= T_SMASH && tau < T_SMASH + 0.8) {
    const v = tau - T_SMASH, u = v / 0.3;
    if (u < 1) card(out, `bigburst${q(u, 30)}`, 500, 500, (pp) => fxBurst(pp, q(u, 30), "#e8fbff", 10), carWorld(p, [-0.9, 1.06, -0.34]), 0.36, 0.36);
    for (let i = 0; i < 12; i++) {
      const d: V3 = [-(0.3 + 0.8 * hh(i, 1)), 0.5 * (hh(i, 2) - 0.2), 0.7 * (hh(i, 3) - 0.5)];
      const sz = 0.03 + 0.025 * hh(i, 4);
      card(out, `cube${i % 3}`, 100, 100, (pp) => fxCube(pp, i % 3), carWorld(p, [-0.9 + d[0] * v, 1.06 + 0.12 * (hh(i, 5) - 0.5) + d[1] * v - 1.2 * v * v, -0.34 + 0.16 * (hh(i, 6) - 0.5) + d[2] * v]), sz, sz, i + v * 9);
    }
  }
};

/** bubbles rising from a world point (underwater shots) */
const bubbles = (out: Stage, t: number, at: V3, n: number, spread = 0.6, top = 0) => {
  for (let i = 0; i < n; i++) {
    const u = ((t * (0.35 + 0.2 * hh(i, 4)) + hh(i, 5)) % 1);
    const y = at[1] + u * 3.2;
    if (y > top - 0.05) continue;
    const s = 0.04 + 0.07 * hh(i, 6);
    card(out, "bubble", 100, 100, fxBubble, [at[0] + (hh(i, 7) - 0.5) * spread + 0.05 * Math.sin(t * 3 + i), y, at[2] + (hh(i, 8) - 0.5) * spread], s, s, 0, true);
  }
};
const rays = (out: Stage, cam: CamInfo, t: number, c: V3) => {
  for (let i = 0; i < 6; i++) {
    const x = c[0] + (i - 2.5) * 1.6 + 0.3 * Math.sin(t * 0.7 + i), z = c[2] + 1.5 + (i % 2) * 2;
    card(out, "ray", 128, 512, fxRay, [x, -2.6, z], 1.3, 5.4, 0.18 + 0.04 * Math.sin(t + i), true);
  }
};

const swimmer = (out: Stage, cam: CamInfo, t: number, k: keyof typeof WHO, x: number, z: number, sc: number, expr: Expr, wave?: number) => {
  const bob = 0.04 * Math.sin(t * 3.2 + sc * 9);
  out.places.push(person(cam, WHO[k], x, -0.5 * sc + bob, z, { mode: "sit", expr, tilt: 5 * Math.sin(t * 5 + sc * 10), blink: lidAt(t, WHO[k].i), wave }, sc));
  const u = ((t * 0.8 + sc) % 1);
  out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (pp) => fxRing(pp, q(u, 30)), x, y: 0.03, z, w: 0.9 + 0.7 * u, h: 0.9 + 0.7 * u, flat: true });
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t), lt = t - s.a / FPS;
  LNAME = s.light;
  if (cam.sun) SUNV = cam.sun.clone().normalize();
  const p = carPose(physOf(s, t));
  const carShot = s.place !== "site" && s.place !== "shore" && !hasTag(s, "nocar");
  if (carShot && tau < T_DAD + 1) inCar(s, t, tau, p, cam, out);
  // hitting the water
  if (tau >= T_HIT && tau < T_HIT + 1.3) {
    const u = (tau - T_HIT) / 1.3;
    for (const [lx, lz, sc] of [[-1.3, 1.2, 0.85], [1.3, 1.0, 0.8], [0, 2.4, 0.95]] as const) {
      const w = carWorld(p, [lx, 0, lz]);
      card(out, `splash${q(u, 30)}`, 800, 800, (pp) => fxSplash(pp, q(u, 30)), [w[0], 1.6 * sc, w[2]], 4.5 * sc, 4.5 * sc);
    }
  }
  // two soft rings round the floating car
  if (s.place === "dock" && carShot && tau > T_HIT + 0.5 && tau < 51) {
    for (let i = 0; i < 2; i++) {
      const u = ((t * 0.35 + i / 2) % 1);
      out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (pp) => fxRing(pp, q(u, 30)), x: p.x, y: 0.02, z: p.z, w: 5 + 3 * u, h: 7 + 3 * u, flat: true });
    }
  }
  // "about a minute": one clean stopwatch above the floating car (kept inside the frame)
  if (hasTag(s, "watch")) {
    const u = clamp01((tau - 17.6) / 1.3) * 0.92, pop = Math.min(1, lt / 0.2);
    card(out, `watch${q(u, 40)}`, 400, 460, (pp) => fxStopwatch(pp, q(u, 40)), [p.x, p.y + 3.15, p.z], 1.35 * pop, 1.55 * pop);
  }
  // the water pushing on the door: a few clean arrows, then the elephant leaning on it (the arrows go)
  if (hasTag(s, "pressure") && lt < 1.96) {
    const door = carWorld(p, [-0.95, 0.55, -0.1]);
    const fwd = tmp.set(door[0] - cam.pos.x, 0, door[2] - cam.pos.z).normalize();
    const n = Math.min(6, Math.max(0, Math.floor((lt - 0.2) * 5)));
    for (let i = 0; i < n; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3, R = 1.05 + 0.06 * Math.sin(t * 6 + i);
      const at: V3 = [door[0] + cam.right.x * Math.cos(ang) * R * 1.1 - fwd.x * 0.4, door[1] + Math.sin(ang) * R * 0.42, door[2] + cam.right.z * Math.cos(ang) * R * 1.1 - fwd.z * 0.4];
      card(out, "arrowB", 400, 200, (pp) => fxArrow(pp), at, 0.5, 0.25, ang + Math.PI);
    }
  }
  if ((hasTag(s, "elephant") && lt >= 1.96) || hasTag(s, "elephant2")) {
    const at = carWorld(p, hasTag(s, "elephant2") ? [-1.75, 0.85, 0.05] : [-1.95, 0.15, -0.2]), pop = hasTag(s, "elephant2") ? 0.85 : Math.min(1, (lt - 1.96) / 0.15);
    const strain = 0.5 + 0.5 * Math.sin(t * 6);
    card(out, `ele${lidAt(t, 9) > 0.5 ? 1 : 0}${q(strain, 6)}`, 900, 800, (pp) => fxElephant(pp, lidAt(t, 9), q(strain, 6)), at, 1.8 * pop, 1.6 * pop, 0);
  }
  if (s.place === "under" && carShot) bubbles(out, t, carWorld(p, [-1.1, 0.1, 0.3]), 6, 1.2, 0);
  // the gag: Dave throws his shoulder into an elephant on the bank; it doesn't budge, he gives up
  if (hasTag(s, "gag")) {
    const ex = 3.55, dx = 4.95, z = -2.0;
    card(out, `ele${lidAt(t, 9) > 0.5 ? 1 : 0}0`, 900, 800, (pp) => fxElephant(pp, lidAt(t, 9), 0), [ex, BANK + 1.25, z], 2.8, 2.5, 0);
    blob(out, ex, BANK, z, 2.2);
    if (lt < 2.0) {
      const push = Math.max(0, Math.sin(lt * 6)) * (1 - 0.3 * lt / 2);
      out.places.push(person(cam, WHO.dad, dx - 0.1 * push, BANK, z + 0.05, { mode: "stand" }, 1, { so: { mode: "push", pose: q(push, 20), expr: "pained", blink: 0 }, mirror: true }));
    } else out.places.push(person(cam, WHO.dad, dx + 0.15, BANK, z + 0.05, { mode: "stand", expr: "dazed", blink: lidAt(t, 1), tilt: -6 }, 1));
    blob(out, dx, BANK, z + 0.05);
  }
  // out of the window and into the water: the swimmers paddle clear; the oldest reaches back for the little one
  if (hasTag(s, "exit")) {
    const win = carWorld(p, [-1.25, 1.05, 0.05]);
    const kids: [keyof typeof WHO, number, number][] = [["kid1", T_KID1, 0.8], ["kid2", T_KID2, 0.72], ["dad", T_DAD, 0.85]];
    for (const [k, t0, sc] of kids) {
      const v = tau - t0 - 0.9;
      if (v < 0) continue;
      const x = win[0] - 0.75 - 0.15 * Math.min(v, 3) - (k === "kid2" ? 0.2 : 0), z = win[2] + (k === "kid1" ? -0.2 : k === "kid2" ? -0.7 : 0.1) - 0.35 * Math.min(v, 4);
      const help = k === "kid1" && tau > T_KID2 - 0.4 && tau < T_KID2 + 1.6 ? q(Math.sin(t * 6), 10) : undefined;
      swimmer(out, cam, t, k, x, z, sc, k === "dad" ? "stern" : v < 1.0 ? "shock" : "nervous", help);
      if (v < 0.5) { const u = v / 0.5; card(out, `splash${q(u, 30)}`, 800, 800, (pp) => fxSplash(pp, q(u, 30)), [x, 0.35, z], 1.0, 1.0); }
    }
  }
  // swim up toward the light
  if (hasTag(s, "swimup")) {
    const u = (lt + 0.25) / 1.4;
    ([["kid1", -2.3, 0.8, 0.2], ["kid2", -1.7, 0.72, 0.55], ["dad", -1.0, 0.85, 0.0]] as const).forEach(([k, x, sc, lag], i) => {
      const y = Math.min(-0.9 * sc, -3.2 + 1.6 * (u - lag * 0.5) + 0.3 * i);
      out.places.push(person(cam, WHO[k], x, y, 16.4 + 0.3 * i, { mode: "fall", expr: k === "dad" ? "stern" : "nervous", tilt: 8 * Math.sin(t * 7 + i), blink: lidAt(t, WHO[k].i) }, sc));
      bubbles(out, t + i, [x, y + 1.2 * sc, 16.4 + 0.3 * i], 4, 0.4, 0);
    });
  }
  // the researcher on the test barge, four badges on "four words"
  if (s.place === "site") {
    const px = SITE[0] - 1.6, pz = SITE[2] - 1.4, py = 0.7;
    out.places.push(person(cam, { i: 7, o: PROF, okey: "prof" }, px, py, pz, { mode: "stand", expr: tau > 60.3 ? "smile" : "neutral", blink: lidAt(t, 7), facing: 0 }));
    blob(out, px, py, pz);
    const fw = tmp.set(cam.pos.x - px, 0, cam.pos.z - pz).normalize();
    card(out, "clip", 240, 320, fxClipboard, [px + cam.right.x * 0.28 + fw.x * 0.15, py + 1.05, pz + cam.right.z * 0.28 + fw.z * 0.15], 0.3, 0.4, 0.15);
    for (let k = 0; k < 4; k++) {
      const t0 = 60.35 + k * 0.22, u = clamp01((tau - t0) / 0.18);
      if (u <= 0) continue;
      const pop = u < 1 ? 1.25 * u : 1;
      card(out, `icon${k}`, 300, 300, (pp) => fxIcon(pp, k), [px + cam.right.x * (k % 2 ? 0.34 : -0.34) + fw.x * 0.2, py + 2.6 - 0.58 * (k >> 1), pz + cam.right.z * (k % 2 ? 0.34 : -0.34) + fw.z * 0.2], 0.55 * pop, 0.55 * pop);
    }
  }
  // the shore: everyone safe on the bank, dad making the call
  if (s.place === "shore") {
    const cta = tau > 64.55;
    const fam: [keyof typeof WHO, number, number, number][] = [["dad", 4.2, -2.2, 1], ["kid1", cta ? 3.45 : 3.25, -1.9, 0.8], ["kid2", cta ? 4.9 : 5.1, -1.8, 0.72]];
    for (const [k, x, z, sc] of fam) {
      out.places.push(person(cam, WHO[k], x, BANK, z, { mode: "stand", expr: k === "dad" ? (tau >= 63.74 && tau < 64.55 ? "neutral" : "relief") : k === "kid1" ? "smile" : "relief_open", blink: lidAt(t, WHO[k].i), wave: (k === "kid2" && tau > 62.6) || tau > 64.6 ? q(Math.sin(t * 9 + WHO[k].i), 20) : undefined }, sc));
      blob(out, x, BANK, z, sc);
      for (let i = 0; i < 2; i++) {
        const u = ((t * 1.3 + hh(i, WHO[k].i)) % 1);
        card(out, "drip", 80, 120, fxDrip, [x + (hh(i, 3 + WHO[k].i) - 0.5) * 0.4 * sc, BANK + (1.1 - 0.9 * u) * sc, z + 0.05], 0.04, 0.06, 0);
      }
    }
    const head: V3 = [4.2, BANK + 1.36, -2.2];
    const fwd = tmp.set(cam.pos.x - head[0], 0, cam.pos.z - head[2]).normalize();
    if (tau < 64.6) card(out, "phone1", 200, 360, (pp) => fxPhone(pp, 1), [head[0] - cam.right.x * 0.22 + fwd.x * 0.05, head[1] - 0.02, head[2] - cam.right.z * 0.22 + fwd.z * 0.05], 0.09, 0.16, 0.25);
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.6 + i / 3) % 1);
      out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (pp) => fxRing(pp, q(u, 30)), x: 0.2, y: 0.02, z: 18.5, w: 2 + 3 * u, h: 2 + 3 * u, flat: true });
    }
  }
  // the car is gone: rings and bubbles where it went down, the family swimming for the dock
  if (hasTag(s, "gone")) {
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.55 + i / 4) % 1);
      out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (pp) => fxRing(pp, q(u, 30)), x: 0.2, y: 0.02, z: 18.2, w: 1.5 + 4 * u, h: 1.5 + 4 * u, flat: true });
    }
    for (let i = 0; i < 8; i++) { const u = ((t * 1.1 + hh(i, 2)) % 1); const sz = 0.12 + 0.1 * hh(i, 3);
      card(out, "bubble", 100, 100, fxBubble, [0.2 + (hh(i, 4) - 0.5) * 1.6, 0.04 + 0.12 * Math.sin(u * Math.PI), 18.2 + (hh(i, 5) - 0.5) * 1.6], sz * (1 - u * 0.5), sz * (1 - u * 0.5), 0, true); }
    ([["kid1", -2.3, 0.8], ["kid2", -1.5, 0.72], ["dad", -0.7, 0.85]] as const).forEach(([k, x, sc], i) => {
      const z = 13.6 - 0.35 * (tau - 56) - 0.5 * i, bob = 0.04 * Math.sin(t * 3 + i);
      out.places.push(person(cam, WHO[k], x, -0.45 * sc + bob, z, { mode: "sit", expr: k === "dad" ? "relief_open" : "relief", blink: lidAt(t, WHO[k].i) }, sc));
      const u = ((t * 0.7 + i * 0.3) % 1);
      out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (pp) => fxRing(pp, q(u, 30)), x, y: 0.03, z, w: 1.2 + 0.8 * u, h: 1.2 + 0.8 * u, flat: true });
    });
  }
  return out;
};
void [fxMiniCar, fxHammer, fxShard, fxGush, fxShock, fxVein, fxHandTool, fxTarget, fxRedX, fxBuckle, rays, T_BREAK, T_ROLL, T_WIN, T_BELT, smooth];
export { cabinWater };
