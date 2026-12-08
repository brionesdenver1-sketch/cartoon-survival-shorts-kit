// "Car into a lake" (SWOC) in the flat-characters-in-a-3D-toon-world style. Timeline timed to the Adam VO
// (cartoon_lake/voice/words.txt). World: lake surface y = 0 (z > 0), bank y = BANK (z < 0), wooden dock along +z.
// Car local frame: x right (passenger), y up (0 = underside), z forward (nose). Driver sits at local x = -0.4.
export const FPS = 30;
export const TOTAL = 3080;
export const CTA_AT = 64.6; // end-card call to action (VO cta.mp3 starts here)
export const FLASH_AT = 108;
export const BANK = 0.5;
export const DOCK_Y = 0.9;
export const DOCK_END = 12;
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

// ---------------- story physics (tau = story time = VO seconds) ----------------
export const T_ROLL = 6.25, T_TIP = 7.45, T_HIT = 7.85, T_BELT = 35.75, T_WIN = 37.0, T_BREAK = 40.2, T_CRACK = 42.97, T_SMASH = 45.13;
export const T_KID1 = 46.8, T_KID2 = 48.55, T_DAD = 50.1;
export type CarPose = { x: number; y: number; z: number; pitch: number; roll: number; yaw: number };
/** the family car through the story */
export const carPose = (tau: number): CarPose => {
  if (tau < T_TIP) {
    const u = clamp01((tau - T_ROLL) / (T_TIP - T_ROLL));
    return { x: 0, y: DOCK_Y, z: 6.2 + 7.2 * u * u, pitch: 0, roll: 0, yaw: 0 };
  }
  if (tau < T_HIT) {
    const u = (tau - T_TIP) / (T_HIT - T_TIP);
    return { x: 0, y: DOCK_Y - 1.6 * u * u, z: 13.4 + 2.4 * u, pitch: 0.55 * Math.sin(u * Math.PI * 0.8), roll: 0, yaw: 0 };
  }
  const bob = tau < 46 ? 0.04 * Math.sin(tau * 2.1) : 0;
  const y = lin([[T_HIT, -0.7], [8.4, -1.0], [9.4, -0.5], [10.5, -0.6], [20, -0.75], [24.5, -0.95], [30, -1.02], [40, -1.05], [51.0, -1.1], [52.2, -2.5], [53.5, -3.2], [58, -4.6]], tau) + bob; // v8: roof stays above water until everyone is out
  const pitch = lin([[T_HIT, 0.35], [8.5, -0.06], [9.5, 0.04], [20, 0.1], [40, 0.16], [46, 0.1], [51, 0.1], [53, 0.32]], tau) + (tau < 46 ? 0.02 * Math.sin(tau * 1.7) : 0);
  return { x: 0, y, z: 15.8 + 2.2 * smooth((tau - T_HIT) / 4) + 0.03 * (tau - T_HIT), pitch, roll: 0.03 * Math.sin(tau * 1.3), yaw: 0.05 * smooth((tau - 9) / 20) };
};
/** water level inside the cabin, car-local y (floor at 0.3) */
export const cabinWater = (tau: number) =>
  lin([[10.4, 0.18], [11.0, 0.3], [11.7, 0.37], [12.6, 0.43], [13.75, 0.53], [16, 0.62], [24, 0.78], [40, 0.88], [T_SMASH, 0.92], [T_SMASH + 1.2, 1.0]], tau); // v8: chest-high, level with the lake outside
/** driver window glass drop in metres: it starts down on "Down", then the power dies and it stalls part-way */
export const winDown = (tau: number) => (tau < T_WIN ? 0 : 0.22 * smooth((tau - T_WIN) / 1.0));
export const SEATS = { dad: [-0.4, 0.5, -0.12] as V3, kid1: [-0.38, 0.5, -1.05] as V3, kid2: [0.4, 0.5, -1.05] as V3 };

/** local car point -> world */
export const carWorld = (p: CarPose, l: V3): V3 => {
  const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), cr = Math.cos(p.roll), sr = Math.sin(p.roll), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
  // pitch (nose down = +) about x, then roll about z, then yaw about y
  let [x, y, z] = l;
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [p.x + x, p.y + y, p.z + z];
};

// test site (Giesbrecht beat): a barge with a crane lowering a grey test car
export const SITE: V3 = [46, 0, 40];
export const testCarY = (tau: number) => lin([[55.2, 2.6], [58.4, 0.2], [61.5, -0.9]], tau);

