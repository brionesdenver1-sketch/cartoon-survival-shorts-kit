// "Survive the Car, Part 2: Flash Flood" in the v8.3 lake pipeline (flat cards in a 3D toon world, natural-speed VO).
// World: a country road along x dips through a creek valley (the valley runs along z). Ground height H(x); after the
// storm, brown flood water at y = 0 fills the dip (|x| < ~11, 1 m deep at the bottom) and flows downstream toward +z.
// Dave's house + driveway sit far up the road at x ~ -60. Pickup local frame = the lake car's: x right (passenger),
// y up (0 = underside), z forward (nose). Driving toward +x, the driver's side faces downstream (+z).
export const FPS = 30;
export const NAT_TOTAL = 2158; // 71.93 s of VO
export const CTA_AT = 66.11;
export const BANK = 0.6;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};
/** ground (and road) height across the creek valley */
export const groundH = (x: number) => BANK - 1.6 * (1 - smooth((Math.abs(x) - 4) / 12));
export const LANE = -1.7; // the right-hand lane (driving toward +x)
export const HOME_X = -58;
/** depth gauge post at the water's edge, the warning sign + barricade on the dry road before the dip */
export const POST: V3 = [-10.4, 0, -4.1];
export const SIGN: V3 = [-15.5, 0, -4.4];
export const BARRIER: V3 = [-12.2, 0, 0];
/** the tree the floating truck lodges against downstream */
export const TREE: V3 = [-4.6, 0, 19.2];
export const DUCK0: V3 = [-6.2, 0, 3.2];

// ---------------- story beats (natural VO seconds) ----------------
export const T_ROLL = 16.38, T_SIX = 17.05, T_SLIP = 20.6, T_TWELVE = 21.55, T_LIFT = 26.3, T_TWO = 29.47;
export const T_STOP = 43.93, T_TURN = 44.45, T_BELT = 48.5, T_WIN = 49.0, T_CLIMB = 50.0, T_RESCUE = 61.26, T_AWAY = 63.4;
export const SEATS = { dad: [-0.4, 0.5, -0.12] as V3 };
export type CarPose = { x: number; y: number; z: number; pitch: number; roll: number; yaw: number };
const YAW0 = Math.PI / 2; // nose toward +x

