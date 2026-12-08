// Part 4 world: a straight highway in daylight (three lanes each way, a grass median), the shoulder with a guardrail,
// a grass verge, trees and hills; Dave's family car (hinged hood + passenger doors, a full interior, the cake, the bag,
// the laptop), traffic, a green exit sign, a fire truck with a hose, and the cast.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, prop, quad } from "../bridge/build";
import { ctex, grassHD, cloudHD } from "../bridge/paint";
import { STYLE } from "../bridge/toon";
import { CARD_K } from "../bridge/cardshade";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { stage } from "./cast";
import { drawExitSign } from "./draw";
import { FPS, SHOTS, camAt, poseOf, physOf, CarPose, ShotDef, Light, LANE, RAIL_Z, SIGN_X, hasTag, doorRear, doorFront, hoodOpen, charK,
  truckX, T_SPRAY, T_OUT, T_DAD, V3, clamp01 } from "./story";
import { staticFile } from "remotion";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const ENV: { tex: Record<string, THREE.Texture>; hdr: Record<string, THREE.Texture> } = { tex: {}, hdr: {} };
export const loadKit = async () => {
  const tl = new THREE.TextureLoader(), hl = new RGBELoader();
  const T = (n: string, srgb: boolean) => tl.loadAsync(staticFile("lake/env/" + n)).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; ENV.tex[n] = t; });
  const H = (k: string, n: string) => hl.loadAsync(staticFile("lake/env/" + n)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; ENV.hdr[k] = t; });
  const sets = ["aerial_grass_rock", "coast_sand_01", "asphalt_02"];
  await Promise.all([
    ...sets.flatMap((a) => [T(a + "_diff_1k.jpg", true), T(a + "_nor_gl_1k.jpg", false)]),
    H("day", "kloofendal_48d_partly_cloudy_puresky_2k.hdr"), H("golden", "spruit_sunrise_2k.hdr"),
  ]);
  return {} as Kit;
};
const pbr = (a: string, tint: THREE.Color, ns = 0.8) => ({ map: ENV.tex[a + "_diff_1k.jpg"], normalMap: ENV.tex[a + "_nor_gl_1k.jpg"], normalScale: new THREE.Vector2(ns, ns), color: tint });

const FL_LIGHTS: Record<Light, LightPreset> = {
  day: { ...LIGHTS.day, el: 40, fogNear: 160, fogFar: 1200 },
  golden: { ...LIGHTS.golden, fogNear: 140, fogFar: 760 },
};
const FL_LOOK: Record<Light, WorldLook> = { day: LOOK.day, golden: LOOK.golden };

const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
};
const RB = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.06) => {
  const g0 = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01));
  return g0.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};
const post = (a: THREE.Vector3, c: THREE.Vector3, w: number, d: number) => {
  const g0 = new RoundedBoxGeometry(w, a.distanceTo(c) + 0.04, d, 3, Math.min(w, d) * 0.45);
  return g0.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()), V(1, 1, 1)));
};
const GLASS = () => new THREE.MeshBasicMaterial({ color: "#5f9fbf", transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, envMap: ENV.hdr.day, reflectivity: 0.16, combine: THREE.MixOperation });
const shadowAll = (g: THREE.Object3D) => g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });

// ---------------- the family car ----------------
const CAR_PAINT = new THREE.Color("#3fa58f"), CHAR_COL = new THREE.Color("#3a302c"), HOOD_CHAR = new THREE.Color("#241d1b");
type CarParts = { g: THREE.Group; hood: THREE.Group; doorF: THREE.Group; doorR: THREE.Group; blinkL: THREE.MeshBasicMaterial; cake: THREE.Group; cakeOk: THREE.Group; cakeBurnt: THREE.Group };
const buildCar = (): CarParts => {
  const g = new THREE.Group(), b = new Batch();
  const body = lam("fireCar", () => ({ color: CAR_PAINT.clone(), envMap: ENV.hdr.day, reflectivity: 0.1, combine: THREE.MixOperation }));
  const dark = lam("carDark", () => ({ color: "#2b2f3a" }));
  const trim = lam("carTrim", () => ({ color: "#e4e8ee", envMap: ENV.hdr.day, reflectivity: 0.55, combine: THREE.MixOperation }));
  const seat = lam("fireSeat", () => ({ color: "#4f4a60" }));
  const dash = lam("carDash", () => ({ color: "#3d4250" }));
  const lampW = lam("carLamp", () => ({ color: "#fff4c8" }));
  const lampR = lam("carTail", () => ({ color: "#e0423a" }));
  const floor = lam("carFloor", () => ({ color: "#4a4f5c" }));
  const head = lam("carHeadliner", () => ({ color: "#efe4d2" }));
  const engine = lam("engineBay", () => ({ color: "#3a3c42" }));
  // body: front block (the hood is its own hinged part), trunk, floor
  b.add(RB(-0.9, 0.24, 0.55, 0.9, 0.84, 2.16, 0.12), body);
  b.add(boxGeo(V(-0.8, 0.83, 0.7), V(0.8, 0.85, 2.04)), engine);               // engine bay floor, seen when the hood is up
  b.add(RB(-0.42, 0.84, 1.0, 0.36, 1.0, 1.7, 0.05), engine);                   // engine block
  b.add(RB(0.45, 0.84, 1.15, 0.7, 0.96, 1.5, 0.03), dark);                     // battery
  b.add(RB(-0.9, 0.24, -2.16, 0.9, 0.96, -1.5, 0.12), body);                   // trunk
  b.add(boxGeo(V(-0.86, 0.22, -1.55), V(0.86, 0.3, 0.6), 0, true), floor);
  // driver side (traffic side): solid door skins
  b.add(RB(-0.92, 0.24, -1.56, -0.82, 0.97, 0.62, 0.05), body);
  b.add(RB(-0.83, 0.55, -1.5, -0.77, 0.95, 0.55, 0.03), seat);
  b.add(boxGeo(V(-0.931, 0.78, -0.2), V(-0.919, 0.81, -0.06)), dark);
  b.add(boxGeo(V(-0.931, 0.78, -1.2), V(-0.919, 0.81, -1.06)), dark);
  b.add(boxGeo(V(-0.93, 0.3, -0.47), V(-0.922, 0.95, -0.44)), dark);
  for (const s of [-1, 1]) {
    b.add(RB(s * 0.93 - 0.03, 0.22, -1.5, s * 0.93 + 0.03, 0.34, 0.55, 0.02), dark);  // rockers
    b.add(post(V(s * 0.86, 0.95, 0.6), V(s * 0.79, 1.43, 0.1), 0.11, 0.12), body);    // A
    b.add(RB(s * 0.84 - 0.06, 0.95, -0.52, s * 0.84 + 0.06, 1.44, -0.4, 0.04), body);  // B
    b.add(post(V(s * 0.86, 0.95, -1.56), V(s * 0.79, 1.43, -1.3), 0.12, 0.22), body);  // C
    b.add(RB(s * 0.8 - 0.05, 1.38, -1.36, s * 0.8 + 0.05, 1.47, 0.14, 0.04), body);    // roof rails
    for (const z of [-1.38, 1.38]) {
      const arch = new THREE.CylinderGeometry(0.4, 0.4, 0.06, 28, 1, false, Math.PI / 2, Math.PI); arch.rotateZ(Math.PI / 2);
      b.add(arch, dark, new THREE.Matrix4().makeTranslation(s * 0.9, 0.33, z));
      const w = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 28); w.rotateZ(Math.PI / 2);
      b.add(w, dark, new THREE.Matrix4().makeTranslation(s * 0.82, 0.33, z));
      const hcap = new THREE.CylinderGeometry(0.15, 0.15, 0.25, 18); hcap.rotateZ(Math.PI / 2);
      b.add(hcap, trim, new THREE.Matrix4().makeTranslation(s * 0.83, 0.33, z));
    }
    b.add(RB(s * 0.62 - 0.18, 0.6, 2.1, s * 0.62 + 0.18, 0.77, 2.18, 0.03), lampW);
    b.add(RB(s * 0.66 - 0.15, 0.66, -2.18, s * 0.66 + 0.15, 0.82, -2.1, 0.03), lampR);
    b.add(RB(s * 0.92, 0.98, 0.42, s * 1.08, 1.1, 0.56, 0.03), body);                 // wing mirrors
  }
  b.add(RB(-0.86, 1.42, -1.44, 0.86, 1.52, 0.2, 0.06), body);
  b.add(boxGeo(V(-0.8, 1.405, -1.38), V(0.8, 1.425, 0.14), 0, true), head);
  b.add(boxGeo(V(-0.942, 0.95, -1.5), V(-0.918, 0.99, 0.6)), trim);
  b.add(RB(-0.94, 0.25, 2.1, 0.94, 0.43, 2.26, 0.06), trim);
  b.add(RB(-0.94, 0.25, -2.26, 0.94, 0.43, -2.1, 0.06), trim);
  b.add(RB(-0.36, 0.5, 2.13, 0.36, 0.69, 2.2, 0.03), dark);
  for (let k = 0; k < 4; k++) b.add(boxGeo(V(-0.34, 0.53 + k * 0.045, 2.195), V(0.34, 0.545 + k * 0.045, 2.205)), trim); // grille slats
  // interior: dash, gauges, console, wheel, seats, mirror, key
  const gauge = lam("carGauge", () => ({ color: "#f4f1ea" }));
  const red = lam("carRed", () => ({ color: "#d8332a" }));
  b.add(RB(-0.82, 0.7, 0.34, 0.82, 0.96, 0.62, 0.07), dash);
  b.add(RB(-0.62, 0.9, 0.3, -0.18, 1.01, 0.46, 0.05), dash);
  for (const x of [-0.5, -0.3]) {
    const gg = new THREE.CircleGeometry(0.065, 24); gg.rotateX(-0.35); gg.rotateY(Math.PI);
    b.add(gg, gauge, new THREE.Matrix4().makeTranslation(x, 0.9, 0.335));
    b.add(boxGeo(V(x - 0.004, 0.89, 0.33), V(x + 0.004, 0.94, 0.334)), red);
  }
  b.add(boxGeo(V(0.12, 0.76, 0.335), V(0.7, 0.765, 0.34)), dark);
  b.add(RB(-0.13, 0.3, -0.5, 0.13, 0.62, 0.36, 0.04), dash);
  b.add(beamBetween(V(0, 0.62, 0.1), V(0, 0.76, 0.06), 0.022), dark);
  b.add(new THREE.SphereGeometry(0.035, 12, 8), dark, new THREE.Matrix4().makeTranslation(0, 0.77, 0.06));
  b.add(RB(-0.09, 1.3, 0.12, 0.09, 1.36, 0.15, 0.015), dark);
  const wheel = new THREE.TorusGeometry(0.16, 0.026, 10, 32); wheel.rotateX(-0.9);
  b.add(wheel, dark, new THREE.Matrix4().makeTranslation(-0.4, 0.86, 0.3));
  for (const a of [0, 2.1, -2.1]) { const c = Math.cos(a), sn = Math.sin(a); b.add(beamBetween(V(-0.4, 0.86, 0.3), V(-0.4 + 0.15 * sn, 0.86 + 0.15 * c * 0.62, 0.3 - 0.15 * c * 0.78), 0.016), dark); }
  b.add(beamBetween(V(-0.4, 0.86, 0.3), V(-0.4, 0.8, 0.42), 0.05), dark);
  b.add(RB(-0.2, 0.78, 0.33, -0.16, 0.82, 0.36, 0.01), trim);                       // the key in the ignition
  for (const x of [-0.4, 0.4]) {
    b.add(RB(x - 0.25, 0.4, -0.52, x + 0.25, 0.54, 0.06, 0.05), seat);
    b.add(RB(x - 0.25, 0.5, -0.58, x + 0.25, 1.1, -0.44, 0.06), seat);
    b.add(RB(x - 0.13, 1.1, -0.57, x + 0.13, 1.24, -0.47, 0.05), seat);
  }
  b.add(RB(-0.78, 0.4, -1.47, 0.78, 0.54, -0.86, 0.05), seat);
  b.add(RB(-0.78, 0.5, -1.56, 0.78, 1.04, -1.44, 0.06), seat);
  b.add(RB(-0.79, 0.66, -0.55, -0.73, 0.72, 0.3, 0.02), dash);
  // the bag on the passenger floor, the laptop on the back seat
  const bagM = lam("bag", () => ({ color: "#2f4f86" })), bag2 = lam("bag2", () => ({ color: "#24406e" }));
  b.add(RB(0.22, 0.3, 0.02, 0.6, 0.66, 0.24, 0.07), bagM);
  b.add(RB(0.28, 0.34, 0.235, 0.54, 0.52, 0.29, 0.04), bag2);
  b.add(beamBetween(V(0.3, 0.66, 0.13), V(0.52, 0.66, 0.13), 0.03), bag2);
  const lap = lam("laptop", () => ({ color: "#b9bec8" }));
  b.add(RB(0.26, 0.6, 0.06, 0.56, 0.84, 0.085, 0.01), lap);                        // the laptop, sticking up out of the bag
  b.add(boxGeo(V(0.27, 0.6, 0.0849), V(0.55, 0.83, 0.0855)), lam("laptopDark", () => ({ color: "#8d939e" })));
  b.build(g);
  const glass = GLASS();
  for (const gg of [
    quad(V(-0.82, 0.95, 0.6), V(0.82, 0.95, 0.6), V(0.78, 1.43, 0.12), V(-0.78, 1.43, 0.12)),
    quad(V(0.82, 0.95, -1.55), V(-0.82, 0.95, -1.55), V(-0.78, 1.43, -1.36), V(0.78, 1.43, -1.36)),
    quad(V(-0.87, 0.95, -0.5), V(-0.87, 0.95, -1.53), V(-0.82, 1.43, -1.36), V(-0.82, 1.43, -0.5)),
    quad(V(-0.87, 0.95, 0.58), V(-0.87, 0.95, -0.42), V(-0.82, 1.43, -0.42), V(-0.82, 1.43, 0.12)),
  ]) { const m = new THREE.Mesh(gg, glass); m.layers.set(NOINK); m.renderOrder = 2; g.add(m); }
  // passenger doors: hinged at their front edge, swing out toward +x
  const door = (z0: number, z1: number, glassQ: THREE.BufferGeometry) => {
    const dg = new THREE.Group(), db = new Batch();
    db.add(RB(-0.05, 0.24, z0 - z1, 0.05, 0.97, 0, 0.05), body);
    db.add(RB(-0.1, 0.55, z0 - z1 + 0.06, -0.04, 0.95, -0.06, 0.03), seat);
    db.add(boxGeo(V(0.05, 0.78, -0.3), V(0.062, 0.81, -0.16)), dark);
    db.add(boxGeo(V(-0.01, 0.95, z0 - z1 + 0.02), V(0.015, 0.99, -0.02)), trim);
    db.build(dg);
    const gm = new THREE.Mesh(glassQ, glass); gm.layers.set(NOINK); gm.renderOrder = 2; dg.add(gm);
    dg.position.set(0.87, 0, z1); g.add(dg);
    return dg;
  };
  const doorF = door(-0.45, 0.62, quad(V(0, 0.95, -1.04), V(0, 0.95, -0.04), V(-0.05, 1.43, -0.5), V(-0.05, 1.43, -1.04)));
  const doorR = door(-1.56, -0.47, quad(V(0, 0.95, -1.06), V(0, 0.95, -0.03), V(-0.05, 1.43, -0.03), V(-0.05, 1.43, -0.89)));
  // hood: hinged at the windscreen base
  const hood = new THREE.Group(), hb = new Batch();
  hb.add(RB(-0.9, -0.06, 0, 0.9, 0.04, 1.56, 0.06), lam("fireHood", () => ({ color: CAR_PAINT.clone(), envMap: ENV.hdr.day, reflectivity: 0.1, combine: THREE.MixOperation })));
  hb.add(RB(-0.84, -0.09, 0.08, 0.84, -0.06, 1.48, 0.02), engine);
  hb.build(hood); hood.position.set(0, 0.9, 0.6); g.add(hood);
  // the left (shoulder-side) blinker: front + rear amber lamps
  const blinkL = new THREE.MeshBasicMaterial({ color: "#7a4a10" });
  for (const z of [2.17, -2.17]) { const bl = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.08, 0.04, 2, 0.015), blinkL); bl.position.set(0.82, 0.62, z); bl.layers.set(NOINK); g.add(bl); }
  // the birthday cake on the passenger seat: white frosting, pink drips, candles (and its burnt twin)
  const cake = new THREE.Group(); cake.position.set(0.4, 0.545, -0.2); g.add(cake);
  const cakeOk = new THREE.Group(), cakeBurnt = new THREE.Group(); cake.add(cakeOk, cakeBurnt);
  {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 28), lam("plate", () => ({ color: "#f4f1ea" }))); plate.position.y = 0.006; cake.add(plate);
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.13, 32), lam("frost", () => ({ color: "#fbf4ea" }))); c1.position.y = 0.077; cakeOk.add(c1);
    const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.153, 0.153, 0.035, 32), lam("drip", () => ({ color: "#f07aa6" }))); drip.position.y = 0.126; cakeOk.add(drip);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), lam("drip", () => ({}))); d.position.set(0.152 * Math.cos(a), 0.1, 0.152 * Math.sin(a)); d.scale.y = 1.6; cakeOk.add(d); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), lam(["candleB", "candleY", "candleG"][i], () => ({ color: ["#4a8be0", "#f2c230", "#4fb05a"][i] }))); cd.position.set(0.06 * Math.cos(a), 0.18, 0.06 * Math.sin(a)); cakeOk.add(cd); }
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.155, 0.08, 20), lam("burnt", () => ({ color: "#2a211e" }))); b1.position.y = 0.05; b1.rotation.z = 0.08; cakeBurnt.add(b1);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), lam("burnt2", () => ({ color: "#3b2a22" }))); b2.position.set(0.02, 0.09, 0.01); b2.scale.set(1.2, 0.45, 1.1); cakeBurnt.add(b2);
    const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), lam("candleBurnt", () => ({ color: "#1c1c22" }))); cd.position.set(0.03, 0.15, 0); cd.rotation.z = 0.7; cakeBurnt.add(cd);
  }
  shadowAll(g);
  return { g, hood, doorF, doorR, blinkL, cake, cakeOk, cakeBurnt };
};
/** a plain traffic car (closed, nobody visible) */
const buildTraffic = (col: string, k: number) => {
  const g = new THREE.Group(), b = new Batch();
  const body = lam("traffic" + k, () => ({ color: col, envMap: ENV.hdr.day, reflectivity: 0.12, combine: THREE.MixOperation }));
  const dark = lam("carDark", () => ({ color: "#2b2f3a" }));
  const tall = k % 3 === 2;
  b.add(RB(-0.88, 0.24, -2.1, 0.88, 0.95, 2.1, 0.16), body);
  b.add(RB(-0.8, 0.9, tall ? -2.0 : -1.3, 0.8, tall ? 1.75 : 1.45, 0.5, 0.14), body);
  b.add(RB(-0.82, 1.0, tall ? -1.9 : -1.2, 0.82, tall ? 1.6 : 1.36, 0.4, 0.08), lam("tglass", () => ({ color: "#4e6f86" })));
  for (const s of [-1, 1]) for (const z of [-1.35, 1.35]) { const w = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 20); w.rotateZ(Math.PI / 2); b.add(w, dark, new THREE.Matrix4().makeTranslation(s * 0.82, 0.32, z)); }
  b.build(g); shadowAll(g);
  return g;
};
/** the fire truck: cab, body with lockers, ladder, light bar, hose reel */
type TruckParts = { g: THREE.Group; bar: THREE.MeshBasicMaterial[] };
const buildFireTruck = (): TruckParts => {
  const g = new THREE.Group(), b = new Batch();
  const red = lam("ftRed", () => ({ color: "#d42a24", envMap: ENV.hdr.day, reflectivity: 0.12, combine: THREE.MixOperation }));
  const white = lam("ftWhite", () => ({ color: "#f2f0ea" })), chrome = lam("carTrim", () => ({})), dark = lam("carDark", () => ({}));
  const grey = lam("ftGrey", () => ({ color: "#9aa0a8" }));
  b.add(RB(-1.25, 0.5, 2.2, 1.25, 3.0, 4.6, 0.18), red);                 // cab
  b.add(RB(-1.2, 1.8, 3.9, 1.2, 2.7, 4.64, 0.08), lam("tglass", () => ({ color: "#4e6f86" }))); // windscreen
  b.add(RB(-1.27, 1.4, 3.0, 1.27, 2.6, 3.8, 0.06), lam("tglass", () => ({})));           // side windows
  b.add(RB(-1.25, 0.5, -4.4, 1.25, 2.9, 2.15, 0.12), red);               // body
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.add(RB(s * 1.25 - 0.03, 0.9, -4.1 + i * 1.5, s * 1.25 + 0.03, 2.6, -2.8 + i * 1.5, 0.03), grey); // locker doors
    b.add(boxGeo(V(s * 1.27 - 0.01, 0.62, -4.4), V(s * 1.27 + 0.01, 0.76, 4.6)), white);       // white stripe
    for (const z of [-3.1, -1.6, 3.4]) { const w = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 24); w.rotateZ(Math.PI / 2); b.add(w, dark, new THREE.Matrix4().makeTranslation(s * 1.1, 0.55, z)); }
  }
  b.add(RB(-1.3, 0.45, 4.55, 1.3, 0.85, 4.85, 0.06), chrome);             // bumper
  for (const s of [-1, 1]) { b.add(beamBetween(V(s * 0.55, 3.1, -4.2), V(s * 0.55, 3.1, 3.4), 0.1), grey); }
  for (let z = -4.0; z < 3.4; z += 0.5) b.add(beamBetween(V(-0.55, 3.1, z), V(0.55, 3.1, z), 0.05), grey);
  for (const s of [-1, 1]) b.add(beamBetween(V(s * 0.8, 2.9, -2.0), V(s * 0.8, 3.1, -2.0), 0.1), grey);
  const reel = new THREE.CylinderGeometry(0.45, 0.45, 0.5, 20); reel.rotateZ(Math.PI / 2);
  b.add(reel, lam("hose", () => ({ color: "#e8d24a" })), new THREE.Matrix4().makeTranslation(1.05, 1.9, 1.2));
  b.build(g);
  const bar: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.MeshBasicMaterial({ color: i % 2 ? "#3060ff" : "#ff2a2a" }); bar.push(m); const l = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.16, 0.3, 2, 0.05), m); l.position.set(-0.8 + i * 0.53, 3.1, 3.7); l.layers.set(NOINK); g.add(l); }
  shadowAll(g);
  return { g, bar };
};
const poseObj = (o: THREE.Object3D, p: CarPose) => {
  o.position.set(p.x, p.y, p.z);
  o.rotation.order = "YZX";
  o.rotation.set(p.pitch, p.yaw, p.roll);
};
/** a flat ground strip x0..x1, z0..z1 at height y */
const strip = (x0: number, x1: number, z0: number, z1: number, y: number, u = 6) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / u, uv.getY(i) * (z1 - z0) / u);
  return g;
};