// ---------------- shots ----------------
// v8.3: every shot is placed straight on the natural-speed VO timeline (frames = VO seconds x 30); tau(t) maps that
// to story time (the physics above). One clear idea per shot, ~2.5-3 s, wide/medium; dis = dissolve frames into it (0 = hard cut).
export type Light = "day" | "golden";
export type Place = "dock" | "inside" | "under" | "site" | "shore";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; tau: (t: number) => number; tags: string[]; dis: number; dof?: number;
  /** physics clock (car pose + cabin water) when it differs from the event clock tau: the "four words" demo runs on the car while it still floats high */
  phys?: (t: number) => number };
const S = (x: number) => Math.round(x * FPS); // VO seconds -> frame
/** real-time story clock from (t0 VO s, tau0), optionally faster/slower */
const tm = (t0: number, tau0: number, r = 1) => (t: number) => tau0 + (t - t0) * r;
export const NAT_TOTAL = 2016;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: S(3.585), light: "day", place: "dock", tau: tm(0, 20), tags: ["phone"], dis: 0, dof: 4 },                 // hook: the sinking car, Dave on the phone behind the windscreen
  { id: 2, a: S(3.585), b: S(6.435), light: "day", place: "dock", tau: tm(0, -0.3), tags: [], dis: 8 },                      // meet Dave: high wide down to the car on the dock
  { id: 3, a: S(6.435), b: S(8.047), light: "day", place: "dock", tau: tm(0, -0.3), tags: [], dis: 6 },                      // the wrong pedal: the car lurches off the dock
  { id: 4, a: S(8.047), b: S(10.841), light: "day", place: "dock", tau: tm(8.42, T_HIT), tags: [], dis: 0 },                  // splash, floats... for now
  { id: 5, a: S(10.841), b: S(13.511), light: "day", place: "inside", tau: tm(10.841, 10.4, 1.255), tags: [], dis: 6, dof: 6 }, // feet, ankles, knees: one shot, water rising over his legs
  { id: 6, a: S(13.511), b: S(16.592), light: "day", place: "dock", tau: tm(13.511, 14.25, 0.935), tags: ["phone"], dis: 6, dof: 4 }, // calls 911: outside the driver window
  { id: 7, a: S(16.592), b: S(19.194), light: "day", place: "inside", tau: tm(16.592, 17.13), tags: ["phone"], dis: 6, dof: 6 },  // "What's your emergency?" ... "Which lake?"
  { id: 8, a: S(19.194), b: S(21.777), light: "day", place: "dock", tau: tm(19.194, 17.6, 0.5), tags: ["watch"], dis: 6 },     // luckily: floats about a minute (stopwatch)
  { id: 9, a: S(21.777), b: S(24.646), light: "day", place: "dock", tau: tm(21.777, 19.53, 0.93), tags: ["phone"], dis: 6, dof: 3 }, // unluckily: the whole family through the windscreen
  { id: 10, a: S(24.646), b: S(26.456), light: "day", place: "inside", tau: tm(24.646, 22.2, 1.077), tags: ["push"], dis: 6, dof: 6 }, // shoves the door. Nothing.
  { id: 11, a: S(26.456), b: S(30.045), light: "day", place: "under", tau: tm(26.456, 24.6, 0.6), tags: ["pressure", "elephant"], dis: 6 }, // water pushing on the door = an elephant
  { id: 12, a: S(30.045), b: S(33.076), light: "day", place: "dock", tau: tm(30.045, 32.6, 0.6), tags: ["gag", "nocar"], dis: 6, dof: 2 }, // not stronger than an elephant: Dave shoves an elephant on the bank, it does not budge
  { id: 13, a: S(33.076), b: S(35.0), light: "golden", place: "site", tau: tm(33.076, 55.45, 1.3), tags: [], dis: 10 },     // the researcher's test: crane lowers a car
  { id: 14, a: S(35.0), b: S(38.87), light: "golden", place: "site", tau: (t) => (t < 36.889 ? 55.45 + (t - 33.076) * 1.3 : 60.41 + (t - 36.889)), tags: [], dis: 6, dof: 4 }, // his answer is four words
  { id: 15, a: S(38.87), b: S(40.4), light: "day", place: "inside", tau: tm(39.47, T_BELT), phys: (t) => 10.7 + 0.08 * (t - 38.87), tags: ["belt"], dis: 10, dof: 5 }, // Seatbelt. Off.
  { id: 16, a: S(40.4), b: S(45.496), light: "day", place: "dock", tau: (t) => (t < 42.3 ? t - 3.72 : T_SMASH + (t - 44.77)), phys: (t) => 10.7 + 0.08 * (t - 38.87), tags: ["tool"], dis: 6, dof: 3 },  // Won't open? Break it. Side window, near the corner.
  { id: 17, a: S(45.496), b: S(48.064), light: "day", place: "dock", tau: tm(46.642, T_CRACK), phys: (t) => 10.7 + 0.08 * (t - 38.87), tags: ["tool", "crack"], dis: 0, dof: 3 }, // Never the windshield: cracks, holds
  { id: 18, a: S(48.064), b: S(51.687), light: "day", place: "dock", tau: tm(48.064, 46.45), phys: (t) => 10.7 + 0.08 * (t - 38.87), tags: ["exit"], dis: 6 },        // Children out first, oldest first
  { id: 19, a: S(51.687), b: S(52.75), light: "day", place: "dock", tau: tm(51.687, 50.1, 1.0), phys: (t) => 10.7 + 0.08 * (t - 38.87), tags: ["exit"], dis: 6 },     // then out: Dave
  { id: 20, a: S(52.75), b: S(53.987), light: "day", place: "under", tau: tm(52.75, 51.4, 1.0), tags: ["swimup"], dis: 6 },   // swim up, toward the light
  { id: 21, a: S(53.987), b: S(56.034), light: "day", place: "dock", tau: tm(53.987, 56.0), tags: ["gone", "nocar"], dis: 10 }, // twenty seconds later, the car is gone
  { id: 22, a: S(56.034), b: S(57.286), light: "golden", place: "shore", tau: tm(56.034, 62.05, 0.76), tags: [], dis: 10 },   // everyone is on the shore
  { id: 23, a: S(57.286), b: S(61.178), light: "golden", place: "shore", tau: tm(59.635, 63.74, 0.315), tags: [], dis: 6, dof: 4 }, // Dave made the call from the shore; they still asked which lake
  { id: 24, a: S(61.178), b: NAT_TOTAL + 2, light: "golden", place: "shore", tau: tm(61.178, 64.6), tags: [], dis: 8 },       // CTA: the family waving
];
export const hasTag = (s: ShotDef, k: string) => s.tags.includes(k);
export const physOf = (s: ShotDef, t: number) => (s.phys ? s.phys(t) : s.tau(t));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers at frame f: the outgoing shot keeps running under the dissolve into the next one */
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
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const tauOf = (id: number, f: number) => physOf(SHOTS[id - 1], T(f)); // camera rigs follow the car pose (physics clock)
/** camera rigged to the car: pos/look given in car-local coordinates */
const onCar = (id: number, f: number, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}, zoomPush = false): Shot => {
  const p = carPose(tauOf(id, f)), P = carWorld(p, pos), L = carWorld(p, look);
  if (zoomPush) return zoom(P, L, rest.fov ?? 40, k, rest);
  return dolly(P, L, k, rest);
};

