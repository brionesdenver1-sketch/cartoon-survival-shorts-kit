// Part 2 world: a country road dipping through a creek valley, brown flood water flowing across it (toward +z),
// rain + an overcast storm sky, Dave's house up the road, the blue pickup (hollow cab + open bed), a small grey car,
// a depth gauge post, a barricade with amber lamps, a warning sign, a rubber duck, a rescue boat, the cast.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, prop, house, quad } from "../bridge/build";
import { ctex, grassHD, waterNear, waterFar, cloudHD } from "../bridge/paint";
import { STYLE } from "../bridge/toon";
import { CARD_K } from "../bridge/cardshade";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "../bridge/lights";
import { TONE, CHAR, LFB, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { stage } from "./cast";
import { FPS, SHOTS, camAt, poseOf, physOf, cabinWater, winDown, CarPose, ShotDef, Light, groundH, LANE, HOME_X, POST, SIGN, BARRIER, TREE,
  DUCK0, smallCar, boatAt, hasTag, T_LIFT, T_TWELVE, clamp01, V3 } from "./story";
import { staticFile } from "remotion";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const ENV: { tex: Record<string, THREE.Texture>; hdr: Record<string, THREE.Texture> } = { tex: {}, hdr: {} };
export const loadKit = async () => {
  const tl = new THREE.TextureLoader(), hl = new RGBELoader();
  const T = (n: string, srgb: boolean) => tl.loadAsync(staticFile("lake/env/" + n)).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; ENV.tex[n] = t; });
  const H = (k: string, n: string) => hl.loadAsync(staticFile("lake/env/" + n)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; ENV.hdr[k] = t; });
  const sets = ["weathered_planks", "aerial_grass_rock", "coast_sand_01", "asphalt_02"];
  await Promise.all([
    ...sets.flatMap((a) => [T(a + "_diff_1k.jpg", true), T(a + "_nor_gl_1k.jpg", false)]),
    H("day", "kloofendal_48d_partly_cloudy_puresky_2k.hdr"), H("golden", "spruit_sunrise_2k.hdr"),
  ]);
  return {} as Kit;
};
const pbr = (a: string, tint: THREE.Color, ns = 0.8) => ({ map: ENV.tex[a + "_diff_1k.jpg"], normalMap: ENV.tex[a + "_nor_gl_1k.jpg"], normalScale: new THREE.Vector2(ns, ns), color: tint });

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** depth gauge board: white with black ticks every 10 cm, numbers left out (no text) */
const gaugeTex = () => ctex("gauge", 128, 1024, (g) => {
  g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 128, 1024);
  for (let i = 0; i <= 16; i++) { const y = 1024 - i * 64; g.fillStyle = "#1c1c22"; g.fillRect(i % 5 === 0 ? 0 : 54, y - 5, i % 5 === 0 ? 128 : 74, 10); }
  for (let i = 0; i < 16; i++) { const y = 1024 - i * 64 - 32; g.fillStyle = "#1c1c22"; g.fillRect(90, y - 3, 38, 6); }
  g.fillStyle = "#d8332a"; g.fillRect(0, 0, 128, 70);
  g.strokeStyle = "#1c1c22"; g.lineWidth = 10; g.strokeRect(5, 5, 118, 1014);
});
/** diamond warning sign: yellow, black border, a car on wavy water (no words) */
const signTex = () => ctex("floodSign", 512, 512, (g) => {
  g.translate(256, 256); g.rotate(Math.PI / 4);
  g.fillStyle = "#1c1c22"; g.fillRect(-176, -176, 352, 352);
  g.fillStyle = "#f6c51e"; g.fillRect(-160, -160, 320, 320);
  g.fillStyle = "#1c1c22"; g.fillRect(-150, -150, 300, 6); g.fillRect(-150, 144, 300, 6); g.fillRect(-150, -150, 6, 300); g.fillRect(144, -150, 6, 300);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#1c1c22";
  // car
  g.beginPath(); g.moveTo(150, 260); g.lineTo(185, 205); g.lineTo(320, 205); g.lineTo(360, 260); g.lineTo(380, 262); g.lineTo(380, 300); g.lineTo(132, 300); g.lineTo(132, 262); g.closePath(); g.fill();
  g.fillStyle = "#f6c51e"; g.fillRect(198, 216, 52, 38); g.fillRect(262, 216, 50, 38);
  g.fillStyle = "#1c1c22";
  // waves
  for (const y of [318, 352]) { g.beginPath(); g.lineWidth = 14; g.strokeStyle = "#1c1c22"; for (let x = 112; x <= 400; x += 4) { const yy = y + 9 * Math.sin((x - 112) / 20); if (x === 112) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); }
});
/** the plate under the sign: a U-turn arrow (white on black) */
const uturnTex = () => ctex("uturn", 512, 256, (g) => {
  g.fillStyle = "#1c1c22"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#f6f3ea"; g.lineWidth = 12; g.strokeRect(10, 10, 492, 236);
  g.lineWidth = 30; g.lineCap = "round"; g.beginPath(); g.moveTo(310, 206); g.lineTo(310, 112); g.arc(256, 112, 54, 0, Math.PI, true); g.lineTo(202, 160); g.stroke();
  g.fillStyle = "#f6f3ea"; g.beginPath(); g.moveTo(166, 150); g.lineTo(238, 150); g.lineTo(202, 206); g.closePath(); g.fill();
});
const stripeTex = () => ctex("barStripe", 512, 64, (g) => {
  g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 512, 64);
  g.fillStyle = "#e8601e"; for (let x = -64; x < 576; x += 96) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 48, 0); g.lineTo(x + 96, 0); g.lineTo(x + 48, 64); g.closePath(); g.fill(); }
});