/** the pickup through the story (tau = story clock) */
export const carPose = (tau: number): CarPose => {
  if (tau < 12) return { x: HOME_X, y: groundH(HOME_X), z: -7.6, pitch: 0, roll: 0, yaw: YAW0 }; // parked at home, the day before
  if (tau < T_LIFT) {
    const x = lin([[13.61, -27], [15.7, -13.6], [T_ROLL, -12.6], [T_SIX, -10.9], [19.0, -10.3], [T_TWELVE, -9.6], [24.0, -9.2], [T_LIFT, -8.9]], tau);
    const slip = tau > T_SLIP - 0.6 ? 0.07 * smooth((tau - T_SLIP + 0.6) / 1.4) + 0.012 * Math.sin(tau * 9) * clamp01(tau - T_SLIP + 0.6) : 0;
    const lift = tau > 24.6 ? 0.12 * smooth((tau - 24.6) / 1.7) : 0;
    const zDrift = tau > T_SLIP - 0.6 ? 0.3 * smooth((tau - T_SLIP + 0.6) / 6) : 0;
    const dip = groundH(x + 1.4) - groundH(x - 1.4); // nose down into the dip
    return { x, y: groundH(x) + lift, z: LANE + zDrift, pitch: -Math.atan2(dip, 2.8) * (tau < 24.6 ? 1 : 1 - smooth((tau - 24.6) / 1.7)), roll: 0.02 * Math.sin(tau * 2.3) * clamp01(tau - T_ROLL), yaw: YAW0 + slip };
  }
  // afloat: carried downstream, slowly turning, bobbing; lodges against the tree, then (after the rescue) floats off
  const u = tau - T_LIFT;
  const bob = 0.06 * Math.sin(tau * 2.2) + 0.025 * Math.sin(tau * 3.7);
  const lodge = smooth(u / 16);
  let x = -8.9 + 4.6 * lodge, z = LANE + 0.3 + 18.4 * lodge;
  let yaw = YAW0 + 0.07 + 0.62 * smooth(u / 7) + 0.05 * Math.sin(tau * 0.8) * (1 - lodge);
  if (tau > T_AWAY) { const v = tau - T_AWAY; z += 1.6 * v * v; x += 0.5 * v; yaw += 0.12 * v; }
  return { x, y: -0.55 + 0.12 * (1 - smooth(u / 1.5)) + bob, z, pitch: 0.03 * Math.sin(tau * 1.7), roll: 0.05 * Math.sin(tau * 1.3), yaw };
};
/** the "do it right" replay: roll up to the water, stop at the edge, reverse and turn around, drive away */
export const altPose = (tau: number): CarPose => {
  const back = smooth((tau - T_TURN) / 1.7);
  let x = lin([[39.41, -32], [41.2, -17.5], [T_STOP, -13.2]], tau) - 4.8 * back, z = LANE + 3.3 * back;
  const yaw = YAW0 + Math.PI * back;
  if (tau > T_TURN + 1.7) x -= 6.5 * (tau - T_TURN - 1.7) ** 1.2;
  return { x, y: groundH(x), z, pitch: 0, roll: 0, yaw };
};
/** water level inside the cab, car-local y (floor at 0.3) */
export const cabinWater = (tau: number) => (tau < T_TWELVE - 0.5 ? 0 : lin([[T_TWELVE - 0.5, 0.25], [24, 0.33], [T_TWO, 0.42], [40, 0.48], [70, 0.5]], tau));
/** driver window glass drop in metres */
export const winDown = (tau: number) => (tau < T_WIN ? 0 : 0.42 * smooth((tau - T_WIN) / 0.9));

/** local car point -> world */
export const carWorld = (p: CarPose, l: V3): V3 => {
  const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), cr = Math.cos(p.roll), sr = Math.sin(p.roll), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
  let [x, y, z] = l;
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [p.x + x, p.y + y, p.z + z];
};
/** the small car swept past (shot 10) */
export const smallCar = (t: number): CarPose => ({ x: -9.8, y: -0.62 + 0.05 * Math.sin(t * 2.4), z: 1.2 + 2.1 * (t - 26.26), pitch: 0.03 * Math.sin(t * 2), roll: 0.08 * Math.sin(t * 1.7), yaw: 0.4 + 0.25 * (t - 26.26) });
/** the rescue boat: comes alongside the driver's side of the lodged truck, stays as the truck floats off */
export const boatAt = (tau: number): { x: number; z: number; yaw: number } => {
  const p = carPose(Math.min(tau, T_AWAY));
  const out = 2.6 * (1 - smooth((tau - 60.4) / 1.1));
  const w = carWorld(p, [-2.15 - out, 0, -0.2]);
  const v = Math.max(0, tau - T_AWAY);
  return { x: w[0], z: w[2] - 0.35 * v, yaw: p.yaw };
};
/** a boat-local point -> world (boat frame: x right, z forward) */
export const boatWorld = (tau: number, l: V3, y0 = -0.08): V3 => {
  const b = boatAt(tau), c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  return [b.x + l[0] * c + l[2] * s, y0 + l[1], b.z - l[0] * s + l[2] * c];
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "storm";
export type Place = "home" | "road" | "inside" | "under";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; tau: (t: number) => number; tags: string[]; dis: number; dof?: number;
  phys?: (t: number) => number };
