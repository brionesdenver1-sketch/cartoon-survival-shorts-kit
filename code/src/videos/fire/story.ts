// "Survive the Car, Part 4: Car Fire" in the v8.3 lake pipeline (flat cards in a 3D toon world, natural-speed VO).
// World: a straight highway along x. Traffic in Dave's direction drives toward +x in three lanes (z -3.6, 0, 3.6);
// the shoulder is on the -z side (z -5.4 .. -8.8), a guardrail at z = -9, a grass verge behind it. A median and the
// opposite carriageway lie on the +z side. Car local frame = the lake car's: x passenger side, y up, z forward;
// nose toward +x means the passenger side faces -z, i.e. the shoulder and the guardrail.
export const FPS = 30;
export const NAT_TOTAL = 1968; // 65.6 s (VO ends 65.2)
export const CTA_AT = 60.06;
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
export const LANE = -3.6;
export const PARK: V3 = [0, 0, -7.0];
export const RAIL_Z = -9.0;
export const FAM_X = -32.6;
export const SIGN_X = -125;
export const TRUCK_X = -17;

// ---------------- story beats (natural VO seconds) ----------------
export const T_SMOKE = 10.68, T_PULL = 21.45, T_STOP = 23.45, T_KID1 = 24.07, T_KID2 = 24.45, T_DAD = 25.0;
export const T_DONT = 30.74, T_HOOD = 34.5, T_JUMP = 36.43, T_WALK = 38.13, T_FAR = 39.95, T_POP = 43.35, T_RAIL = 45.84, T_CALL = 47.09;
export const T_TRUCK = 48.8, T_SPRAY = 51.5, T_OUT = 57.6;
export const SPEED = 24;
export type CarPose = { x: number; y: number; z: number; pitch: number; roll: number; yaw: number };
const YAW0 = Math.PI / 2;

/** Dave's car: highway at speed, signal and pull onto the shoulder, then parked */
export const carPose = (tau: number): CarPose => {
  if (tau < T_PULL) {
    const x = -24 - SPEED * (T_PULL - tau);
    return { x, y: 0.012 * Math.sin(tau * 13), z: LANE, pitch: 0.004 * Math.sin(tau * 7), roll: 0.006 * Math.sin(tau * 5.3), yaw: YAW0 };
  }
  if (tau < T_STOP) {
    const u = (tau - T_PULL) / (T_STOP - T_PULL);
    const x = -24 + 48 * (u - u * u / 2);
    const k = smooth((u - 0.08) / 0.75), z = LANE + (PARK[2] - LANE) * k;
    const dk = (smooth((u - 0.08 + 0.01) / 0.75) - smooth((u - 0.08 - 0.01) / 0.75)) / 0.02; // dk/du
    const dx = 48 * (1 - u), dz = (PARK[2] - LANE) * dk;
    const yaw = Math.atan2(dx, dz + 1e-6) * 0.7 + YAW0 * 0.3;
    return { x, y: 0, z, pitch: u > 0.85 ? -0.012 * Math.sin((u - 0.85) / 0.15 * Math.PI) : 0, roll: 0, yaw };
  }
  return { x: PARK[0], y: 0, z: PARK[2], pitch: 0, roll: 0, yaw: YAW0 };
};
/** smoke and flame strength through the story */
export const smokeK = (tau: number) => lin([[T_SMOKE, 0], [12.7, 0.25], [17.2, 0.42], [21.4, 0.6], [27, 0.7], [31, 0.8], [40, 1], [T_SPRAY, 1], [T_OUT, 0.45], [66, 0.32]], tau);
export const flameK = (tau: number) => lin([[17.4, 0], [19, 0.12], [26.5, 0.18], [27.7, 0.25], [31.3, 0.32], [38, 0.55], [42.4, 0.8], [46, 1], [T_SPRAY, 1], [55.5, 0.3], [T_OUT, 0]], tau);
export const charK = (tau: number) => lin([[36, 0], [50, 0.7], [58, 0.85]], tau);
/** doors: rear passenger door opens for the kids, front passenger door for Dave; hood only in the what-if */
export const doorRear = (tau: number) => 1.05 * smooth((tau - (T_KID1 - 0.35)) / 0.35);
export const doorFront = (tau: number) => 1.0 * smooth((tau - (T_DAD - 0.35)) / 0.35);
export const hoodOpen = (tau: number) => 0.85 * smooth((tau - T_HOOD) / 0.45);
/** the fire truck: arrives along the shoulder and parks behind the car */
export const truckX = (tau: number) => tau < T_TRUCK ? -400 : tau > 50.9 ? TRUCK_X : TRUCK_X - 103 * (1 - smooth((tau - T_TRUCK) / 2.1)) ** 1.4;