// ---------------- lights ----------------
const FL_LIGHTS: Record<Light, LightPreset> = {
  day: { ...LIGHTS.day, el: 34, fogNear: 140, fogFar: 1100 },
  golden: { ...LIGHTS.golden, lit: [1.62, 0.9, 0.38], shade: [0.2, 0.17, 0.34], charTint: [1.0, 0.86, 0.7], sideTint: [0.82, 0.76, 0.95],
    fog: "#f6a65a", fogNear: 140, fogFar: 760, sky: "#ffc890", ground: "#7a5a50", sunDisc: "#ffd27a" },
  // overcast storm: soft top light, small light/shade split, cool grey haze
  storm: { ...LIGHTS.day, az: 40, el: 64, lit: [1.18, 1.19, 1.22], shade: [0.56, 0.59, 0.67], lift: [0.06, 0.07, 0.1], term: 0.35,
    charTint: [0.94, 0.95, 0.99], charShade: 0.9, sideTint: [0.9, 0.92, 0.98], fog: "#97a1ab", fogNear: 25, fogFar: 260, sunCol: "#e8eef6", sunI: 1.5,
    sky: "#bcc5cf", ground: "#6e604e", hemiI: 0.9, actorShadow: false },
};
const FL_LOOK: Record<Light, WorldLook> = {
  day: LOOK.day,
  golden: { ...LOOK.golden, sky: { c: ["#ffbe4a", "#ff9530", "#e8622a", "#8a3a6a", "#3e2a6c"], e: [0, 4, 10, 20, 40] } },
  storm: { ...LOOK.day, sky: { c: ["#a9b2bb", "#98a2ad", "#86919e", "#717d8b", "#5c6877"], e: [0, 3, 9, 18, 40] }, sat: 0.96,
    cloud: { lit: "#c4cad3", mid: "#a2aab5", shade: "#7c8692" } },
};
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 23: { az: 140, el: 16 }, 24: { az: 150, el: 16 }, 25: { az: 145, el: 16 } };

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
const GLASS = () => new THREE.MeshBasicMaterial({ color: "#5f8fa8", transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, envMap: ENV.hdr.day, reflectivity: 0.18, combine: THREE.MixOperation });