const S = (x: number) => Math.round(x * FPS);
const tm = (t0: number, tau0: number, r = 1) => (t: number) => tau0 + (t - t0) * r;
const DEMO = (t: number) => 27.6 + 0.35 * (t - 46.54); // the "already drifting" demo: the truck early in its drift, near the road
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: S(3.54), light: "storm", place: "road", tau: tm(0, 29.2, 0.7), tags: ["post"], dis: 0 },                    // hook: the pickup carried off in knee-deep brown water
  { id: 2, a: S(3.54), b: S(6.79), light: "day", place: "home", tau: tm(3.54, 3.54), tags: ["nocarfx"], dis: 8 },                // the new pickup. Big. Heavy.
  { id: 3, a: S(6.79), b: S(8.57), light: "day", place: "home", tau: tm(6.79, 6.79), tags: [], dis: 6, dof: 3 },                   // "flood-proof"
  { id: 4, a: S(8.57), b: S(11.14), light: "storm", place: "road", tau: tm(8.57, 8.57), tags: ["nocar"], dis: 10 },               // a storm all night, a dip in the road
  { id: 5, a: S(11.14), b: S(13.61), light: "storm", place: "road", tau: tm(11.14, 11.14), tags: ["nocar", "post"], dis: 6 },     // brown water across it. Calm. Shallow.
  { id: 6, a: S(13.61), b: S(16.97), light: "storm", place: "road", tau: tm(13.61, 13.61), tags: [], dis: 6 },                    // a hundred puddles; he rolls in
  { id: 7, a: S(16.97), b: S(20.12), light: "storm", place: "road", tau: tm(16.97, 16.97), tags: ["post"], dis: 6 },              // six inches: water at the doors
  { id: 8, a: S(20.12), b: S(22.59), light: "storm", place: "inside", tau: tm(20.12, 20.12), tags: [], dis: 6, dof: 5 },           // tires slip. Twelve inches.
  { id: 9, a: S(22.59), b: S(26.26), light: "storm", place: "road", tau: tm(22.59, 22.59), tags: [], dis: 6 },                   // a car is mostly air: under the water, the tires barely touching
  { id: 10, a: S(26.26), b: S(29.47), light: "storm", place: "road", tau: tm(26.26, 26.26), tags: ["small"], dis: 6 },            // lifts it like a boat; a small car floats past
  { id: 11, a: S(29.47), b: S(31.89), light: "storm", place: "road", tau: tm(29.47, 29.47), tags: [], dis: 6 },                   // two feet carries off trucks
  { id: 12, a: S(31.89), b: S(34.46), light: "storm", place: "road", tau: tm(31.89, 31.89), tags: ["duck"], dis: 6, dof: 4 },     // bathtub toy
  { id: 13, a: S(34.46), b: S(39.41), light: "storm", place: "under", tau: tm(34.46, 34.46), tags: ["nocar", "torn"], dis: 10 },   // the road might not be there
  { id: 14, a: S(39.41), b: S(41.45), light: "storm", place: "road", tau: tm(39.41, 39.41), tags: ["alt"], dis: 10 },             // the fix happens before the water
  { id: 15, a: S(41.45), b: S(43.93), light: "storm", place: "road", tau: tm(41.45, 41.45), tags: ["alt", "post"], dis: 6 },     // can't see the road: don't drive on it
  { id: 16, a: S(43.93), b: S(46.54), light: "storm", place: "road", tau: tm(43.93, 43.93), tags: ["alt"], dis: 6 },              // Stop. Turn around. Find another way.
  { id: 17, a: S(46.54), b: S(47.99), light: "storm", place: "road", tau: tm(46.54, 46.54), phys: DEMO, tags: [], dis: 10 },       // already drifting? don't wait
  { id: 18, a: S(47.99), b: S(49.84), light: "storm", place: "inside", tau: tm(47.99, 47.99), phys: DEMO, tags: ["belt"], dis: 6, dof: 5 }, // seatbelt off, window down
  { id: 19, a: S(49.84), b: S(52.47), light: "storm", place: "road", tau: tm(49.84, 49.84), phys: DEMO, tags: ["climb"], dis: 6 },  // climb onto the roof; never into the current
  { id: 20, a: S(52.47), b: S(56.66), light: "storm", place: "road", tau: tm(52.47, 52.47), tags: ["nocar", "walker"], dis: 10 },  // more than half drive or walk into it
  { id: 21, a: S(56.66), b: S(59.09), light: "storm", place: "road", tau: tm(56.66, 56.66), tags: ["nocar"], dis: 6, dof: 3 },     // four words: the warning sign
  { id: 22, a: S(59.09), b: S(60.99), light: "storm", place: "road", tau: tm(59.09, 43.6), tags: ["alt"], dis: 6 },               // Turn around. Don't drown.
  { id: 23, a: S(60.99), b: S(63.21), light: "golden", place: "road", tau: tm(60.99, 60.99), tags: ["rescue"], dis: 10 },         // rescued off the roof an hour later
  { id: 24, a: S(63.21), b: S(66.11), light: "golden", place: "road", tau: tm(63.21, 63.21), tags: ["rescue"], dis: 6 },          // still flood-proof. Somewhere. Downstream.
  { id: 25, a: S(66.11), b: NAT_TOTAL + 2, light: "golden", place: "road", tau: tm(66.11, 66.11), tags: ["nocar", "cta"], dis: 8 }, // CTA: Dave on the bank in a blanket, waving
];
export const hasTag = (s: ShotDef, k: string) => s.tags.includes(k);
export const physOf = (s: ShotDef, t: number) => (s.phys ? s.phys(t) : s.tau(t));
export const poseOf = (s: ShotDef, t: number) => (hasTag(s, "alt") ? altPose(s.tau(t)) : carPose(physOf(s, t)));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  const s = shotAt(f);
  if (s.dis && s.id > 1 && f < s.a + s.dis) { const k = (f - s.a + 1) / (s.dis + 1); return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: k * k * (3 - 2 * k) }]; }
  return [{ id: s.id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const slide = (f: number, f0: number, f1: number, p0: V3, p1: V3, l0: V3, l1: V3, rest: Partial<Cam> = {}): Shot => {
  const u = clamp01((f - f0) / (f1 - f0)), e = u * (2 - u);
  const m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  return { pos: m(p0, p1), look: m(l0, l1), ...rest };
};
const poseAtF = (id: number, f: number) => poseOf(SHOTS[id - 1], T(f));
const onCar = (id: number, f: number, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const p = poseAtF(id, f);
  return dolly(carWorld(p, pos), carWorld(p, look), k, rest);
};
const slideCar = (id: number, f: number, p0: V3, p1: V3, l0: V3, l1: V3, f0: number, f1: number, rest: Partial<Cam> = {}): Shot => {
  const u = clamp01((f - f0) / (f1 - f0)), e = u * (2 - u);
  const m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  return onCar(id, f, m(p0, p1), m(l0, l1), 1, rest);
};
/** a world-fixed camera that keeps the truck framed (look follows the truck, softened) */
const follow = (id: number, f: number, pos: V3, off: V3, k = 1, rest: Partial<Cam> = {}): Shot => {
  const p = poseAtF(id, f);
  return dolly(pos, [p.x + off[0], p.y + off[1], p.z + off[2]], k, rest);
};
const CAMS: Record<number, Key[]> = {
  // 1 hook: low on the flooded road edge, the truck carried off; the depth post (knee height) in the foreground
  1: [{ f: 0, s: (f) => follow(1, f, [-15.2 + 0.01 * f, 1.6, 9.8], [0, 0.8, 0], pushK(f, 0, 0.0016), { fov: 42, roll: 0.02 }) }],
  // 2 the new pickup: 3/4 front on the driveway, Dave beside it
  2: [{ f: S(3.54), s: (f) => dolly([HOME_X + 8.4, 2.1, 1.2], [HOME_X + 0.2, 1.2, -9.0], pushK(f, S(3.54), 0.0016, 0.006, 16), { fov: 42 }) }],
  // 3 flood-proof: medium on Dave leaning on the hood
  3: [{ f: S(6.79), s: (f) => dolly([HOME_X + 5.2, 1.7, -1.6], [HOME_X + 0.9, 1.2, -7.0], pushK(f, S(6.79), 0.002), { fov: 40, roll: -0.02 }) }],
  // 4 storm: high over the road as it dips into the flooded valley
  4: [{ f: S(8.57), s: (f) => slide(f, S(8.57), S(11.14), [-36, 10.5, -16], [-31, 8.8, -13], [-2, -0.4, 3], [-2, -0.6, 3], { fov: 44 }) }],
  // 5 calm, shallow: low on the dry road, the brown water across it; the depth post at left
  5: [{ f: S(11.14), s: (f) => dolly([-18.5, 2.0, -2.8], [-5, -0.3, -0.2], pushK(f, S(11.14), 0.0018), { fov: 46, roll: -0.01 }) }],
  // 6 he rolls in: behind and above the truck, following it down to the water
  6: [{ f: S(13.61), s: (f) => follow(6, f, [-24 + 0.1 * (f - S(13.61)) / 3, 3.0, -5.2], [1.5, 0.6, 0.6], 1, { fov: 40 }) }],
  // 7 six inches: side-on from just above the water, water at the bottom of the doors, the post behind
  7: [{ f: S(16.97), s: (f) => follow(7, f, [-7.6, 1.5, 7.4], [0.0, 0.6, 0], pushK(f, S(16.97), 0.0018), { fov: 42 }) }],
  // 8 tires slip: from the passenger seat, Dave at the wheel, brown water past the window
  8: [{ f: S(20.12), s: (f) => onCar(8, f, [2.5, 1.7, -0.15], [-0.4, 0.95, 0.05], pushK(f, S(20.12), 0.0018, 0.005, 16), { fov: 44, roll: 0.02 }) }],
  // 9 mostly air: under the brown water at wheel height, the tires barely holding the road
  9: [{ f: S(22.59), s: (f) => { const p = poseAtF(9, f); return dolly([p.x - 1.2, 1.25, p.z + 12.5], [p.x + 0.3, p.y + 0.6, p.z], 1, { fov: 44, roll: 0.015 }); } }],
  // 10 lifts like a boat: wide from downstream, the small car swept past in front
  10: [{ f: S(26.26), s: (f) => follow(10, f, [-1.0, 1.4, 9.5], [0, 0.6, 0], pushK(f, S(26.26), 0.0015), { fov: 46, roll: 0.02 }) }],
  // 11 two feet carries off trucks: high wide, the truck turning in the current
  11: [{ f: S(29.47), s: (f) => follow(11, f, [-18, 7.5, -4], [0, 0.4, 0], pushK(f, S(29.47), 0.0015), { fov: 40 }) }],
  // 12 bathtub toy: a rubber duck bobbing in the foreground, the truck turning behind it
  12: [{ f: S(31.89), s: (f) => { const p = poseAtF(12, f); return dolly([p.x + 1.8, 0.55, p.z + 7.2], [p.x, 0.6, p.z], pushK(f, S(31.89), 0.002, 0.005, 20), { fov: 40 }); } }],
  // 13 the road might not be there: under the water along the road, the pavement torn out ahead
  13: [{ f: S(34.46), s: (f) => slide(f, S(34.46), S(39.41), [-6.4, -0.35, 2.4], [-3.4, -0.4, 2.2], [-0.2, -1.5, -0.4], [1.8, -1.55, -0.2], { fov: 50 }) }],
  // 14 before the water: behind the truck as it rolls toward the flooded dip
  14: [{ f: S(39.41), s: (f) => follow(14, f, [-25.5, 3.4, 12.5], [-0.6, 0.6, 0], 1, { fov: 48 }) }],
  // 15 can't see the road: from across the water, low; the road vanishes into it; the truck stops at the edge
  15: [{ f: S(41.45), s: (f) => dolly([-4.5, 0.7, -3.4], [-13.0, 1.1, -1.4], pushK(f, S(41.45), 0.0018), { fov: 40 }) }],
  // 16 stop, turn around: wide 3/4, the truck backs up and turns
  16: [{ f: S(43.93), s: (f) => dolly([-6.8, 4.2, -11.5], [-16.5, 0.9, -0.4], pushK(f, S(43.93), 0.0012), { fov: 44 }) }],
  // 17 already drifting: wide from downstream, the truck afloat
  17: [{ f: S(46.54), s: (f) => follow(17, f, [-3.0, 1.9, 9.5], [0, 0.8, 0], pushK(f, S(46.54), 0.002), { fov: 42 }) }],
  // 18 seatbelt off, window down: from the passenger seat
  18: [{ f: S(47.99), s: (f) => slideCar(18, f, [2.6, 1.75, -0.1], [2.5, 1.75, -0.15], [-0.42, 0.85, -0.06], [-0.55, 1.0, -0.12], S(47.99), S(49.84), { fov: 44, roll: 0.02 }) }],
  // 19 climb onto the roof: outside the driver's side (downstream), the current between us and him
  19: [{ f: S(49.84), s: (f) => slideCar(19, f, [-5.2, 2.0, 1.8], [-4.8, 2.1, 1.4], [-0.5, 1.2, -0.2], [-0.4, 1.45, -0.3], S(49.84), S(52.47), { fov: 42, roll: -0.02 }) }],
  // 20 drives or walks into it: the barricade at the water's edge, amber lights, a walker stops
  20: [{ f: S(52.47), s: (f) => dolly([BARRIER[0] - 8.5, 2.3, BARRIER[2] - 4.6], [BARRIER[0] - 0.6, 0.9, BARRIER[2] + 1.8], pushK(f, S(52.47), 0.0016), { fov: 44 }) }],
  // 21 four words: the warning sign, push in
  21: [{ f: S(56.66), s: (f) => dolly([SIGN[0] - 4.4, 1.9, SIGN[2] - 3.4], [SIGN[0], 1.95, SIGN[2]], pushK(f, S(56.66), 0.0022, 0.004, 24), { fov: 40 }) }],
  // 22 turn around, don't drown: the truck turns in front of the sign
  22: [{ f: S(59.09), s: (f) => dolly([SIGN[0] - 6.5, 2.4, SIGN[2] - 7.5], [SIGN[0] + 1.6, 0.9, SIGN[2] + 3.6], pushK(f, S(59.09), 0.0012), { fov: 42 }) }],
  // 23 the rescue: golden light, the boat beside the truck lodged on the tree
  23: [{ f: S(60.99), s: (f) => slideCar(23, f, [-10.5, 3.2, 2.0], [-10.0, 3.1, 1.8], [-1.7, 0.95, -0.2], [-1.8, 0.95, -0.2], S(60.99), S(63.21), { fov: 42, roll: 0.02 }) }],
  // 24 somewhere, downstream: Dave in the boat watching the truck float away
  24: [{ f: S(63.21), s: (f) => { const tau = T(f), b = boatAt(tau), p = carPose(tau); return { pos: [b.x - 4.5, 4.2, b.z - 7.5], look: [(b.x * 2 + p.x) / 3, 0.7, (b.z * 2 + p.z) / 3], fov: 46 }; } }],
  // 25 CTA: on the bank, Dave in a blanket next to the rescuer
  25: [{ f: S(66.11), s: (f) => dolly([-15.6, 1.75, 8.6], [-13.2, 1.55, 13.6], pushK(f, S(66.11), 0.0015), { fov: 46, roll: 0.02 }) }],
};

export const CUTS: number[] = SHOTS.slice(1).map((s) => s.a);
export const HARD: Set<number> = new Set(SHOTS.slice(1).filter((s) => !s.dis).map((s) => s.a));
/** big story hits (VO seconds): screen shake */
export const IMPACTS: [number, number][] = [[26.9, 0.5]];
const KICKS: [number, number][] = [[5.68, 0.5], [6.3, 0.6], [16.4, 0.4], [26.9, 0.6], [43.93, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
const dadEyes = (id: number) => (f: number): V3 => carWorld(poseAtF(id, f), [-0.4, 1.12, 0.08]);
export const dofAt = (f: number) => {
  const s = shotAt(f);
  const near = s.place === "inside";
  return { cInf: 0.5 * (s.dof ?? 0), focus: near ? dadEyes(s.id) : undefined };
};