/** car-rigged orbit: the camera circles a car-local look point; a = angle from the nose (+z) toward the passenger side (+x) */
const arcCar = (id: number, f: number, look: V3, r: number, h: number, a0: number, a1: number, f0: number, f1: number, rest: Partial<Cam> = {}, k = 1): Shot => {
  const u = clamp01((f - f0) / (f1 - f0)), a = a0 + (a1 - a0) * (u * (2 - u));
  return onCar(id, f, [look[0] + r * Math.sin(a), look[1] + h, look[2] + r * Math.cos(a)], look, k, rest);
};
/** linear camera move between two car-local positions */
const slideCar = (id: number, f: number, p0: V3, p1: V3, l0: V3, l1: V3, f0: number, f1: number, rest: Partial<Cam> = {}): Shot => {
  const u = clamp01((f - f0) / (f1 - f0)), e = u * (2 - u);
  const m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  return onCar(id, f, m(p0, p1), m(l0, l1), 1, rest);
};
const CAMS: Record<number, Key[]> = {
  // 1 hook: swoop from a high 3/4 down to the windscreen; Dave on the phone, the kids behind him
  1: [{ f: 0, s: (f) => slideCar(1, f, [-4.6, 3.4, 7.6], [-1.0, 1.42, 3.3], [-0.2, 0.9, 0.0], [-0.35, 1.1, -0.2], 0, S(3.585), { fov: 40, roll: 0.02 }) }],
  // 2 meet Dave: high over the lake, descending to the car parked on the dock
  2: [{ f: S(3.585), s: (f) => { const u = glide((f - S(3.585)) / (S(6.435) - S(3.585) + 10)); const m = (x: number, y: number) => x + (y - x) * u;
    return { pos: [m(14, 3.6), m(8, 2.1), m(24, 12.2)], look: [m(0, -0.3), m(1.2, 1.55), m(6.5, 6.4)], fov: m(44, 38) }; } }],
  // 3 pedal: low side view on the dock, the car lurches past
  3: [{ f: S(6.435), s: (f) => { const z = carPose(tauOf(3, f)).z; return dolly([5.0, 2.1, z + 4.6], [0, 1.3, z + 0.6], pushK(f, S(6.435), 0.002, 0.005, 20), { fov: 46, roll: -0.03 }); } }],
  // 4 splash: wide from the water, slow drift; push on "for now"
  4: [{ f: S(8.047), s: (f) => dolly([9.4 - 0.012 * (f - S(8.047)), 2.3, 23.5], [0, 0.5, 17.2], pushK(f, S(8.047), 0.0015, 0.004, 30), { fov: 44 }) }],
  // 5 water rising: from the passenger seat, Dave head to feet, tilting up as the water climbs
  5: [{ f: S(10.841), s: (f) => slideCar(5, f, [0.64, 1.37, 0.12], [0.62, 1.34, 0.08], [-0.4, 0.62, -0.08], [-0.4, 0.86, -0.08], S(10.841), S(13.511), { fov: 80, roll: 0.03 }) }],
  // 6 calls 911: outside the driver window, just above the lake
  6: [{ f: S(13.511), s: (f) => slideCar(6, f, [-3.3, 1.95, 0.7], [-2.9, 1.85, 0.5], [-0.4, 1.12, -0.05], [-0.4, 1.12, -0.05], S(13.511), S(16.592), { fov: 36, roll: -0.02 }) }],
  // 7 the call: from the passenger seat at eye level, dashboard and wheel in frame
  7: [{ f: S(16.592), s: (f) => onCar(7, f, [0.66, 1.2, 0.38], [-0.42, 1.0, -0.04], pushK(f, S(16.592), 0.0018, 0.005, 20), { fov: 68, roll: -0.02 }) }],
  // 8 luckily: low wide on the lake circling the floating car, the stopwatch above it in frame
  8: [{ f: S(19.194), s: (f) => arcCar(8, f, [0, 1.6, 0], 8.6, 0.2, -2.15, -1.75, S(19.194), S(21.777), { fov: 44 }) }],
  // 9 unluckily: high 3/4 through the windscreen, the whole family worried
  9: [{ f: S(21.777), s: (f) => slideCar(9, f, [0.3, 1.7, 2.75], [0.25, 1.68, 2.5], [0.0, 1.12, -0.8], [-0.05, 1.12, -0.8], S(21.777), S(24.646), { fov: 50, roll: 0.02 }) }],
  // 10 shove: from the passenger seat, Dave side-on throwing his shoulder at the door
  10: [{ f: S(24.646), s: (f) => onCar(10, f, [0.74, 1.24, 0.4], [-0.2, 0.95, -0.25], pushK(f, S(24.646), 0.002, 0.008, 14), { fov: 82 }) }],
  // 11 pressure + elephant: underwater beside the driver door, drifting
  11: [{ f: S(26.456), s: (f) => slideCar(11, f, [-5.6, 0.45, 1.6], [-4.7, 0.35, 2.4], [-0.9, 0.45, -0.3], [-1.3, 0.4, -0.3], S(26.456), S(30.045), { fov: 50 }) }],
  // 12 not stronger: from behind the passenger seat, Dave straining then giving up
  12: [{ f: S(30.045), s: (f) => dolly([4.1, 2.0, 7.0], [3.95, 1.2, -2.0], pushK(f, S(30.045), 0.0025, 0.006, 24), { fov: 40, roll: -0.02 }) }],
  // 13 the test: wide on the barge and crane at golden hour
  13: [{ f: S(33.076), s: (f) => zoom([SITE[0] - 14, 4.2, SITE[2] - 13], [SITE[0], 2.2, SITE[2]], 44, pushK(f, S(33.076), 0.003)) }],
  // 14 the researcher, the test car behind him; four badges on "four words"
  14: [{ f: S(35.0), s: (f) => dolly([SITE[0] - 5.9, 2.2, SITE[2] - 6.0], [SITE[0] - 1.4, 2.05, SITE[2] - 1.0], pushK(f, S(35.0), 0.0022, 0.005, 24), { fov: 42, roll: 0.02 }) }],
  // 15 seatbelt + window: from the passenger seat, Dave unbuckles, then the window switch; the glass behind him
  15: [{ f: S(38.87), s: (f) => slideCar(15, f, [0.64, 1.18, 0.32], [0.62, 1.2, 0.24], [-0.42, 0.78, -0.08], [-0.55, 0.98, -0.14], S(38.87), S(42.478), { fov: 76, roll: 0.02 }) }],
  // 16 break it: outside the driver window, pushing toward the front corner as he swings
  // 16 window down -> won't open -> break it at the corner: one take outside the driver window (glass lowers and stalls, he grabs the breaker, hits the rear corner)
  16: [{ f: S(40.4), s: (f) => slideCar(16, f, [-3.0, 1.75, 0.15], [-2.55, 1.62, 0.02], [-0.45, 1.12, -0.05], [-0.6, 1.1, -0.12], S(40.4), S(45.0), { fov: 40, roll: -0.02 }) }],
  // 17 windshield: from the front at the water line; it cracks, it holds
  17: [{ f: S(45.496), s: (f) => slideCar(17, f, [-0.25, 1.8, 2.5], [-0.28, 1.75, 2.2], [-0.38, 1.15, 0.0], [-0.38, 1.15, 0.0], S(45.496), S(48.064), { fov: 40, roll: 0.02 }) }],
  // 18 children out: 3/4 front-side at the surface, the smashed window
  18: [{ f: S(48.064), s: (f) => slideCar(18, f, [-4.6, 2.5, 3.4], [-4.2, 2.35, 3.0], [-1.4, 0.95, -0.1], [-1.5, 0.95, -0.1], S(48.064), S(51.687), { fov: 42, roll: 0.02 }) }],
  // 19 then Dave
  19: [{ f: S(51.687), s: (f) => slideCar(19, f, [-4.4, 2.3, 2.6], [-4.2, 2.2, 2.4], [-1.4, 0.95, -0.1], [-1.5, 0.95, -0.1], S(51.687), S(52.75), { fov: 44, roll: -0.02 }) }],
  // 20 swim up toward the light: below them, the bright surface above
  20: [{ f: S(52.75), s: (f) => dolly([-2.6, -3.9, 14.4], [-1.6, -1.6, 16.6], pushK(f, S(52.75), 0.004), { fov: 50, roll: 0.03 }) }],
  // 21 the car is gone (v8.2 shot)
  21: [{ f: S(53.987), s: (f) => dolly([-4.8, 3.1, 9.2], [0.0, -0.2, 17.2], pushK(f, S(53.987), 0.0025), { fov: 46, roll: 0.02 }) }],
  // 22-24 the shore
  22: [{ f: S(56.034), s: (f) => dolly([6.8, 1.55, -6.6], [4.0, 1.25, -2.0], pushK(f, S(56.034), 0.002), { fov: 42 }) }],
  23: [{ f: S(57.286), s: (f) => dolly([5.9, 1.75, -5.4], [4.0, 1.55, -2.0], pushK(f, S(57.286), 0.0018, 0.005, 20), { fov: 42, roll: -0.02 }) }],
  24: [{ f: S(61.178), s: (f) => dolly([4.2, 1.5, 4.6], [4.2, 1.95, -2.0], pushK(f, S(61.178), 0.0015), { fov: 50, roll: 0.02 }) }],
};

/** every cut on the timeline, and the hard ones (no dissolve) */
export const CUTS: number[] = SHOTS.slice(1).map((s) => s.a);
export const HARD: Set<number> = new Set(SHOTS.slice(1).filter((s) => !s.dis).map((s) => s.a));
/** big story hits (VO seconds): screen shake */
export const IMPACTS: [number, number][] = [[8.42, 1.4], [24.74, 0.8], [44.77, 1.2], [46.64, 0.7]];
const KICKS: [number, number][] = [[6.6, 0.6], [8.42, 1.6], [24.74, 0.8], [44.77, 1.3], [46.64, 0.9]];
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
const dadEyes = (id: number) => (f: number): V3 => carWorld(carPose(tauOf(id, f)), [-0.4, 1.12, 0.08]); // tauOf = physics clock
/** per-shot lens blur (shot.dof, px at 1080), focus on Dave's eyes in the car shots; light, so the frame stays readable */
export const dofAt = (f: number) => {
  const s = shotAt(f);
  const near = s.place === "inside" || hasTag(s, "phone") || hasTag(s, "tool") || hasTag(s, "belt");
  return { cInf: 0.5 * (s.dof ?? 0), focus: near ? dadEyes(s.id) : undefined };
};