// ---------------- the pickup ----------------
type CarParts = { g: THREE.Group; pane: THREE.Mesh; water: THREE.Mesh };
const buildTruck = (): CarParts => {
  const g = new THREE.Group(), b = new Batch();
  const body = lam("truckBody", () => ({ color: "#2a6cc8", envMap: ENV.hdr.day, emissive: "#081a3a", reflectivity: 0.1, combine: THREE.MixOperation }));
  const dark = lam("carDark", () => ({ color: "#2b2f3a" }));
  const trim = lam("carTrim", () => ({ color: "#e4e8ee", envMap: ENV.hdr.day, reflectivity: 0.55, combine: THREE.MixOperation }));
  const seat = lam("truckSeat", () => ({ color: "#5a4f46" }));
  const dash = lam("carDash", () => ({ color: "#3d4250" }));
  const lampW = lam("carLamp", () => ({ color: "#fff4c8" }));
  const lampR = lam("carTail", () => ({ color: "#e0423a" }));
  const floor = lam("carFloor", () => ({ color: "#4a4f5c" }));
  const head = lam("carHeadliner", () => ({ color: "#e6dccb" }));
  const bedM = lam("truckBed", () => ({ color: "#2d3340" }));
  // body: tall hood, cab, open bed with side walls + tailgate
  b.add(RB(-0.95, 0.34, 0.55, 0.95, 1.02, 2.3, 0.13), body);               // hood + front
  b.add(RB(-0.9, 0.96, 1.2, 0.9, 1.06, 2.2, 0.05), body);                  // hood crown
  b.add(boxGeo(V(-0.9, 0.3, -0.6), V(0.9, 0.36, 0.6), 0, true), floor);    // cab floor
  b.add(RB(-0.95, 0.34, -2.45, 0.95, 0.6, -0.68, 0.06), bedM);             // bed floor block
  for (const s of [-1, 1]) {
    b.add(RB(s < 0 ? -0.97 : 0.87, 0.34, -2.45, s < 0 ? -0.87 : 0.97, 1.08, -0.7, 0.05), body); // bed walls
    b.add(RB(s * 0.92 - 0.06, 1.04, -2.45, s * 0.92 + 0.06, 1.1, -0.7, 0.03), trim);            // bed rail caps
    b.add(RB(s < 0 ? -0.97 : 0.87, 0.34, -0.6, s < 0 ? -0.87 : 0.97, 1.08, 0.62, 0.05), body);  // door skins
    b.add(RB(s < 0 ? -0.88 : 0.82, 0.62, -0.56, s < 0 ? -0.82 : 0.88, 1.06, 0.56, 0.03), seat); // door cards
    b.add(boxGeo(V(s * 0.975 - 0.006, 0.88, -0.25), V(s * 0.975 + 0.006, 0.91, -0.09)), dark);  // handle
    b.add(RB(s * 0.98 - 0.04, 0.3, -2.3, s * 0.98 + 0.04, 0.42, 0.6, 0.02), dark);               // running board / rocker
    b.add(post(V(s * 0.91, 1.06, 0.6), V(s * 0.84, 1.6, 0.12), 0.11, 0.12), body);               // A pillar
    b.add(RB(s * 0.89 - 0.07, 1.06, -0.66, s * 0.89 + 0.07, 1.62, -0.5, 0.04), body);            // B/C pillar (cab back)
    b.add(RB(s * 0.85 - 0.05, 1.55, -0.64, s * 0.85 + 0.05, 1.64, 0.15, 0.04), body);            // roof rails
    for (const z of [-1.7, 1.45]) {
      const arch = new THREE.CylinderGeometry(0.47, 0.47, 0.08, 28, 1, false, Math.PI / 2, Math.PI); arch.rotateZ(Math.PI / 2);
      b.add(arch, dark, new THREE.Matrix4().makeTranslation(s * 0.96, 0.42, z));
      const w = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 28); w.rotateZ(Math.PI / 2);
      b.add(w, dark, new THREE.Matrix4().makeTranslation(s * 0.86, 0.42, z));
      const hcap = new THREE.CylinderGeometry(0.19, 0.19, 0.31, 18); hcap.rotateZ(Math.PI / 2);
      b.add(hcap, trim, new THREE.Matrix4().makeTranslation(s * 0.87, 0.42, z));
    }
    b.add(RB(s * 0.64 - 0.2, 0.74, 2.26, s * 0.64 + 0.2, 0.92, 2.34, 0.03), lampW);
    b.add(RB(s * 0.86 - 0.08, 0.7, -2.5, s * 0.86 + 0.08, 0.98, -2.44, 0.02), lampR);
    b.add(RB(s * 0.97, 1.1, 0.42, s * 1.14, 1.24, 0.56, 0.03), body);                           // mirror
  }
  b.add(RB(-0.95, 0.4, -2.52, 0.95, 1.06, -2.42, 0.04), body);                // tailgate
  b.add(RB(-0.95, 0.6, -0.7, 0.95, 1.08, -0.6, 0.03), body);                  // bed front wall
  b.add(RB(-0.9, 1.6, -0.66, 0.9, 1.7, 0.2, 0.06), body);                    // roof
  b.add(boxGeo(V(-0.84, 1.585, -0.6), V(0.84, 1.6, 0.14), 0, true), head);    // headliner
  b.add(RB(-0.92, 1.06, -0.66, 0.92, 1.18, -0.58, 0.03), body);              // cab back wall below the rear window
  b.add(RB(-0.98, 0.34, 2.24, 0.98, 0.54, 2.42, 0.06), trim);                // bumpers
  b.add(RB(-0.98, 0.34, -2.62, 0.98, 0.5, -2.5, 0.05), trim);
  b.add(RB(-0.5, 0.6, 2.28, 0.5, 0.88, 2.36, 0.03), dark);                   // grille
  b.add(boxGeo(V(-0.46, 0.66, 2.355), V(0.46, 0.68, 2.365)), trim);
  b.add(boxGeo(V(-0.46, 0.78, 2.355), V(0.46, 0.8, 2.365)), trim);
  // interior: dash, gauges, wheel, bench seat, gear lever, buckle, window switch
  const gauge = lam("carGauge", () => ({ color: "#f4f1ea" }));
  const red = lam("carRed", () => ({ color: "#d8332a" }));
  b.add(RB(-0.86, 0.8, 0.34, 0.86, 1.06, 0.62, 0.07), dash);
  b.add(RB(-0.62, 1.0, 0.3, -0.18, 1.11, 0.46, 0.05), dash);
  for (const x of [-0.5, -0.3]) {
    const gg = new THREE.CircleGeometry(0.065, 24); gg.rotateX(-0.35); gg.rotateY(Math.PI);
    b.add(gg, gauge, new THREE.Matrix4().makeTranslation(x, 1.0, 0.335));
    b.add(boxGeo(V(x - 0.004, 0.99, 0.33), V(x + 0.004, 1.04, 0.334)), red);
  }
  const wheel = new THREE.TorusGeometry(0.17, 0.028, 10, 32); wheel.rotateX(-0.9);
  b.add(wheel, dark, new THREE.Matrix4().makeTranslation(-0.4, 0.94, 0.3));
  for (const a of [0, 2.1, -2.1]) { const c = Math.cos(a), sn = Math.sin(a); b.add(beamBetween(V(-0.4, 0.94, 0.3), V(-0.4 + 0.16 * sn, 0.94 + 0.16 * c * 0.62, 0.3 - 0.16 * c * 0.78), 0.016), dark); }
  b.add(beamBetween(V(-0.4, 0.94, 0.3), V(-0.4, 0.88, 0.42), 0.05), dark);
  b.add(RB(-0.8, 0.4, -0.52, 0.8, 0.56, 0.06, 0.05), seat);                  // bench cushion
  b.add(RB(-0.8, 0.52, -0.6, 0.8, 1.12, -0.46, 0.06), seat);                 // bench back
  for (const x of [-0.4, 0.4]) b.add(RB(x - 0.13, 1.12, -0.59, x + 0.13, 1.26, -0.49, 0.05), seat); // headrests
  b.add(beamBetween(V(0.05, 0.36, 0.22), V(0.05, 0.84, 0.16), 0.024), dark); // gear lever (floor shifter)
  b.add(new THREE.SphereGeometry(0.04, 12, 8), dark, new THREE.Matrix4().makeTranslation(0.05, 0.85, 0.16));
  b.add(boxGeo(V(-0.12, 1.585, 0.0), V(0.12, 1.6, 0.04)), dark);
  b.add(RB(-0.09, 1.46, 0.12, 0.09, 1.52, 0.15, 0.015), dark);              // rear-view mirror
  for (const sd of [-1, 1]) b.add(RB(sd * 0.8 - 0.05, 0.74, -0.5, sd * 0.8 + 0.05, 0.8, 0.3, 0.02), dash); // armrests
  b.add(RB(-0.83, 0.8, -0.38, -0.78, 0.825, -0.26, 0.008), dark);            // driver window switch
  b.add(RB(-0.32, 0.52, -0.06, -0.12, 0.6, 0.02, 0.015), dark);              // buckle receiver
  b.add(boxGeo(V(-0.24, 0.598, -0.04), V(-0.19, 0.608, 0.0)), red);
  b.build(g);
  const glass = GLASS();
  const glassG = [
    quad(V(-0.86, 1.07, 0.6), V(0.86, 1.07, 0.6), V(0.82, 1.6, 0.13), V(-0.82, 1.6, 0.13)),   // windscreen
    quad(V(0.84, 1.18, -0.62), V(-0.84, 1.18, -0.62), V(-0.84, 1.58, -0.62), V(0.84, 1.58, -0.62)), // rear window
    quad(V(0.92, 1.07, -0.5), V(0.92, 1.07, 0.58), V(0.86, 1.58, 0.13), V(0.86, 1.58, -0.5)), // passenger window
  ];
  for (const gg of glassG) { const m = new THREE.Mesh(gg, glass); m.layers.set(NOINK); m.renderOrder = 2; g.add(m); }
  const pane = new THREE.Mesh(quad(V(-0.92, 1.07, 0.58), V(-0.92, 1.07, -0.5), V(-0.86, 1.58, -0.5), V(-0.86, 1.58, 0.13)), glass);
  pane.layers.set(NOINK); pane.renderOrder = 2; g.add(pane);
  const wm = new THREE.MeshBasicMaterial({ color: "#8a6a3e", transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide });
  const wgeo = new THREE.PlaneGeometry(1.76, 1.16).rotateX(-Math.PI / 2).translate(0, 0, 0.0);
  const water = new THREE.Mesh(wgeo, wm);
  water.layers.set(NOINK); water.renderOrder = 3; g.add(water);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
  return { g, pane, water };
};
/** a small grey hatchback (closed, empty), swept past in shot 10 */
const buildSmallCar = () => {
  const g = new THREE.Group(), b = new Batch();
  const body = lam("smallCar", () => ({ color: "#c8423a", envMap: ENV.hdr.day, reflectivity: 0.1, combine: THREE.MixOperation }));
  const dark = lam("carDark", () => ({ color: "#2b2f3a" }));
  b.add(RB(-0.78, 0.22, -1.7, 0.78, 0.9, 1.7, 0.16), body);
  b.add(RB(-0.72, 0.85, -1.4, 0.72, 1.36, 0.45, 0.14), body);
  b.add(RB(-0.74, 0.95, -1.3, 0.74, 1.28, 0.35, 0.08), lam("smallGlass", () => ({ color: "#4e6f86" })));
  for (const s of [-1, 1]) for (const z of [-1.1, 1.1]) { const w = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 22); w.rotateZ(Math.PI / 2); b.add(w, dark, new THREE.Matrix4().makeTranslation(s * 0.74, 0.3, z)); }
  b.build(g);
  return g;
};
const poseObj = (o: THREE.Object3D, p: CarPose) => {
  o.position.set(p.x, p.y, p.z);
  o.rotation.order = "YZX";
  o.rotation.set(p.pitch, p.yaw, p.roll);
};