const TRAFFIC: { lane: number; v: number; ph: number; col: string }[] = [
  { lane: 0, v: 30, ph: 0, col: "#d9d6cf" }, { lane: 3.6, v: 28, ph: 130, col: "#c8423a" }, { lane: 0, v: 31, ph: 250, col: "#2f4f86" },
  { lane: 3.6, v: 27, ph: 330, col: "#f2c230" }, { lane: 0, v: 29, ph: 70, col: "#4a4f5c" }, { lane: 3.6, v: 29, ph: 200, col: "#8a5ac0" },
  { lane: 13.2, v: -29, ph: 40, col: "#e8e4dc" }, { lane: 16.8, v: -27, ph: 160, col: "#3a7a4a" }, { lane: 13.2, v: -31, ph: 280, col: "#c86a2a" },
  { lane: 16.8, v: -28, ph: 360, col: "#5a6070" },
];

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<Light, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private car: CarParts; private traffic: THREE.Group[] = []; private truck: TruckParts;
  private spray: THREE.Mesh; private sprayMat: THREE.MeshBasicMaterial; private hose: THREE.Mesh;
  private ball: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    STYLE.brow = 1.55; CARD_K.uBall.value = 0.3;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.3 + 0.2 * Math.sin(i * 5), d = 520 + (i % 3) * 90;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 170 + (i % 5) * 50;
      m.position.set(Math.cos(a) * d, 60 + (i % 5) * 30, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- highway ----
    const b = new Batch();
    const X0 = -560, X1 = 160;
    const grass = lam("grassPH", () => ({ map: grassHD(), normalMap: ENV.tex["aerial_grass_rock_nor_gl_1k.jpg"], normalScale: new THREE.Vector2(0.9, 0.9) }));
    const asph = lam("asphaltPH", () => pbr("asphalt_02", new THREE.Color(0.95, 0.95, 1.0), 0.8));
    const shoulder = lam("shoulderPH", () => pbr("asphalt_02", new THREE.Color(1.12, 1.1, 1.06), 0.6));
    const paintW = lam("lineW", () => ({ color: "#ecebe4" })), paintY = lam("lineY", () => ({ color: "#e8b62a" }));
    const concrete = lam("concrete", () => ({ color: "#cfcac0" }));
    b.add(strip(X0, X1, -400, -9.4, -0.02, 4), grass);
    b.add(strip(X0, X1, 5.9, 9.0, -0.02, 4), grass);
    b.add(strip(X0, X1, 21.6, 400, -0.02, 4), grass);
    b.add(strip(X0, X1, -5.4, 5.4, 0.0), asph);
    b.add(strip(X0, X1, 9.0, 21.0, 0.0), asph);
    b.add(strip(X0, X1, -9.4, -5.4, 0.0, 5), shoulder);
    b.add(strip(X0, X1, 5.4, 5.9, 0.0, 5), shoulder);
    b.add(strip(X0, X1, 21.0, 21.6, 0.0, 5), shoulder);
    b.add(strip(X0, X1, -5.55, -5.4, 0.012), paintW);
    b.add(strip(X0, X1, 5.25, 5.4, 0.012), paintY);
    b.add(strip(X0, X1, 9.0, 9.15, 0.012), paintY);
    b.add(strip(X0, X1, 20.85, 21.0, 0.012), paintW);
    for (let x = X0; x < X1; x += 12) for (const z of [-1.8, 1.8, 12.9, 17.1]) b.add(strip(x, x + 3, z - 0.07, z + 0.07, 0.012), paintW);
    // median: low concrete barrier
    b.add(RB(X0, 0, 7.2, X1, 0.8, 7.7, 0.08), concrete);
    // guardrail: W-beam on posts along the shoulder
    const steel = lam("rail", () => ({ color: "#b4bac2", envMap: ENV.hdr.day, reflectivity: 0.3, combine: THREE.MixOperation }));
    const railPost = lam("railPost", () => ({ color: "#6f747c" }));
    b.add(RB(X0, 0.52, RAIL_Z - 0.06, X1, 0.84, RAIL_Z + 0.06, 0.04), steel);
    b.add(boxGeo(V(X0, 0.66, RAIL_Z + 0.055), V(X1, 0.7, RAIL_Z + 0.07)), railPost);
    for (let x = X0; x < X1; x += 1.9) b.add(boxGeo(V(x - 0.06, -0.1, RAIL_Z - 0.3), V(x + 0.06, 0.78, RAIL_Z - 0.12)), railPost);
    // verge: trees, bushes, a field fence; far hills
    for (let i = 0; i < 150; i++) {
      const x = X0 + 20 + ((i * 47.3) % (X1 - X0 - 30)), side = i % 3 === 0 ? 1 : -1, z = side > 0 ? 26 + ((i * 13) % 50) : -(17 + ((i * 17) % 60));
      prop(b, {}, i % 3 ? "tree_oak" : "tree_cone", x, 0, z, 6 + ((i * 3) % 5), i);
    }
    for (let i = 0; i < 70; i++) { const x = X0 + ((i * 31.7) % (X1 - X0)), z = -(11.5 + ((i * 7) % 5)); prop(b, {}, "plant_bush", x, 0, z, 0.8 + 0.3 * (i % 3), i); }
    const wood = lam("postWood", () => ({ color: "#7a5236" }));
    for (let x = X0; x < X1; x += 4) {
      b.add(beamBetween(V(x, -0.1, -15.5), V(x, 1.1, -15.5), 0.1), wood);
      for (const h of [0.55, 0.95]) b.add(beamBetween(V(x, h, -15.5), V(x + 4, h, -15.5), 0.015), lam("wire", () => ({ color: "#4a4a50" })));
    }
    for (let i = 0; i < 14; i++) {
      const hg = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      const x = -700 + i * 70, r = 80 + 30 * ((i * 7) % 3), h = 26 + 14 * ((i * 5) % 3);
      for (const sd of [-1, 1]) b.add(hg, lam("hill" + (i % 3), () => ({ color: ["#6aa955", "#5d9c4c", "#77b25e"][i % 3] })), new THREE.Matrix4().compose(V(x + sd * 20, 0, sd * (260 + 40 * Math.sin(i))), new THREE.Quaternion(), V(r, h, r * 0.7)));
    }
    // the exit sign on two posts behind the guardrail, facing oncoming traffic (-x)
    {
      const sx = SIGN_X, z = -11.2;
      for (const dz of [-1.8, 1.8]) b.add(boxGeo(V(sx - 0.1, -0.2, z + dz - 0.1), V(sx + 0.1, 5.8, z + dz + 0.1)), lam("signPost", () => ({ color: "#9aa0a8" })));
      const tex = ctex("exitSign", 1024, 560, (g) => drawExitSign(g));
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.73), new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide }));
      sm.position.set(sx - 0.15, 4.4, z); sm.rotation.y = -Math.PI / 2; sm.layers.set(NOINK); R.add(sm);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.73), lam("signBack", () => ({ color: "#8a9098" }))); back.position.set(sx - 0.1, 4.4, z); back.rotation.y = Math.PI / 2; R.add(back);
    }
    b.build(R);

    // ---- vehicles ----
    this.car = buildCar(); R.add(this.car.g);
    TRAFFIC.forEach((c, i) => { const g = buildTraffic(c.col, i); this.traffic.push(g); R.add(g); });
    this.truck = buildFireTruck(); R.add(this.truck.g);
    this.sprayMat = new THREE.MeshBasicMaterial({ color: "#dff3ff", transparent: true, opacity: 0.75, depthWrite: false });
    this.spray = new THREE.Mesh(new THREE.BufferGeometry(), this.sprayMat); this.spray.layers.set(NOINK); this.spray.frustumCulled = false; R.add(this.spray);
    this.hose = new THREE.Mesh(new THREE.BufferGeometry(), lam("hose", () => ({}))); this.hose.frustumCulled = false; R.add(this.hose);
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), lam("ball", () => ({ color: "#e8742a" }))); this.ball.castShadow = true; R.add(this.ball);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = FL_LIGHTS[s.light], ph = physOf(s, t);
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = s.place === "inside" ? 0.05 : 0.12; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = FL_LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = s.place === "inside" ? THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95) : THREE.MathUtils.clamp(dist * 1.9 + 14, 16, 150);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.position.x = cam.position.x + Math.cos((i / 22) * Math.PI * 2 + 0.3) * (520 + (i % 3) * 90);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }

    // ---- Dave's car ----
    const p = poseOf(s, t);
    poseObj(this.car.g, p);
    const whatif = hasTag(s, "whatif");
    this.car.hood.rotation.x = whatif ? -hoodOpen(ph) : 0;
    this.car.doorF.rotation.y = -doorFront(ph);
    this.car.doorR.rotation.y = -doorRear(ph);
    const blinking = ph > 21.5 && ph < 23.9 && Math.floor(ph * 3) % 2 === 0;
    this.car.blinkL.color.set(blinking ? "#ffb02a" : "#7a4a10");
    const ck = charK(ph);
    (lam("fireCar", () => ({})).color as THREE.Color).copy(CAR_PAINT).lerp(CHAR_COL, ck * 0.75);
    (lam("fireHood", () => ({})).color as THREE.Color).copy(CAR_PAINT).lerp(HOOD_CHAR, Math.min(1, ck * 1.15));
    const burnt = ph > T_OUT - 0.5;
    this.car.cakeOk.visible = !burnt; this.car.cakeBurnt.visible = burnt;
    void T_DAD;

    // ---- traffic (wraps in a window around the camera; never right at the lens) ----
    TRAFFIC.forEach((tc, i) => {
      const g = this.traffic[i], span = 420, x = cam.position.x - span / 2 + ((((t * tc.v + tc.ph) % span) + span) % span);
      g.position.set(x, 0, tc.lane); g.rotation.set(0, tc.v > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      const near = Math.hypot(x - cam.position.x, tc.lane - cam.position.z) < 6;
      g.visible = !near && !(hasTag(s, "drive") && Math.abs(x - p.x) < 7 && Math.abs(tc.lane - p.z) < 2.5);
    });

    // ---- fire truck + hose spray ----
    const tx = truckX(ph);
    this.truck.g.visible = tx > -300; this.truck.g.position.set(tx, 0, -7.1); this.truck.g.rotation.set(0, Math.PI / 2, 0);
    const flash = Math.floor(t * 4) % 2;
    this.truck.bar.forEach((m, i) => m.color.set((i + flash) % 2 ? "#3a6cff" : "#ff3a2a").multiplyScalar(1.6));
    const spraying = ph > T_SPRAY && ph < T_OUT + 1.2;
    this.spray.visible = this.hose.visible = ph > T_SPRAY - 0.6;
    if (this.hose.visible) {
      const nz = V(4.3, 1.15, -8.55), hit = V(1.5, 0.95, -7.2);
      const curve = new THREE.QuadraticBezierCurve3(nz, V((nz.x + hit.x) / 2, 2.0 + 0.05 * Math.sin(t * 7), (nz.z + hit.z) / 2), hit);
      this.spray.geometry.dispose(); this.spray.geometry = new THREE.TubeGeometry(curve, 24, 0.045, 8, false);
      this.spray.visible = spraying;
      const hc = new THREE.CatmullRomCurve3([V(tx + 1.3, 1.6, -7.1), V(tx + 3.5, 0.05, -8.2), V(-6, 0.05, -8.5), V(2.5, 0.05, -8.7), V(4.0, 0.9, -8.6)]);
      this.hose.geometry.dispose(); this.hose.geometry = new THREE.TubeGeometry(hc, 64, 0.04, 6, false);
    }

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    // the kid's basketball
    this.ball.visible = !!st.ball;
    if (st.ball) this.ball.position.set(...st.ball);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const pl of st.places) {
      const sc2 = pl.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(pl.x, pl.y + 1.1 * sc2, pl.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = pl.size ?? [300, 500, 0.5];
      a.r = this.pool.req(pl.key, w, h, k, pl.draw);
      a.mesh.visible = true;
      a.mesh.position.set(pl.x, pl.y, pl.z);
      a.mesh.rotation.set(0, pl.yaw ?? Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z), pl.roll ?? 0);
      a.mesh.scale.set(pl.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const pp of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(pp.x, pp.y, pp.z), Math.max(pp.w, pp.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(pp.key, pp.cw, pp.ch, 1, pp.draw);
      ef.use(!!pp.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(pp.x, pp.y, pp.z);
      if (pp.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, pp.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(pp.rot ?? 0); }
      ef.mesh.scale.set(pp.w, pp.h, 1);
      ef.mesh.renderOrder = pp.soft ? 6 : 0;
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) { ef.bind(); if (!(ef.r?.key.includes("|blob|"))) ef.mesh.renderOrder = ef.mesh.material === ef.soft ? 6 : 0; }
    void LANE; void clamp01; void ([] as V3[]);
    return focus;
  }
}