/** local car point -> world */
export const carWorld = (p: CarPose, l: V3): V3 => {
  const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), cr = Math.cos(p.roll), sr = Math.sin(p.roll), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
  let [x, y, z] = l;
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [p.x + x, p.y + y, p.z + z];
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Place = "road" | "inside";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; tau: (t: number) => number; tags: string[]; dis: number; dof?: number;
  phys?: (t: number) => number };
const S = (x: number) => Math.round(x * FPS);
const tm = (t0: number, tau0: number, r = 1) => (t: number) => tau0 + (t - t0) * r;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: S(2.2), light: "day", place: "road", tau: tm(0, 47.3, 0.4), tags: [], dis: 0 },                       // hook: the car burning on the shoulder
  { id: 2, a: S(2.2), b: S(4.38), light: "day", place: "road", tau: tm(2.2, 48.2, 0.4), tags: [], dis: 6, dof: 3 },        // the hood: the one thing you must not open
  { id: 3, a: S(4.38), b: S(7.08), light: "day", place: "road", tau: tm(4.38, 4.38), tags: ["drive"], dis: 8 },           // Dave's back. Highway. Seventy.
  { id: 4, a: S(7.08), b: S(8.9), light: "day", place: "inside", tau: tm(7.08, 7.08), tags: ["drive"], dis: 6, dof: 4 },    // a birthday cake on the passenger seat
  { id: 5, a: S(8.9), b: S(10.64), light: "day", place: "inside", tau: tm(8.9, 8.9), tags: ["drive"], dis: 6, dof: 3 },     // a smell like hot plastic
  { id: 6, a: S(10.64), b: S(12.93), light: "day", place: "road", tau: tm(10.64, 10.64), tags: ["drive"], dis: 6 },        // thin gray smoke from the front
  { id: 7, a: S(12.93), b: S(14.18), light: "day", place: "inside", tau: tm(12.93, 12.93), tags: ["drive"], dis: 6, dof: 3 }, // Dave thinks it's just steam
  { id: 8, a: S(14.18), b: S(15.97), light: "day", place: "road", tau: tm(14.18, 14.18), tags: ["drive"], dis: 6 },        // the exit is two miles away
  { id: 9, a: S(15.97), b: S(18.13), light: "day", place: "road", tau: tm(15.97, 15.97), tags: ["drive"], dis: 6 },        // so he keeps driving. Bad idea.
  { id: 10, a: S(18.13), b: S(21.45), light: "day", place: "road", tau: tm(18.13, 18.13), tags: ["drive"], dis: 6 },       // blowing air straight into that fire
  { id: 11, a: S(21.45), b: S(23.55), light: "day", place: "road", tau: tm(21.45, 21.45), tags: [], dis: 6 },              // signal, pull over, engine off
  { id: 12, a: S(23.55), b: S(25.7), light: "day", place: "road", tau: tm(23.55, 23.55), tags: [], dis: 6 },               // everyone out, kids first
  { id: 13, a: S(25.7), b: S(27.65), light: "day", place: "inside", tau: tm(25.7, 25.7), tags: ["nocast"], dis: 6, dof: 3 }, // leave the bag, the laptop, the cake
  { id: 14, a: S(27.65), b: S(31.27), light: "day", place: "road", tau: tm(27.65, 27.65), tags: [], dis: 6 },              // gut says pop the hood ... Don't.
  { id: 15, a: S(31.27), b: S(33.96), light: "day", place: "road", tau: tm(31.27, 31.27), tags: ["nocast"], dis: 6, dof: 3 }, // under there it's starving for air
  { id: 16, a: S(33.96), b: S(36.41), light: "day", place: "road", tau: tm(33.96, 33.96), tags: ["whatif", "nocast"], dis: 8 }, // open the hood: a fresh gust
  { id: 17, a: S(36.41), b: S(38.13), light: "day", place: "road", tau: tm(36.41, 36.41), tags: ["whatif", "nocast"], dis: 6 }, // it can jump right at your face
  { id: 18, a: S(38.13), b: S(39.95), light: "day", place: "road", tau: tm(38.13, 38.13), tags: [], dis: 8 },              // so walk away. Not ten feet.
  { id: 19, a: S(39.95), b: S(42.43), light: "day", place: "road", tau: tm(39.95, 39.95), tags: [], dis: 8 },              // a hundred: a basketball court
  { id: 20, a: S(42.43), b: S(44.72), light: "day", place: "road", tau: tm(42.43, 42.43), tags: [], dis: 6 },              // tires and struts can burst
  { id: 21, a: S(44.72), b: S(47.07), light: "day", place: "road", tau: tm(44.72, 44.72), tags: [], dis: 6 },              // clear of traffic, behind the guardrail
  { id: 22, a: S(47.07), b: S(48.8), light: "day", place: "road", tau: tm(47.07, 47.07), tags: [], dis: 6 },               // then call 911
  { id: 23, a: S(48.8), b: S(51.06), light: "day", place: "road", tau: tm(48.8, 48.8), tags: [], dis: 6 },                 // whatever is inside stays inside
  { id: 24, a: S(51.06), b: S(52.72), light: "day", place: "road", tau: tm(51.06, 51.06), tags: [], dis: 6 },              // firefighters
  { id: 25, a: S(52.72), b: S(54.45), light: "day", place: "road", tau: tm(52.72, 52.72), tags: [], dis: 6 },              // never go back to a burning car
  { id: 26, a: S(54.45), b: S(56.4), light: "day", place: "road", tau: tm(54.45, 54.45), tags: [], dis: 6, dof: 2 },       // not for the bag, not for the laptop
  { id: 27, a: S(56.4), b: S(57.72), light: "day", place: "road", tau: tm(56.4, 56.4), tags: [], dis: 6 },                 // not even for the cake
  { id: 28, a: S(57.72), b: S(59.3), light: "day", place: "inside", tau: tm(57.72, 57.72), tags: ["nocast"], dis: 6, dof: 4 }, // the cake did not make it
  { id: 29, a: S(59.3), b: NAT_TOTAL + 2, light: "day", place: "road", tau: tm(59.3, 59.3), tags: ["cta"], dis: 8 },       // Dave did. + CTA
];
export const hasTag = (s: ShotDef, k: string) => s.tags.includes(k);
export const physOf = (s: ShotDef, t: number) => (s.phys ? s.phys(t) : s.tau(t));
export const poseOf = (s: ShotDef, t: number) => carPose(physOf(s, t));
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
const poseAtF = (id: number, f: number) => poseOf(SHOTS[id - 1], T(f));
const onCar = (id: number, f: number, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const p = poseAtF(id, f);
  return dolly(carWorld(p, pos), carWorld(p, look), k, rest);
};
const follow = (id: number, f: number, pos: V3, off: V3, k = 1, rest: Partial<Cam> = {}): Shot => {
  const p = poseAtF(id, f);
  return dolly(pos, [p.x + off[0], p.y + off[1], p.z + off[2]], k, rest);
};
/** a camera travelling with the moving car (world offsets from the car), drifting by drift m/s along x */
const chase = (id: number, f: number, off: V3, look: V3, drift: number, k = 1, rest: Partial<Cam> = {}): Shot => {
  const p = poseAtF(id, f), lt = T(f) - SHOTS[id - 1].a / FPS;
  return dolly([p.x + off[0] + drift * lt, off[1], p.z + off[2]], [p.x + look[0], look[1], p.z + look[2]], k, rest);
};
const CAMS: Record<number, Key[]> = {
  // 1 hook: from the verge behind the guardrail, the car burning on the shoulder
  1: [{ f: 0, s: (f) => dolly([8.2, 1.7, -15.8], [0.4, 1.0, -7.0], pushK(f, 0, 0.0018), { fov: 44, roll: 0.02 }) }],
  // 2 the closed hood, flames at the seams
  2: [{ f: S(2.2), s: (f) => dolly([5.9, 1.65, -10.6], [1.5, 0.9, -7.0], pushK(f, S(2.2), 0.0022, 0.005, 20), { fov: 42 }) }],
  // 3 the highway: alongside from the median, the car overtaking the camera
  3: [{ f: S(4.38), s: (f) => chase(3, f, [7.5, 2.3, 9.0], [0.6, 0.9, 0], -2.4, pushK(f, S(4.38), 0.0012), { fov: 42, roll: -0.015 }) }],
  // 4 the cake: outside the passenger window, travelling with the car
  4: [{ f: S(7.08), s: (f) => onCar(4, f, [1.6, 1.95, -0.3], [0.3, 0.66, -0.25], pushK(f, S(7.08), 0.0018, 0.004, 16), { fov: 42, roll: 0.015 }) }],
  // 5 hot plastic: ahead of the car, through the windscreen: the whole family
  5: [{ f: S(8.9), s: (f) => onCar(5, f, [0.15, 1.6, 4.6], [0.0, 0.92, -0.5], pushK(f, S(8.9), 0.0016), { fov: 44 }) }],
  // 6 thin grey smoke: high chase from behind
  6: [{ f: S(10.64), s: (f) => chase(6, f, [-10.5, 3.8, 4.2], [2.0, 0.8, 0], 0.8, pushK(f, S(10.64), 0.0015), { fov: 42, roll: 0.02 }) }],
  // 7 just steam: outside the passenger side, Dave shrugs, smoke drifting over the hood
  7: [{ f: S(12.93), s: (f) => onCar(7, f, [2.6, 1.6, 1.15], [-0.3, 0.98, 0.15], pushK(f, S(12.93), 0.002), { fov: 46, roll: -0.015 }) }],
  // 8 exit two miles: behind the car, the green sign ahead
  8: [{ f: S(14.18), s: (f) => chase(8, f, [-11, 2.9, 0.4], [30, 2.8, -6.0], 0, pushK(f, S(14.18), 0.0012), { fov: 48 }) }],
  // 9 keeps driving: high wide, the smoke trail thickening
  9: [{ f: S(15.97), s: (f) => chase(9, f, [-13, 10.5, 11.5], [5, 0, 0], 1.5, pushK(f, S(15.97), 0.0014), { fov: 40 }) }],
  // 10 blowing air into it: low beside the hood (driver side), the smoke streaming back over the glass
  10: [{ f: S(18.13), s: (f) => onCar(10, f, [-3.7, 1.85, 3.5], [0.0, 0.95, 0.5], pushK(f, S(18.13), 0.0018), { fov: 46, roll: 0.02 }) }],
  // 11 signal, pull over: behind, from the verge, the blinker flashing as it moves to the shoulder
  11: [{ f: S(21.45), s: (f) => follow(11, f, [-38, 2.6, -11.0], [0, 0.7, 0], pushK(f, S(21.45), 0.0014), { fov: 38 }) }],
  // 12 everyone out: ahead of the car, behind the rail, the kids out of the back door, then Dave
  12: [{ f: S(23.55), s: (f) => dolly([8.6, 1.9, -12.4], [-1.2, 0.8, -7.9], pushK(f, S(23.55), 0.0014), { fov: 44 }) }],
  // 13 leave it all: through the open doors, the bag, the laptop, the cake
  13: [{ f: S(25.7), s: (f) => dolly([-0.6, 1.45, -9.6], [-0.6, 0.62, -7.0], pushK(f, S(25.7), 0.0016, 0.005, 14), { fov: 50 }) }],
  // 14 pop the hood? Don't: Dave at the front corner reaching for the hood
  14: [{ f: S(27.65), s: (f) => dolly([6.4, 1.8, -13.8], [2.0, 1.0, -7.9], pushK(f, S(27.65), 0.0014, 0.006, 18), { fov: 42 }) }],
  // 15 starving for air: low at the grille, flames behind the slats
  15: [{ f: S(31.27), s: (f) => dolly([5.5, 0.85, -7.9], [2.0, 0.62, -7.0], pushK(f, S(31.27), 0.002), { fov: 42, roll: -0.02 }) }],
  // 16 open it: side wide, the hood lifts and the fire leaps up
  16: [{ f: S(33.96), s: (f) => dolly([2.8, 2.1, -15.2], [1.0, 1.1, -7.0], pushK(f, S(33.96), 0.0014), { fov: 46 }) }],
  // 17 at your face: standing at the open hood, face height
  17: [{ f: S(36.41), s: (f) => dolly([4.4, 1.65, -9.4], [1.4, 1.15, -7.0], pushK(f, S(36.41), 0.002), { fov: 52 }) }],
  // 18 walk away: behind the rail, the family walking toward us, the car behind them
  18: [{ f: S(38.13), s: (f) => dolly([-10.5, 1.75, -14.6], [-2.8, 0.95, -8.4], pushK(f, S(38.13), 0.0014), { fov: 44 }) }],
  // 19 a hundred feet: behind the family, looking back along the shoulder to the car
  19: [{ f: S(39.95), s: (f) => dolly([-43.5, 4.2, -8.9], [-6, 0.4, -7.2], pushK(f, S(39.95), 0.0014), { fov: 42 }) }],
  // 20 tires can burst: the front wheel in the fire
  20: [{ f: S(42.43), s: (f) => dolly([4.6, 1.35, -10.8], [1.4, 0.55, -7.9], pushK(f, S(42.43), 0.0016), { fov: 42 }) }],
  // 21 behind the guardrail: from the verge, traffic behind them
  21: [{ f: S(44.72), s: (f) => dolly([-36.8, 1.6, -16.0], [-32.4, 0.85, -7.6], pushK(f, S(44.72), 0.0014), { fov: 46 }) }],
  // 22 call 911: Dave on the phone, the smoking car far behind
  22: [{ f: S(47.07), s: (f) => dolly([-39.0, 1.5, -12.4], [-32.4, 1.0, -10.0], pushK(f, S(47.07), 0.0016), { fov: 42, roll: 0.015 }) }],
  // 23 stays inside: the open door, the cake and the bag; the fire truck arriving behind
  23: [{ f: S(48.8), s: (f) => dolly([5.6, 1.75, -12.3], [-0.6, 0.85, -7.6], pushK(f, S(48.8), 0.0014), { fov: 44 }) }],
  // 24 firefighters: wide, the hose on the hood, the truck behind
  24: [{ f: S(51.06), s: (f) => dolly([10.5, 2.6, -14.2], [-3.5, 0.9, -7.5], pushK(f, S(51.06), 0.0012), { fov: 46 }) }],
  // 25 never go back: the firefighter and the family at the rail
  25: [{ f: S(52.72), s: (f) => dolly([-24.5, 1.9, -17.5], [-31.0, 1.1, -9.6], pushK(f, S(52.72), 0.0016), { fov: 46 }) }],
  // 26 not for the bag: the family, Dave glancing back at the car
  26: [{ f: S(54.45), s: (f) => dolly([-30.4, 1.5, -15.0], [-32.8, 1.0, -10.3], pushK(f, S(54.45), 0.0018), { fov: 40 }) }],
  // 27 not even for the cake: the car under the hose, steam
  27: [{ f: S(56.4), s: (f) => dolly([6.8, 2.2, -13.2], [0.4, 0.8, -7.4], pushK(f, S(56.4), 0.0018), { fov: 42 }) }],
  // 28 the cake did not make it: on the seat, burnt
  28: [{ f: S(57.72), s: (f) => dolly([-0.4, 1.5, -9.4], [-0.35, 0.7, -7.3], pushK(f, S(57.72), 0.0022, 0.004, 16), { fov: 40 }) }],
  // 29 Dave did: the family safe behind the rail with the firefighter, the burnt car and the truck behind; the CTA plays over it
  29: [{ f: S(59.3), s: (f) => dolly([-37.4, 1.6, -15.6], [-32.4, 1.75, -10.0], pushK(f, S(59.3), 0.0012), { fov: 44 }) }],
};

export const CUTS: number[] = SHOTS.slice(1).map((s) => s.a);
export const HARD: Set<number> = new Set(SHOTS.slice(1).filter((s) => !s.dis).map((s) => s.a));
/** big story hits (VO seconds): screen shake */
export const IMPACTS: [number, number][] = [[T_POP, 0.22]];
const KICKS: [number, number][] = [[17.21, 0.5], [T_DONT, 0.6], [T_HOOD + 0.2, 0.5], [T_JUMP + 0.1, 0.7], [T_POP, 0.3]];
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
const dadEyes = (id: number) => (f: number): V3 => carWorld(poseAtF(id, f), [-0.4, 1.05, 0.08]);
export const dofAt = (f: number) => {
  const s = shotAt(f);
  const near = s.place === "inside" && !hasTag(s, "nocast");
  return { cInf: 0.5 * (s.dof ?? 0), focus: near ? dadEyes(s.id) : undefined };
};