/** terrain: the valley profile groundH(x), uniform along z */
const valley = (x0: number, x1: number, z0: number, z1: number, nx: number, uScale: number, lift = 0) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, 1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, groundH(x) + lift); uv.setXY(i, (x - x0) / uScale, (p.getZ(i) - z0) / uScale); }
  g.computeVertexNormals();
  return g;
};
/** a road strip following the valley (x0..x1, z0..z1) */
const roadStrip = (x0: number, x1: number, z0: number, z1: number, y = 0.02, nx = 80, uScale = 6) => valley(x0, x1, z0, z1, nx, uScale, y);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<Light, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private bars!: THREE.Group; private truck: CarParts; private small: THREE.Group; private duck: THREE.Group; private boat: THREE.Group; private lamps: THREE.MeshBasicMaterial;
  private logs: THREE.Mesh[] = [];
  private water: THREE.Mesh; private under: THREE.Mesh; private underMat: THREE.ShaderMaterial;
  private rain: THREE.LineSegments; private rainPos: Float32Array;
  private motes: THREE.Points;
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
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), storm: [0, 1, 2, 3].map((k) => cloudHD(k + 4, FL_LOOK.storm.cloud)) };
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.3 + 0.2 * Math.sin(i * 5), d = 520 + (i % 3) * 90;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 170 + (i % 5) * 50;
      m.position.set(Math.cos(a) * d, 60 + (i % 5) * 30, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- terrain, road, home ----
    const b = new Batch();
    const grass = lam("grassPH", () => ({ map: grassHD(), normalMap: ENV.tex["aerial_grass_rock_nor_gl_1k.jpg"], normalScale: new THREE.Vector2(0.9, 0.9) }));
    const mud = lam("mudPH", () => pbr("coast_sand_01", new THREE.Color(0.78, 0.62, 0.44), 0.9));
    const asph = lam("asphaltPH", () => pbr("asphalt_02", new THREE.Color(0.95, 0.95, 1.0), 0.8));
    const gravel = lam("gravel", () => pbr("coast_sand_01", new THREE.Color(0.95, 0.9, 0.82), 0.7));
    const paintW = lam("lineW", () => ({ color: "#ecebe4" })), paintY = lam("lineY", () => ({ color: "#e8b62a" }));
    const wood = lam("postWood", () => ({ color: "#7a5236" }));
    // grass on the valley sides, mud on the valley floor (under the water)
    for (const [x0, x1] of [[-320, -11.5], [11.5, 320]] as const) b.add(valley(x0, x1, -320, 420, 80, 4), grass);
    b.add(valley(-11.5, 11.5, -320, 420, 46, 4, -0.01), mud);
    // road with shoulders, edge lines and a dashed centre line; the pavement is torn out at the bottom of the dip
    const road = (x0: number, x1: number) => {
      b.add(roadStrip(x0, x1, -3.4, 3.4, 0.03, Math.max(4, Math.round((x1 - x0) / 0.7))), asph);
      b.add(roadStrip(x0, x1, -4.3, -3.4, 0.015, Math.max(4, Math.round((x1 - x0) / 0.7))), gravel);
      b.add(roadStrip(x0, x1, 3.4, 4.3, 0.015, Math.max(4, Math.round((x1 - x0) / 0.7))), gravel);
      for (const z of [-3.15, 3.15]) b.add(roadStrip(x0, x1, z - 0.06, z + 0.06, 0.045, Math.max(4, Math.round((x1 - x0) / 0.7))), paintW);
    };
    road(-320, -3.6); road(3.2, 320);
    b.add(roadStrip(-3.6, 3.2, -3.4, -0.7, 0.03, 10), asph); // the upstream half survives at the bottom
    for (let x = -318; x < 318; x += 4.5) if (x < -3.6 || x > 3.2) b.add(roadStrip(x, x + 2.3, -0.07, 0.07, 0.045, 3), paintY);
    // torn pavement: broken slabs tipped into the hole, chunks of road base
    const slab = (x: number, z: number, w: number, d: number, rx: number, rz: number, yaw: number) => {
      const g0 = new THREE.BoxGeometry(w, 0.16, d);
      b.add(g0, asph, new THREE.Matrix4().compose(V(x, groundH(x) - 0.12, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, yaw, rz)), V(1, 1, 1)));
    };
    slab(-2.6, 0.1, 1.6, 1.2, 0.35, 0.1, 0.2); slab(-0.8, 0.6, 1.4, 1.5, -0.45, 0.2, -0.3); slab(1.2, 0.3, 1.8, 1.1, 0.28, -0.25, 0.5);
    slab(0.2, 2.2, 1.2, 1.0, 0.6, 0.1, 1.1); slab(2.4, 1.9, 1.0, 0.9, -0.3, 0.4, -0.6); slab(-1.9, 2.6, 1.3, 1.0, 0.2, -0.5, 0.4);
    for (let i = 0; i < 14; i++) { const x = -3 + ((i * 0.53) % 6), z = -0.4 + ((i * 0.37) % 4); b.add(new THREE.DodecahedronGeometry(0.12 + 0.06 * (i % 3), 0), gravel, new THREE.Matrix4().makeTranslation(x, groundH(x) - 0.15, z)); }
    // fence posts + wire along both sides of the road, utility poles with wires
    for (let x = -120; x < 120; x += 4.2) for (const z of [-6.2, 6.2]) {
      if (Math.abs(x) < 11 && z > 0) continue; // washed away downstream
      if (Math.abs(x - HOME_X) < 15) continue;
      const y = groundH(x);
      b.add(beamBetween(V(x, y - 0.1, z), V(x, y + 1.15, z), 0.1), wood);
      if (!(Math.abs(x + 2.1) < 11 && z > 0)) for (const h of [0.6, 1.0]) b.add(beamBetween(V(x, y + h, z), V(x + 4.2, groundH(x + 4.2) + h, z), 0.015), lam("wire", () => ({ color: "#4a4a50" })));
    }
    const pole = lam("pole", () => ({ color: "#6b5038" }));
    for (let x = -150; x < 150; x += 32) {
      if (Math.abs(x - HOME_X) < 16) continue; // keep the poles out of the driveway shots
      const y = groundH(x), z = -8.5;
      b.add(beamBetween(V(x, y - 0.5, z), V(x, y + 8.5, z), 0.26), pole);
      b.add(beamBetween(V(x, y + 8.0, z - 1.0), V(x, y + 8.0, z + 1.0), 0.14), pole);
      for (const dz of [-0.85, 0.85]) b.add(beamBetween(V(x, y + 8.08, z + dz), V(x + 32, groundH(x + 32) + 8.08, z + dz), 0.03), lam("wire", () => ({ color: "#4a4a50" })));
    }
    // reeds + bushes along the valley edges, trees on the slopes and standing in the flooded field
    const reed = lam("reed", () => ({ color: "#6f8f3a" })), reed2 = lam("reed2", () => ({ color: "#8aa64a" }));
    for (let i = 0; i < 120; i++) {
      const r1 = Math.sin(i * 91.7) * 0.5 + 0.5, r2 = Math.sin(i * 47.3 + 2) * 0.5 + 0.5;
      const x = (i % 2 ? 1 : -1) * (10.6 + r1 * 2.2), z = -60 + r2 * 140, h = 0.8 + 0.7 * ((i * 7) % 5) / 4;
      if (Math.abs(z) < 5) continue;
      for (let k = 0; k < 4; k++) {
        const g0 = new THREE.ConeGeometry(0.035, h * (0.75 + 0.1 * k), 4); g0.translate(0, h * 0.4, 0);
        b.add(g0, k % 2 ? reed : reed2, new THREE.Matrix4().makeTranslation(x + 0.12 * Math.sin(i + k * 2), groundH(x) - 0.05, z + 0.1 * Math.cos(i * 2 + k)));
      }
    }
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1, x = side * (14 + ((i * 37) % 60) * 0.9), z = -70 + ((i * 53) % 190);
      if (Math.abs(z) < 9 && Math.abs(x) < 40) continue;
      if (x < HOME_X + 12 && x > HOME_X - 12 && z < 2 && z > -22) continue;
      prop(b, {}, i % 3 ? "tree_oak" : "tree_cone", x, groundH(x), z, 6 + ((i * 3) % 5), i);
    }
    for (const [x, z, h] of [[TREE[0], TREE[2], 8], [-7.5, 31, 7], [3.5, 26, 7.5], [6.8, 40, 8], [-1.5, 46, 7]] as const) prop(b, {}, "tree_oak", x, groundH(x), z, h, Math.round(x * 3));
    for (let i = 0; i < 18; i++) { const x = (i % 2 ? 1 : -1) * (12.5 + (i % 4) * 2.2), z = -30 + i * 6.5; if (Math.abs(z) < 6) continue; prop(b, {}, "plant_bush", x, groundH(x), z, 0.9, i); }
    // far hills
    for (let i = 0; i < 10; i++) {
      const hg = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      const z = -250 + i * 60, r = 70 + 30 * ((i * 7) % 3), h = 22 + 14 * ((i * 5) % 3);
      for (const sd of [1]) b.add(hg, lam("hill" + (i % 3), () => ({ color: ["#6aa955", "#5d9c4c", "#77b25e"][i % 3] })), new THREE.Matrix4().compose(V(sd * (230 + 40 * Math.sin(i)), 0.5, z), new THREE.Quaternion(), V(r, h, r * 0.7)));
    }
    // Dave's place: house, gravel driveway, mailbox, picket fence
    house(b, HOME_X - 1, -14.5, 0, 9, 6.5, 3.4, 1, groundH(HOME_X));
    b.add(roadStrip(HOME_X - 3, HOME_X + 3, -10.6, -4.3, 0.02, 4), gravel);
    b.add(beamBetween(V(HOME_X + 4.2, groundH(HOME_X), -4.7), V(HOME_X + 4.2, groundH(HOME_X) + 1.05, -4.7), 0.09), wood);
    b.add(RB(HOME_X + 4.0, groundH(HOME_X) + 1.05, -4.95, HOME_X + 4.4, groundH(HOME_X) + 1.3, -4.45, 0.08), lam("mailbox", () => ({ color: "#3a6fb5" })));
    for (let x = HOME_X - 12; x < HOME_X + 12; x += 0.55) if (Math.abs(x - HOME_X) > 3.4) b.add(RB(x - 0.05, groundH(x), -4.9, x + 0.05, groundH(x) + 0.85, -4.84, 0.02), lam("picket", () => ({ color: "#f4f1ea" })));
    b.add(boxGeo(V(HOME_X - 12, groundH(HOME_X) + 0.6, -4.9), V(HOME_X - 3.4, groundH(HOME_X) + 0.66, -4.86)), lam("picket", () => ({ color: "#f4f1ea" })));
    b.add(boxGeo(V(HOME_X + 3.4, groundH(HOME_X) + 0.6, -4.9), V(HOME_X + 12, groundH(HOME_X) + 0.66, -4.86)), lam("picket", () => ({ color: "#f4f1ea" })));
    // depth gauge post at the water's edge
    {
      const [px, , pz] = POST, y = groundH(px);
      b.add(boxGeo(V(px - 0.07, y - 0.4, pz - 0.07), V(px + 0.07, y + 1.75, pz + 0.07)), wood);
      const gm = new THREE.MeshLambertMaterial({ map: gaugeTex() });
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 1.6), gm); gp.position.set(px - 0.08, y + 0.8, pz); gp.rotation.y = -Math.PI / 2; R.add(gp);
      const gp2 = gp.clone(); gp2.position.set(px, y + 0.8, pz + 0.08); gp2.rotation.y = 0; R.add(gp2);
    }
    // warning sign + U-turn plate on a post
    {
      const [sx, , sz] = SIGN, y = groundH(sx);
      b.add(beamBetween(V(sx, y - 0.2, sz), V(sx, y + 2.6, sz), 0.08), lam("signPost", () => ({ color: "#9aa0a8" })));
      const s1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: signTex(), transparent: true, side: THREE.DoubleSide }));
      s1.position.set(sx - 0.05, y + 2.2, sz); s1.rotation.y = -Math.PI / 2 - 0.35; R.add(s1);
      const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: uturnTex(), side: THREE.DoubleSide }));
      s2.position.set(sx - 0.05, y + 1.4, sz); s2.rotation.y = -Math.PI / 2 - 0.35; R.add(s2);
      for (const m of [s1, s2]) m.layers.set(NOINK);
    }
    // barricades across the lane at the water's edge, amber lamps on top
    const stripe = new THREE.MeshLambertMaterial({ map: stripeTex() });
    const bars = new THREE.Group(); R.add(bars); this.bars = bars; const bb = new Batch();
    this.lamps = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.3) });
    for (const dz of [-2.4, 0.6, 3.0]) {
      const [bx, , bz0] = BARRIER, bz = bz0 + dz, y = groundH(bx);
      for (const sd of [-1, 1]) {
        bb.add(beamBetween(V(bx + sd * 0.35, y, bz - 0.75), V(bx, y + 1.1, bz - 0.75), 0.06), lam("barLeg", () => ({ color: "#f4f1ea" })));
        bb.add(beamBetween(V(bx + sd * 0.35, y, bz + 0.75), V(bx, y + 1.1, bz + 0.75), 0.06), lam("barLeg", () => ({ color: "#f4f1ea" })));
      }
      for (const h of [0.55, 0.95]) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 1.8), stripe); pl.position.set(bx - 0.2 * (1.1 - h), y + h, bz); bars.add(pl);
        const pl2 = pl.clone(); pl2.position.x = bx + 0.2 * (1.1 - h); bars.add(pl2);
      }
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 14), this.lamps); lamp.position.set(bx, y + 1.25, bz - 0.7); lamp.layers.set(NOINK); bars.add(lamp);
    }
    bb.build(bars);
    b.build(R);

    // ---- flood water: brown, flowing toward +z, the truck's cab cut out ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
      carInv: { value: new THREE.Matrix4() }, wSky: { value: new THREE.Color() }, wSun: { value: new THREE.Vector3(0, 1, 0) }, wFoam: { value: 1 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.FrontSide });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "flood1";
    const wg = new THREE.PlaneGeometry(23.2, 740, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, 50);
    this.water = new THREE.Mesh(wg, waterM); this.water.receiveShadow = true; R.add(this.water);
    this.underMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uFog: { value: new THREE.Color("#5e4a30") } },
      vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uT; uniform vec3 uFog; varying vec3 vW;
        void main(){ float d = length(vW - cameraPosition); vec2 p = vW.xz * 0.9 + vec2(0.0, -uT * 1.2);
          float r = sin(p.x * 2.1 + sin(p.y * 1.3)) * sin(p.y * 2.4 + sin(p.x * 1.1));
          vec3 c = vec3(0.62, 0.52, 0.36) + 0.12 * smoothstep(0.5, 0.95, abs(r));
          gl_FragColor = vec4(mix(uFog, c, exp(-d / 6.0)), 1.0); }`,
      side: THREE.FrontSide, fog: false,
    });
    const ug = new THREE.PlaneGeometry(23.2, 740, 1, 1).rotateX(Math.PI / 2).translate(0, -0.005, 50);
    this.under = new THREE.Mesh(ug, this.underMat); this.under.layers.set(NOINK); R.add(this.under);
    const mp: number[] = [];
    for (let i = 0; i < 600; i++) { const r = (k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; mp.push(-9 + 18 * r(1), -1.1 + 1.1 * r(2), -6 + 14 * r(3)); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(mp, 3));
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: "#c9a878", size: 0.03, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
    this.motes.layers.set(NOINK); this.motes.frustumCulled = false; R.add(this.motes);
    // floating branches carried downstream
    const logM = lam("log", () => ({ color: "#5e4430" }));
    for (let i = 0; i < 9; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.2 + 0.5 * (i % 3), 8).rotateZ(Math.PI / 2), logM);
      lg.castShadow = false; this.logs.push(lg); R.add(lg);
    }

    // ---- rain: streaks in a box around the camera ----
    const N = 2600;
    this.rainPos = new Float32Array(N * 6);
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(this.rainPos, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#dfe7ef", transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
    this.rain.layers.set(NOINK); this.rain.frustumCulled = false; this.rain.renderOrder = 7; R.add(this.rain);

    // ---- vehicles + props ----
    this.truck = buildTruck(); R.add(this.truck.g);
    this.small = buildSmallCar(); R.add(this.small);
    this.duck = new THREE.Group();
    {
      const y = lam("duck", () => ({ color: "#f6c51e" })), o = lam("beak", () => ({ color: "#ef7a1e" })), k = lam("eye", () => ({ color: "#1c1c22" }));
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14).scale(1.25, 0.8, 1), y); body.position.y = 0.04;
      const headM = new THREE.Mesh(new THREE.SphereGeometry(0.065, 18, 12), y); headM.position.set(0.07, 0.14, 0);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 10).rotateZ(-Math.PI / 2), o); beak.position.set(0.14, 0.13, 0);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 8).rotateZ(Math.PI / 2 + 0.6), y); tail.position.set(-0.13, 0.09, 0);
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), k); e1.position.set(0.11, 0.165, 0.035);
      const e2 = e1.clone(); e2.position.z = -0.035;
      this.duck.add(body, headM, beak, tail, e1, e2); this.duck.scale.setScalar(1.6); R.add(this.duck);
    }
    this.boat = new THREE.Group();
    {
      const orange = lam("boatTube", () => ({ color: "#ef6a1e" })), grey = lam("boatFloor", () => ({ color: "#5a5f6a" })), blk = lam("motor", () => ({ color: "#22252c" }));
      for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 2.6, 6, 14).rotateX(Math.PI / 2), orange); t.position.set(sd * 0.72, 0.22, 0); this.boat.add(t); }
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.24, 10, 20, Math.PI).rotateX(Math.PI / 2), orange); bow.position.set(0, 0.22, 1.3); this.boat.add(bow);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 2.9), grey); fl.position.set(0, 0.06, 0); this.boat.add(fl);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.08), grey); tr.position.set(0, 0.25, -1.48); this.boat.add(tr);
      const mo = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.5, 0.42, 3, 0.08), blk); mo.position.set(0, 0.6, -1.66); this.boat.add(mo);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.12), blk); sh.position.set(0, 0.05, -1.7); this.boat.add(sh);
      this.boat.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      R.add(this.boat);
    }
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
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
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
    const flooded = s.place !== "home";
    const underwater = s.place === "under" || (s.place !== "inside" && flooded && cam.position.y < 0 && Math.abs(cam.position.x) < 11.5);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = s.place === "inside" ? THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95) : THREE.MathUtils.clamp(dist * 1.9 + 14, 16, 150);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    if (underwater) { TONE.uLitCol.value.set(1.15, 1.0, 0.78); TONE.uShadeCol.value.set(0.5, 0.42, 0.3); CHAR.uCharTint.value.set(1.0, 0.9, 0.72); }
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (underwater) { untone("#8a7350", this.fog.color); this.fog.near = 2.0; this.fog.far = 20; }
    else { untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; }
    scene.fog = this.fog; scene.background = underwater ? this.fog.color : null;
    this.underMat.uniforms.uT.value = t; (this.underMat.uniforms.uFog.value as THREE.Color).copy(this.fog.color);
    this.sky.visible = !underwater; this.under.visible = underwater;
    this.water.visible = flooded;
    this.motes.visible = underwater; this.motes.position.set(0.04 * Math.sin(t * 0.4) + cam.position.x * 0, 0, (t * 1.1) % 2);
    const showSun = s.light === "golden" && !underwater;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i]; m.visible = !underwater;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      const mm = m.material as THREE.MeshBasicMaterial; mm.map = this.cloudMaps[s.light][i % 4];
      mm.color.setScalar(s.light === "storm" ? 0.95 : 1.1);
    }
    const W = this.WU;
    const gold = s.light === "golden";
    untone(gold ? "#8a6a48" : "#7c6343", W.wNearC.value); untone(gold ? "#7a5c40" : "#6d5639", W.wMidC.value); untone(gold ? "#c99a74" : "#8a7458", W.wFarC.value);
    untone(gold ? "#e8c49a" : "#b5a17e", W.wCrest.value); untone("#4e3c26", W.wTrough.value); untone(gold ? "#ffe2b0" : "#d8dde3", W.wGlint.value);
    W.wShade.value.set(0.62, 0.6, 0.62); W.wTime.value = t;
    untone(L.fog, W.wSky.value); (W.wSun.value as THREE.Vector3).copy(sunDir);
    this.bars.visible = hasTag(s, "walker") || id === 21;
    // amber lamps flash (alternating, 1.5 Hz)
    this.lamps.color.setRGB(...((Math.floor(t * 3) % 2 ? [3.2, 1.7, 0.3] : [0.7, 0.35, 0.08]) as [number, number, number]));

    // ---- vehicles ----
    for (const k of ["truckBody", "smallCar"]) { const bm = lam(k, () => ({})); const e2 = ENV.hdr[gold ? "golden" : "day"]; if (e2 && bm.envMap !== e2) bm.envMap = e2; }
    const p = poseOf(s, t);
    poseObj(this.truck.g, p);
    const showTruck = !hasTag(s, "nocar");
    this.truck.g.visible = showTruck;
    this.truck.g.updateMatrixWorld(true);
    (W.carInv.value as THREE.Matrix4).copy(this.truck.g.matrixWorld).invert();
    if (!showTruck) (W.carInv.value as THREE.Matrix4).makeTranslation(0, -1000, 0);
    const alt = hasTag(s, "alt");
    const lvl = alt ? 0 : cabinWater(ph);
    this.truck.water.position.y = lvl; this.truck.water.visible = !alt && ph > T_TWELVE - 0.5 && lvl > 0.3 && flooded;
    this.truck.pane.position.y = -winDown(tau) * (s.place === "inside" || hasTag(s, "climb") || hasTag(s, "rescue") ? 1 : 0) - (hasTag(s, "rescue") ? 0.42 : 0);
    this.small.visible = hasTag(s, "small");
    if (this.small.visible) poseObj(this.small, smallCar(tau));
    this.duck.visible = hasTag(s, "duck");
    if (this.duck.visible) { const k = 0.66; this.duck.position.set(p.x + (cam.position.x - p.x) * k - 0.35 + 0.05 * Math.sin(t * 1.3), 0.0 + 0.03 * Math.sin(t * 2.6), p.z + (cam.position.z - p.z) * k + 0.1 * Math.sin(t * 0.9)); this.duck.rotation.set(0.08 * Math.sin(t * 2.2), -0.6 + 0.2 * Math.sin(t * 0.7), 0.06 * Math.sin(t * 1.9)); }
    void DUCK0;
    this.boat.visible = hasTag(s, "rescue") || hasTag(s, "cta");
    if (hasTag(s, "cta")) { this.boat.position.set(-11.4, groundH(-11.4) + 0.05, 17.2); this.boat.rotation.set(0, 0.9, 0.06); }
    else if (this.boat.visible) { const bp = boatAt(tau); this.boat.position.set(bp.x, -0.08 + 0.03 * Math.sin(t * 2.3), bp.z); this.boat.rotation.set(0.02 * Math.sin(t * 1.7), bp.yaw, 0.02 * Math.sin(t * 2.1)); }
    // branches drift with the current
    for (let i = 0; i < this.logs.length; i++) {
      const lg = this.logs[i]; lg.visible = flooded && !gold || (gold && i < 4);
      const x = -8 + ((i * 3.7) % 15), z = -14 + (((t * 1.3 + i * 7.3) % 40));
      lg.position.set(x, 0.02 + 0.02 * Math.sin(t * 2 + i), z); lg.rotation.set(0, i * 1.3 + 0.1 * t, 0);
    }

    // ---- rain ----
    const raining = s.light === "storm" && !underwater;
    this.rain.visible = raining;
    if (raining) {
      const P = this.rainPos, n = P.length / 6, cp = cam.position, fwd = V(0, 0, -1).applyQuaternion(cam.quaternion);
      const box = s.place === "inside" ? 5 : 14;
      for (let i = 0; i < n; i++) {
        const h = (k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
        const x = cp.x + fwd.x * box * 0.6 + (h(1) - 0.5) * box * 2, z = cp.z + fwd.z * box * 0.6 + (h(2) - 0.5) * box * 2;
        const y = cp.y + box * 0.8 - ((t * 9 + h(3) * box * 2) % (box * 1.6));
        const len = 0.42;
        P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z;
        P[i * 6 + 3] = x + 0.06; P[i * 6 + 4] = y - len; P[i * 6 + 5] = z + 0.03;
      }
      (this.rain.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.rain.material as THREE.LineBasicMaterial).opacity = s.place === "inside" ? 0.35 : 0.5;
    }

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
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
      a.mesh.castShadow = L.actorShadow && !underwater;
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
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    void T_LIFT; void LANE; void clamp01;
    return focus;
  }
}

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;
uniform mat4 carInv;
uniform vec3 wSky, wSun; uniform float wFoam;
float wN(vec2 p){ return sin(p.x * 1.7 + sin(p.y * 1.3 - wTime * 1.4)) * sin(p.y * 2.1 - wTime * 2.6 + sin(p.x * 0.9)); }`;
const WATER_COL = `
  vec3 cl = (carInv * vec4(vWP, 1.0)).xyz;               // no water surface inside the pickup's cab
  if (abs(cl.x) < 0.92 && cl.y > 0.34 && cl.y < 1.62 && cl.z > -0.62 && cl.z < 0.6) discard;
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz * vec2(1.0, 0.55) + vec2(0.0, -1.6 * wTime);   // flow toward +z: marks stretched along the current
  vec4 mk = mix(texture2D(wNearTex, wp / 6.0), texture2D(wFarTex, wp / 30.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.55);
  wc = mix(wc, wCrest, mk.r * 0.8);
  vec2 rp = vWP.xz * vec2(1.4, 0.8);
  vec3 rn = normalize(vec3(wN(rp + vec2(0.07, 0.0)) - wN(rp), 5.0, wN(rp + vec2(0.0, 0.07)) - wN(rp)));
  vec3 vd = normalize(wV);
  float fres = pow(1.0 - clamp(dot(-vd, rn), 0.0, 1.0), 4.0);
  wc = mix(wc, wSky, clamp(fres * 0.5, 0.0, 0.3));
  vec3 rr = reflect(vd, rn);
  float gl = pow(max(dot(rr, normalize(wSun)), 0.0), 160.0) * (1.0 - smoothstep(30.0, 120.0, wd));
  wc += wGlint * gl * 0.8;
  // streaks of foam along the current, foam at the water's edge on the road and round the truck
  float streak = smoothstep(0.82, 0.98, sin(vWP.x * 3.1 + 2.0 * sin(vWP.z * 0.35 - wTime * 1.2)) * 0.5 + 0.5) * smoothstep(0.3, 0.9, abs(wN(vWP.xz * vec2(0.6, 0.25))));
  wc = mix(wc, vec3(0.86, 0.8, 0.7), streak * 0.35);
  float edge = 1.0 - smoothstep(0.0, 0.5, 11.2 - abs(vWP.x) + 0.15 * wN(vWP.xz * 3.0));
  wc = mix(wc, vec3(0.88, 0.82, 0.72), edge * 0.5);
  vec2 cq = vec2(max(abs(cl.x) - 1.0, 0.0), max(abs(cl.z + 0.1) - 2.55, 0.0));
  float cd = length(cq);
  float foam = 0.65 * wFoam * (1.0 - smoothstep(0.0, 0.3, cd + 0.06 * wN(vWP.xz * 4.0))) * step(0.2, cl.y + 0.6) * step(cl.y, 1.8);
  foam *= 0.55 + 0.45 * smoothstep(0.2, 0.8, abs(wN(vWP.xz * 6.0)));
  wc = mix(wc, vec3(0.92, 0.88, 0.8), clamp(foam, 0.0, 0.6));
  diffuseColor.rgb = wc;`;
void ([] as V3[]);
