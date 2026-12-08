// The lake as one three.js scene: sky, bank, dock, boathouse, trees, far hills, the lake surface (with the cabin
// cut out of it), the underside of the surface + lake bed for underwater shots, the family car (hollow cabin,
// seats, dash, glass, cabin water, belt, crack decal), the test barge + crane + grey test car, and the cast.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, prop, house, quad } from "../bridge/build";
import { ctex, planksHD, beamHD, grassHD, waterNear, waterFar, cloudHD } from "../bridge/paint";
import { Pen, STYLE } from "../bridge/toon";
import { CARD_K } from "../bridge/cardshade";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, LFB, twoTone, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { stage } from "./cast";
import { fxCrack } from "./draw";
import { FPS, SHOTS, camAt, carPose, carWorld, cabinWater, winDown, CarPose, ShotDef, BANK, DOCK_Y, DOCK_END, SITE, testCarY,
  T_BELT, T_CRACK, T_SMASH, clamp01, V3 } from "./story";

// v6: free CC0 assets from Poly Haven (public/lake/env): two HDRI skies (reflections on paint + glass) and PBR
// texture sets for the dock planks, the grass bank and the sandy shore / lake bed. Characters stay flat cartoon cards.
import { staticFile } from "remotion";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const ENV: { tex: Record<string, THREE.Texture>; hdr: Record<string, THREE.Texture> } = { tex: {}, hdr: {} };
export const loadKit = async () => {
  const tl = new THREE.TextureLoader(), hl = new RGBELoader();
  const T = (n: string, srgb: boolean) => tl.loadAsync(staticFile("lake/env/" + n)).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; ENV.tex[n] = t; });
  const H = (k: string, n: string) => hl.loadAsync(staticFile("lake/env/" + n)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; ENV.hdr[k] = t; });
  const sets = ["weathered_planks", "aerial_grass_rock", "coast_sand_01"];
  await Promise.all([
    ...sets.flatMap((a) => [T(a + "_diff_1k.jpg", true), T(a + "_nor_gl_1k.jpg", false)]),
    H("day", "kloofendal_48d_partly_cloudy_puresky_2k.hdr"), H("golden", "spruit_sunrise_2k.hdr"),
  ]);
  return {} as Kit;
};
/** a PBR set as Lambert params (diffuse tinted toward the house palette + normal map), repeated by the geometry's UVs */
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
const sandTex = () => ctex("lakeSand", 512, 512, (g, r) => {
  g.fillStyle = "#cdb98a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,100,70,0.18)" : "rgba(255,245,215,0.2)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); g.fill(); }
});
const crackTex = () => ctex("crack", 600, 600, (g) => fxCrack(new Pen(g), 1));

// v7 look (from the "Version Six" study): rich sunset, no close haze, no pink sky; lake-only copies of the presets
const LAKE_LIGHTS: typeof LIGHTS = { day: { ...LIGHTS.day, el: 30, fogNear: 140, fogFar: 1100 }, golden: { ...LIGHTS.golden,
  lit: [1.62, 0.9, 0.38], shade: [0.2, 0.17, 0.34], charTint: [1.0, 0.86, 0.7], sideTint: [0.82, 0.76, 0.95],
  fog: "#f6a65a", fogNear: 140, fogFar: 760, sky: "#ffc890", ground: "#7a5a50", sunDisc: "#ffd27a" } };
const LAKE_LOOK: typeof LOOK = { day: LOOK.day, golden: { ...LOOK.golden,
  sky: { c: ["#ffbe4a", "#ff9530", "#e8622a", "#8a3a6a", "#3e2a6c"], e: [0, 4, 10, 20, 40] },
  water: { ...LOOK.golden.water, far: "#f0a462", crest: "#ffb878", glint: "#fff0c0" } } };
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 2: { az: 110 }, 13: { az: 40, el: 12 }, 14: { az: 40, el: 12 }, 22: { az: -35, el: 14 }, 23: { az: -35, el: 14 }, 24: { az: -35, el: 14 } };

/** horizontal quad (facing up, or down with flip) */
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u = 1, v = 1, flip = false) => {
  const g = new THREE.BufferGeometry();
  const P = flip ? [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1] : [x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0];
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, flip ? -1 : 1, 0]).flat(), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
};

// ---------------- the car ----------------
type CarParts = { g: THREE.Group; pane: THREE.Mesh; water: THREE.Mesh; belt: THREE.Mesh; crack: THREE.Mesh };
const GLASS = () => {
  const m = new THREE.MeshBasicMaterial({ color: "#5f9fbf", transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide, envMap: ENV.hdr.day, reflectivity: 0.18, combine: THREE.MixOperation }); // v8: tinted, reads as glass
  return m;
};
const buildCar = (paint: string, key: string, interior: boolean): CarParts => {
  const g = new THREE.Group(), b = new Batch();
  const body = lam("car" + key, () => ({ color: paint, envMap: ENV.hdr.day, emissive: key === "red" ? "#6e1206" : "#000000", reflectivity: 0.1, combine: THREE.MixOperation })); // v8: less sky in the paint (it washed red to lavender)
  const dark = lam("carDark", () => ({ color: "#2b2f3a" }));
  const trim = lam("carTrim", () => ({ color: "#e4e8ee", envMap: ENV.hdr.day, reflectivity: 0.55, combine: THREE.MixOperation })); // chrome
  const seat = lam("carSeat", () => ({ color: "#5b4a6a" }));
  const dash = lam("carDash", () => ({ color: "#3d4250" }));
  const lampW = lam("carLamp", () => ({ color: "#fff4c8" }));
  const lampR = lam("carTail", () => ({ color: "#e0423a" }));
  const floor = lam("carFloor", () => ({ color: "#4a4f5c" }));
  // v8.2 solid body: rounded panels (no creases for the ink pass), thick pillars, a real roof with a headliner,
  // wheel arches, rocker strips, mirrors; the cabin stays hollow for the inside shots
  const head = lam("carHeadliner", () => ({ color: "#efe4d2" }));
  const RB = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.06) => {
    const g0 = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01));
    return g0.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  };
  const post = (a: THREE.Vector3, c: THREE.Vector3, w: number, d: number) => {
    const g0 = new RoundedBoxGeometry(w, a.distanceTo(c) + 0.04, d, 3, Math.min(w, d) * 0.45);
    return g0.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()), V(1, 1, 1)));
  };
  b.add(RB(-0.9, 0.24, 0.55, 0.9, 0.9, 2.16, 0.12), body);                 // hood + front
  b.add(RB(-0.86, 0.84, 1.2, 0.86, 0.93, 2.06, 0.05), body);                // hood crown
  b.add(RB(-0.9, 0.24, -2.16, 0.9, 0.96, -1.5, 0.12), body);                // trunk
  b.add(boxGeo(V(-0.86, 0.22, -1.55), V(0.86, 0.3, 0.6), 0, true), floor);
  for (const s of [-1, 1]) {
    b.add(RB(s < 0 ? -0.92 : 0.82, 0.24, -1.56, s < 0 ? -0.82 : 0.92, 0.97, 0.62, 0.05), body); // door skins (10 cm thick)
    b.add(RB(s < 0 ? -0.83 : 0.77, 0.55, -1.5, s < 0 ? -0.77 : 0.83, 0.95, 0.55, 0.03), seat);  // door card inside
    b.add(boxGeo(V(s * 0.925 - 0.006, 0.78, -0.2), V(s * 0.925 + 0.006, 0.81, -0.06)), dark); // handles
    b.add(boxGeo(V(s * 0.925 - 0.006, 0.78, -1.2), V(s * 0.925 + 0.006, 0.81, -1.06)), dark);
    b.add(boxGeo(V(s * 0.926 - 0.004, 0.3, -0.47), V(s * 0.926 + 0.004, 0.95, -0.44)), dark); // door seam
    b.add(RB(s * 0.93 - 0.03, 0.22, -1.5, s * 0.93 + 0.03, 0.34, 0.55, 0.02), dark);         // rocker
    // thick pillars: A (raked), B, C
    b.add(post(V(s * 0.86, 0.95, 0.6), V(s * 0.79, 1.43, 0.1), 0.11, 0.12), body);
    b.add(RB(s * 0.84 - 0.06, 0.95, -0.52, s * 0.84 + 0.06, 1.44, -0.4, 0.04), body);
    b.add(post(V(s * 0.86, 0.95, -1.56), V(s * 0.79, 1.43, -1.3), 0.12, 0.22), body);
    // roof side rails (window frame tops)
    b.add(RB(s * 0.8 - 0.05, 1.38, -1.36, s * 0.8 + 0.05, 1.47, 0.14, 0.04), body);
    // wheels in dark arches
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
    // wing mirror
    b.add(RB(s * 0.92, 0.98, 0.42, s * 1.08, 1.1, 0.56, 0.03), body);
  }
  b.add(RB(-0.86, 1.42, -1.44, 0.86, 1.52, 0.2, 0.06), body);              // roof slab
  b.add(boxGeo(V(-0.8, 1.405, -1.38), V(0.8, 1.425, 0.14), 0, true), head);  // headliner (seen from inside)
  for (const s of [-1, 1]) b.add(boxGeo(V(s * 0.93 - 0.012, 0.95, -1.5), V(s * 0.93 + 0.012, 0.99, 0.6)), trim); // chrome beltline
  b.add(RB(-0.94, 0.25, 2.1, 0.94, 0.43, 2.26, 0.06), trim); // bumpers
  b.add(RB(-0.94, 0.25, -2.26, 0.94, 0.43, -2.1, 0.06), trim);
  b.add(RB(-0.36, 0.5, 2.13, 0.36, 0.69, 2.2, 0.03), dark); // grille
  if (interior) {
    // v8.3 interior: moulded dash with a binnacle + two gauges, centre console with a gear lever, glovebox seam, padded
    // seats (cushion, back, headrest) with piping, door armrests with handle + window switch, a rear-view mirror
    const gauge = lam("carGauge", () => ({ color: "#f4f1ea" }));
    const red = lam("carRed", () => ({ color: "#d8332a" }));
    const pipe = lam("carPipe", () => ({ color: "#3e3150" }));
    b.add(RB(-0.82, 0.7, 0.34, 0.82, 0.96, 0.62, 0.07), dash);
    b.add(RB(-0.62, 0.9, 0.3, -0.18, 1.01, 0.46, 0.05), dash);                 // binnacle hood over the gauges
    for (const x of [-0.5, -0.3]) {
      const gg = new THREE.CircleGeometry(0.065, 24); gg.rotateX(-0.35); gg.rotateY(Math.PI);
      b.add(gg, gauge, new THREE.Matrix4().makeTranslation(x, 0.9, 0.335));
      b.add(boxGeo(V(x - 0.004, 0.89, 0.33), V(x + 0.004, 0.94, 0.334)), red);   // needles
    }
    b.add(boxGeo(V(0.12, 0.76, 0.335), V(0.7, 0.765, 0.34)), dark);            // glovebox seam
    b.add(boxGeo(V(0.12, 0.76, 0.335), V(0.125, 0.9, 0.34)), dark);
    b.add(RB(-0.13, 0.3, -0.5, 0.13, 0.62, 0.36, 0.04), dash);                 // centre console
    b.add(beamBetween(V(0, 0.62, 0.1), V(0, 0.76, 0.06), 0.022), dark);         // gear lever
    b.add(new THREE.SphereGeometry(0.035, 12, 8), dark, new THREE.Matrix4().makeTranslation(0, 0.77, 0.06));
    for (const x of [-0.42, 0.42]) b.add(boxGeo(V(x - 0.18, 1.385, 0.02), V(x + 0.18, 1.405, 0.12)), head); // sun visors, flat to the headliner
    b.add(RB(-0.09, 1.3, 0.12, 0.09, 1.36, 0.15, 0.015), dark);                // rear-view mirror
    const wheel = new THREE.TorusGeometry(0.16, 0.026, 10, 32); wheel.rotateX(-0.9);
    b.add(wheel, dark, new THREE.Matrix4().makeTranslation(-0.4, 0.86, 0.3));
    const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16); hub.rotateX(Math.PI / 2 - 0.9);
    b.add(hub, dark, new THREE.Matrix4().makeTranslation(-0.4, 0.86, 0.3));
    for (const a of [0, 2.1, -2.1]) { const c = Math.cos(a), sn = Math.sin(a); b.add(beamBetween(V(-0.4, 0.86, 0.3), V(-0.4 + 0.15 * sn, 0.86 + 0.15 * c * 0.62, 0.3 - 0.15 * c * 0.78), 0.016), dark); }
    b.add(beamBetween(V(-0.4, 0.86, 0.3), V(-0.4, 0.8, 0.42), 0.05), dark);
    for (const x of [-0.4, 0.4]) {
      b.add(RB(x - 0.25, 0.4, -0.52, x + 0.25, 0.54, 0.06, 0.05), seat);         // cushion
      b.add(RB(x - 0.25, 0.5, -0.58, x + 0.25, 1.1, -0.44, 0.06), seat);          // back
      b.add(RB(x - 0.13, 1.1, -0.57, x + 0.13, 1.24, -0.47, 0.05), seat);         // headrest
      b.add(boxGeo(V(x - 0.255, 0.53, -0.2), V(x + 0.255, 0.545, -0.19)), pipe);  // piping
      b.add(boxGeo(V(x - 0.255, 0.8, -0.445), V(x + 0.255, 0.815, -0.435)), pipe);
    }
    b.add(RB(-0.78, 0.4, -1.47, 0.78, 0.54, -0.86, 0.05), seat);
    b.add(RB(-0.78, 0.5, -1.56, 0.78, 1.04, -1.44, 0.06), seat);
    b.add(boxGeo(V(-0.785, 0.53, -1.16), V(0.785, 0.545, -1.15)), pipe);
    for (const sd of [-1, 1]) {
      b.add(RB(sd * 0.76 - 0.05, 0.66, -0.55, sd * 0.76 + 0.05, 0.72, 0.3, 0.02), dash); // armrests
      b.add(boxGeo(V(sd * 0.78 - 0.01, 0.8, 0.05), V(sd * 0.78 + 0.01, 0.84, 0.18)), trim); // inner handle
    }
    b.add(RB(-0.79, 0.72, -0.42, -0.74, 0.745, -0.3, 0.008), dark);             // driver window switch
    b.add(RB(-0.32, 0.5, -0.06, -0.12, 0.58, 0.02, 0.015), dark);               // seatbelt buckle receiver
    b.add(boxGeo(V(-0.24, 0.578, -0.04), V(-0.19, 0.588, 0.0)), red);           // red release button
  }
  b.build(g);
  const glass = GLASS();
  const glassG = [
    quad(V(-0.82, 0.95, 0.6), V(0.82, 0.95, 0.6), V(0.78, 1.43, 0.12), V(-0.78, 1.43, 0.12)),
    quad(V(0.82, 0.95, -1.55), V(-0.82, 0.95, -1.55), V(-0.78, 1.43, -1.36), V(0.78, 1.43, -1.36)),
    quad(V(0.87, 0.95, -0.42), V(0.87, 0.95, 0.58), V(0.82, 1.43, 0.12), V(0.82, 1.43, -0.42)),
    quad(V(0.87, 0.95, -1.53), V(0.87, 0.95, -0.5), V(0.82, 1.43, -0.5), V(0.82, 1.43, -1.36)),
    quad(V(-0.87, 0.95, -0.5), V(-0.87, 0.95, -1.53), V(-0.82, 1.43, -1.36), V(-0.82, 1.43, -0.5)),
  ];
  for (const gg of glassG) { const m = new THREE.Mesh(gg, glass); m.layers.set(NOINK); m.renderOrder = 2; g.add(m); }
  const pane = new THREE.Mesh(quad(V(-0.87, 0.95, 0.58), V(-0.87, 0.95, -0.42), V(-0.82, 1.43, -0.42), V(-0.82, 1.43, 0.12)), glass);
  pane.layers.set(NOINK); pane.renderOrder = 2; g.add(pane);
  // cabin water: a translucent slab clipped to the cabin
  const wm = new THREE.MeshBasicMaterial({ color: "#3aa6c4", transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const water = new THREE.Mesh(flat(-0.84, 0.84, -1.53, 0.58, 0), wm);
  water.layers.set(NOINK); water.renderOrder = 3; water.visible = interior; g.add(water);
  // seatbelt strap across the driver (shoulder -> hip); pivots at the shoulder so it can retract
  const beltG = new THREE.BoxGeometry(0.06, 1, 0.012); beltG.translate(0, -0.5, 0);
  const belt = new THREE.Mesh(beltG, lam("belt", () => ({ color: "#3a3f4a" })));
  belt.position.set(-0.66, 1.12, 0.14); belt.rotation.z = 0.68; belt.scale.y = 0.72; belt.visible = interior; g.add(belt);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  crack.position.set(-0.35, 1.14, 0.38); crack.rotation.x = -Math.atan2(0.48, 0.48) + Math.PI / 2 - Math.PI / 2; // set in update
  crack.layers.set(NOINK); crack.renderOrder = 4; crack.visible = false; g.add(crack);
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = true; } });
  return { g, pane, water, belt, crack };
};
const poseObj = (o: THREE.Object3D, p: CarPose) => {
  o.position.set(p.x, p.y, p.z);
  o.rotation.order = "YZX";
  o.rotation.set(p.pitch, p.yaw, p.roll);
};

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
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private car: CarParts; private test: CarParts; private cable: THREE.Mesh; private under: THREE.Mesh; private underMat: THREE.ShaderMaterial;
  private rays: THREE.Mesh[] = []; private rayMat: THREE.ShaderMaterial; private caus: THREE.Mesh; private causMat: THREE.ShaderMaterial;
  private motes: THREE.Points;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    STYLE.brow = 1.55; CARD_K.uBall.value = 0.3; // v7: heavy wedge brows, ball-shaded white faces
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.3 + 0.2 * Math.sin(i * 5), d = 560 + (i % 3) * 90;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 150 + (i % 5) * 45;
      m.position.set(Math.cos(a) * d, 70 + (i % 5) * 34, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- land, shore, lake bed ----
    const b = new Batch();
    const grass = lam("grassPH", () => ({ map: grassHD(), normalMap: ENV.tex["aerial_grass_rock_nor_gl_1k.jpg"], normalScale: new THREE.Vector2(0.9, 0.9) })); // cartoon albedo, real surface relief
    const sand = lam("sandPH", () => pbr("coast_sand_01", new THREE.Color(1.3, 1.22, 1.0), 0.7));
    const wood = lam("planksPH", () => pbr("weathered_planks", new THREE.Color(1.75, 1.4, 1.05), 1.0));
    void sandTex; void planksHD;
    const beam = lam("deckSide", () => ({ map: beamHD() }));
    const post = lam("dockPost", () => ({ color: "#7a5236" }));
    const rock = lam("rock", () => ({ color: "#9a958c" }));
    const weed = lam("weed", () => ({ color: "#3f8f4c" }));
    b.add(flat(-700, 700, -700, -1.2, BANK, 350, 175), grass);
    // shore slope: bank edge down into the lake
    b.add(quad(V(-700, BANK, -1.2), V(700, BANK, -1.2), V(700, -1.8, 3.5), V(-700, -1.8, 3.5), 280, 2), sand);
    b.add(quad(V(-700, -1.8, 3.5), V(700, -1.8, 3.5), V(700, -7, 14), V(-700, -7, 14), 280, 4), sand);
    b.add(flat(-700, 700, 14, 700, -7, 280, 140), sand);
    // far shore + hills (beyond the lake)
    b.add(flat(-900, 900, 230, 900, 0.6, 450, 170), grass);
    for (let i = 0; i < 9; i++) {
      const hg = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
      const x = -300 + i * 80 + 30 * Math.sin(i * 3), r = 70 + 30 * ((i * 7) % 3), h = 28 + 18 * ((i * 5) % 3);
      b.add(hg, lam("hill" + (i % 3), () => ({ color: ["#6aa955", "#5d9c4c", "#77b25e"][i % 3] })), new THREE.Matrix4().compose(V(x, 0.5, 280 + (i % 2) * 40), new THREE.Quaternion(), V(r, h, r * 0.6)));
    }
    // rocks + weeds on the lake bed near the car
    for (let i = 0; i < 26; i++) {
      const x = -9 + ((i * 37) % 18), z = 12 + ((i * 53) % 14), s = 0.25 + ((i * 13) % 5) * 0.12;
      if (i % 2) b.add(new THREE.DodecahedronGeometry(s, 0), rock, new THREE.Matrix4().compose(V(x, -7 + s * 0.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, 0)), V(1.3, 0.7, 1)));
      else b.add(new THREE.ConeGeometry(0.12 + s * 0.2, 1.2 + s * 3, 5), weed, new THREE.Matrix4().makeTranslation(x, -7 + 0.6 + s * 1.5, z));
    }
    // ---- dock: deck, side beams, posts, bollards ----
    b.add(boxGeo(V(-2.1, DOCK_Y - 0.12, -1.5), V(2.1, DOCK_Y, DOCK_END), 2), wood);
    for (const x of [-2.1, 2.0]) b.add(boxGeo(V(x, DOCK_Y - 0.35, -1.5), V(x + 0.1, DOCK_Y - 0.05, DOCK_END)), beam);
    for (let z = -0.5; z <= DOCK_END; z += 2.1) for (const x of [-2.05, 2.05]) {
      const pg = new THREE.CylinderGeometry(0.12, 0.12, 9, 10);
      b.add(pg, post, new THREE.Matrix4().makeTranslation(x, DOCK_Y - 4.4, z));
    }
    for (const [x, z] of [[-1.9, DOCK_END - 0.3], [1.9, DOCK_END - 0.3], [-1.9, 4], [1.9, 4]] as const) {
      const pg = new THREE.CylinderGeometry(0.11, 0.13, 0.4, 12);
      b.add(pg, post, new THREE.Matrix4().makeTranslation(x, DOCK_Y + 0.2, z));
    }
    // a lifebuoy on the dock's end post (no text)
    const ring = new THREE.TorusGeometry(0.28, 0.08, 10, 24);
    b.add(ring, lam("buoy", () => ({ color: "#ef6a4a" })), new THREE.Matrix4().compose(V(2.25, DOCK_Y - 0.15, 8), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), V(1, 1, 1)));
    // ---- v8.2 set dressing: dock props, reeds + cattails, lily pads, marker buoys, floating debris, birds ----
    const cooler = lam("cooler", () => ({ color: "#2f7fd0" })), lid = lam("coolerLid", () => ({ color: "#f4f1ea" }));
    const rb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.04) => new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    b.add(rb(-1.7, DOCK_Y, 1.6, -1.1, DOCK_Y + 0.38, 2.0), cooler);
    b.add(rb(-1.72, DOCK_Y + 0.36, 1.58, -1.08, DOCK_Y + 0.44, 2.02, 0.03), lid);
    b.add(rb(-1.5, DOCK_Y + 0.44, 1.76, -1.3, DOCK_Y + 0.47, 1.84, 0.01), lam("carDark", () => ({ color: "#2b2f3a" })));
    const bucket = new THREE.CylinderGeometry(0.17, 0.13, 0.32, 18, 1, true);
    b.add(bucket, lam("bucket", () => ({ color: "#f2c230", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(-1.35, DOCK_Y + 0.16, 2.6));
    const rodM = lam("rod", () => ({ color: "#3a2a20" }));
    b.add(beamBetween(V(-1.75, DOCK_Y, 2.6), V(-3.3, DOCK_Y + 2.2, 4.6), 0.03), rodM);
    b.add(beamBetween(V(-3.3, DOCK_Y + 2.2, 4.6), V(-3.8, 0.02, 5.8), 0.006), lam("line", () => ({ color: "#e8e4da" })));
    const coil = new THREE.TorusGeometry(0.22, 0.045, 8, 22); coil.rotateX(Math.PI / 2);
    const rope = lam("rope", () => ({ color: "#c9a46a" }));
    b.add(coil, rope, new THREE.Matrix4().makeTranslation(1.45, DOCK_Y + 0.05, 10.6));
    b.add(coil, rope, new THREE.Matrix4().makeTranslation(1.45, DOCK_Y + 0.12, 10.6));
    for (const [x, z] of [[-1.9, 6.0], [1.9, 7.3]] as const) b.add(beamBetween(V(x, DOCK_Y + 0.35, z), V(x * 1.1, 0.05, z + 0.4), 0.035), rope);
    const reed = lam("reed", () => ({ color: "#5f8f3a" })), reed2 = lam("reed2", () => ({ color: "#7aa64a" })), cat = lam("cattail", () => ({ color: "#6b4426" }));
    for (let i = 0; i < 70; i++) {
      const r1 = Math.sin(i * 91.7) * 0.5 + 0.5, r2 = Math.sin(i * 47.3 + 2) * 0.5 + 0.5;
      const x = (i % 2 ? 1 : -1) * (3.2 + r1 * 22), z = -0.7 + r2 * 1.6, h = 0.9 + 0.9 * ((i * 7) % 5) / 4;
      if (Math.abs(x) < 3.2) continue;
      const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15 * Math.sin(i), 0, 0.2 * Math.cos(i * 3)));
      for (let k = 0; k < 4; k++) {
        const g0 = new THREE.ConeGeometry(0.035, h * (0.75 + 0.1 * k), 4); g0.translate(0, h * 0.4, 0);
        b.add(g0, k % 2 ? reed : reed2, new THREE.Matrix4().compose(V(x + 0.12 * Math.sin(i + k * 2), -0.15, z + 0.1 * Math.cos(i * 2 + k)), lean, V(1, 1, 1)));
      }
      if (i % 3 === 0) { const g1 = new THREE.CapsuleGeometry(0.035, 0.16, 3, 6); b.add(g1, cat, new THREE.Matrix4().compose(V(x, -0.15 + h * 0.95, z), lean, V(1, 1, 1))); }
    }
    const pad = lam("lily", () => ({ color: "#4f9a45" }));
    for (let i = 0; i < 18; i++) { const x = (i % 2 ? 1 : -1) * (4 + ((i * 13) % 9)), z = 0.8 + ((i * 7) % 5) * 0.6;
      b.add(new THREE.CircleGeometry(0.22 + 0.08 * (i % 3), 14, 0.3, Math.PI * 1.8).rotateX(-Math.PI / 2), pad, new THREE.Matrix4().makeTranslation(x, 0.015, z)); }
    const buoyR = lam("buoyR", () => ({ color: "#e8402a" })), buoyW = lam("buoyW", () => ({ color: "#f4f1ea" }));
    for (const [x, z] of [[-9, 22], [7.5, 26], [-15, 34], [14, 40]] as const) {
      b.add(new THREE.SphereGeometry(0.28, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), buoyR, new THREE.Matrix4().makeTranslation(x, -0.02, z));
      b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 10), buoyW, new THREE.Matrix4().makeTranslation(x, 0.45, z));
    }
    const plank = lam("debris", () => ({ color: "#9a6a3e" }));
    for (const [x, z, r] of [[2.6, 12.6, 0.4], [6.2, 24.5, 1.2], [3.4, 23.0, 2.1], [-7.5, 27.4, 0.7]] as const)
      b.add(rb(-0.35, -0.03, -0.06, 0.35, 0.04, 0.06, 0.02), plank, new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), V(1, 1, 1)));
    const bird = lam("bird", () => ({ color: "#2b2f3a" }));
    for (let i = 0; i < 7; i++) {
      const bx = -40 + i * 13 + 6 * Math.sin(i * 2), by = 34 + 6 * Math.sin(i * 1.7), bz = 120 + 15 * Math.cos(i);
      for (const sd of [-1, 1]) b.add(beamBetween(V(bx, by, bz), V(bx + sd * 1.6, by + 0.7, bz), 0.22), bird);
    }
    // ---- shore set: boathouse, cottage, trees, bushes ----
    house(b, -9.5, -6.5, 0, 6, 5, 3.0, 1, BANK);
    house(b, 11, -9, -0.3, 7, 5.5, 3.6, 0, BANK);
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, x = side * (5 + (i >> 1) * 3.4 + 1.3 * Math.sin(i * 5)), z = -3.2 - ((i * 7) % 9) - Math.abs(x) * 0.1;
      if (Math.abs(x) < 4.2 || (x > 1 && x < 10.5 && z > -10.5)) continue;
      prop(b, {}, i % 3 ? "tree_cone" : "tree_oak", x, BANK, z, 5 + ((i * 3) % 4), i);
    }
    for (let i = 0; i < 14; i++) { const bx = -4 + ((i * 2.9) % 12) * (i % 2 ? 1 : -1) - (i % 2 ? -5 : 5); if (bx > 2.4 && bx < 6.5) continue; prop(b, {}, "plant_bush", bx, BANK, -1.9 - (i % 3) * 0.6, 0.8, i); }
    // far-shore trees
    for (let i = 0; i < 40; i++) prop(b, {}, i % 2 ? "tree_cone" : "tree_oak", -260 + i * 13 + 5 * Math.sin(i), 0.6, 238 + (i % 4) * 6, 9 + (i % 3) * 3, i);
    // ---- test barge + crane at SITE ----
    const hull = lam("barge", () => ({ color: "#4f6a8a" })), deck = lam("bargeDeck", () => ({ color: "#c9b48e" })), crane = lam("crane", () => ({ color: "#f2b630" }));
    const [sx, , sz] = SITE;
    b.add(boxGeo(V(sx - 4.5, -0.6, sz - 3.2), V(sx + 4.5, 0.55, sz + 3.2)), hull);
    b.add(boxGeo(V(sx - 4.5, 0.55, sz - 3.2), V(sx + 4.5, 0.7, sz + 3.2), 2), deck);
    b.add(boxGeo(V(sx - 0.3, 0.7, sz - 0.3), V(sx + 0.3, 6.6, sz + 0.3)), crane);
    b.add(beamBetween(V(sx, 6.4, sz), V(sx + 3.0, 7.4, sz + 5.4), 0.28), crane);
    b.add(beamBetween(V(sx, 0.9, sz - 0.2), V(sx + 3.0, 7.4, sz + 5.4), 0.08), lam("cable", () => ({ color: "#2b2f3a" })));
    for (const x of [sx - 4.3, sx + 4.3]) b.add(boxGeo(V(x - 0.05, 0.7, sz - 3.2), V(x + 0.05, 1.6, sz + 3.2)), lam("rail", () => ({ color: "#e8e4da" })));
    b.build(R);

    // ---- lake surface: river shader, cabin cut out ----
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
    waterM.customProgramCacheKey = () => "lake1";
    const wm = new THREE.Mesh(flat(-900, 900, -1.2, 900, 0), waterM);
    wm.receiveShadow = true; R.add(wm);
    // underside of the surface (seen from underwater): bright, fogged
    // v8: a bright rippling ceiling (Snell's window overhead) instead of a flat fog-coloured plane, so underwater shots always show where the surface is
    this.underMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uFog: { value: new THREE.Color("#237f8c") } },
      vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uT; uniform vec3 uFog; varying vec3 vW;
        void main(){
          float d = length(vW - cameraPosition);
          vec2 p = vW.xz * 0.9;
          float r = sin(p.x * 2.1 + uT * 1.7 + sin(p.y * 1.3 + uT)) * sin(p.y * 2.4 - uT * 1.3 + sin(p.x * 1.1));
          float lines = smoothstep(0.55, 0.95, abs(r));
          vec3 bright = vec3(0.5, 0.86, 0.88) + 0.3 * lines;
          vec3 up = normalize(vW - cameraPosition);
          float win = smoothstep(0.55, 0.85, up.y);           // straight up: the bright sky window
          vec3 c = mix(bright * 0.8, vec3(1.0, 1.0, 0.95), win * 0.6);
          gl_FragColor = vec4(mix(uFog, c, exp(-d / 22.0)), 1.0);
        }`,
      side: THREE.FrontSide, fog: false,
    });
    this.under = new THREE.Mesh(flat(-900, 900, -1.2, 900, -0.005, 1, 1, true), this.underMat);
    this.under.layers.set(NOINK); R.add(this.under);

    // ---- underwater light: god-ray shafts, caustics on the bed, drifting motes ----
    this.rayMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0.5 }, uC: { value: new THREE.Color("#d8fff4") } },
      vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uT, uA; uniform vec3 uC; varying vec2 vU;
        void main(){ float x = abs(vU.x - 0.5) * 2.0; float a = exp(-x * x * 7.0) * (1.0 - smoothstep(0.75, 1.0, x)) * pow(clamp(vU.y, 0.0, 1.0), 1.4) * (1.0 - smoothstep(0.8, 1.0, vU.y));
          a *= 0.75 + 0.25 * sin(uT * 1.3 + vU.y * 6.0); gl_FragColor = vec4(max(uC * a * uA, vec3(0.0)), 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), this.rayMat.clone());
      m.layers.set(NOINK); m.renderOrder = 6; m.frustumCulled = false; this.rays.push(m); R.add(m);
    }
    this.causMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0.4 } },
      vertexShader: "varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uT, uA; varying vec2 vW;
        float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 9.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 h = i + g;
            vec2 o = 0.5 + 0.4 * sin(uT * 0.9 + 6.2831 * fract(sin(vec2(dot(h, vec2(127.1, 311.7)), dot(h, vec2(269.5, 183.3)))) * 43758.5));
            d = min(d, length(g + o - f)); } return d; }
        void main(){ vec2 p = vW * 0.7; float c = pow(max(1.0 - cell(p), 0.0), 6.0) + 0.6 * pow(max(1.0 - cell(p * 1.7 + 3.1), 0.0), 6.0);
          float fade = 1.0 - smoothstep(6.0, 14.0, length(vW - vec2(0.0, 17.0)));
          gl_FragColor = vec4(vec3(0.75, 1.0, 0.95) * c * uA * fade, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
    this.caus = new THREE.Mesh(flat(-16, 16, 4, 32, -6.97), this.causMat);
    this.caus.layers.set(NOINK); this.caus.renderOrder = 1; R.add(this.caus);
    const mp: number[] = [];
    for (let i = 0; i < 500; i++) { const r = (k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; mp.push(-9 + 18 * r(1), -7 + 7 * r(2), 8 + 18 * r(3)); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(mp, 3));
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: "#e6fff8", size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
    this.motes.layers.set(NOINK); this.motes.frustumCulled = false; R.add(this.motes);

    this.car = buildCar("#f0300f", "red", true); R.add(this.car.g);
    this.test = buildCar("#aab3c2", "grey", false); R.add(this.test.g);
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6).translate(0, -0.5, 0), lam("cable", () => ({ color: "#2b2f3a" })));
    R.add(this.cable);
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
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LAKE_LIGHTS[s.light], ph = s.phys ? s.phys(t) : tau;
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = s.place === "inside" ? 0.05 : 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LAKE_LOOK[s.light], sunDir = this.shotSun(id, s, L);
    const underwater = s.place === "under" || (s.place !== "inside" && cam.position.y < 0);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = s.place === "inside" ? THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 95) : THREE.MathUtils.clamp(dist * 1.9 + 14, 16, 150); // v8.2: shadows across the whole frame in wides
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    if (underwater) { // blue-green water fog, cooler light
      TONE.uLitCol.value.set(0.9, 1.25, 1.3); TONE.uShadeCol.value.set(0.25, 0.42, 0.5);
      CHAR.uCharTint.value.set(0.78, 0.98, 1.0);
    }
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (underwater) { untone("#237f8c", this.fog.color); this.fog.near = 0.5; this.fog.far = 14; }
    else { untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; }
    scene.fog = this.fog; scene.background = underwater ? this.fog.color : null;
    this.underMat.uniforms.uT.value = t; (this.underMat.uniforms.uFog.value as THREE.Color).copy(this.fog.color);
    this.sky.visible = !underwater; this.under.visible = underwater;
    // underwater light shafts follow the camera's view; caustics + motes only underwater
    this.caus.visible = this.motes.visible = underwater; this.causMat.uniforms.uT.value = t;
    this.motes.position.set(0.04 * Math.sin(t * 0.4), 0.06 * Math.sin(t * 0.3), 0);
    const fwd = V(0, 0, -1).applyQuaternion(cam.quaternion); fwd.y = 0; fwd.normalize();
    const side = V(-fwd.z, 0, fwd.x);
    for (let i = 0; i < this.rays.length; i++) {
      const m = this.rays[i]; m.visible = underwater;
      if (!underwater) continue;
      const k = i - (this.rays.length - 1) / 2, d = 6.5 + (i % 3) * 2.5;
      m.position.copy(cam.position).addScaledVector(fwd, d).addScaledVector(side, k * 1.1 + 0.6 * Math.sin(t * 0.25 + i));
      m.position.y = -0.02;
      m.scale.set(0.45 + (i % 4) * 0.25, 7.5, 1);
      m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), 0.22);
      const u = (m.material as THREE.ShaderMaterial).uniforms; u.uT.value = t + i * 1.7; const up = THREE.MathUtils.clamp(1 - (V(0, 0, -1).applyQuaternion(cam.quaternion).y - 0.15) / 0.45, 0, 1);
      u.uA.value = (0.26 + 0.1 * Math.sin(t * 0.7 + i * 2.1)) * (0.45 + 0.55 * up);
    }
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
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    untone("#2aa3b0", W.wNearC.value); untone("#1f86a8", W.wMidC.value); untone(s.light === "golden" ? "#c9a08e" : "#4f8fbf", W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone("#16607e", W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    untone(L.fog, W.wSky.value); (W.wSun.value as THREE.Vector3).copy(sunDir);

    // ---- cars ----
    for (const k of ["carred", "cargrey"]) { const bm = lam(k, () => ({})); const e = ENV.hdr[s.light]; if (e && bm.envMap !== e) bm.envMap = e; }
    const p = carPose(ph);
    poseObj(this.car.g, p);
    const showFamilyCar = s.place !== "site" && s.place !== "shore" && !s.tags.includes("nocar");
    this.car.g.visible = showFamilyCar;
    this.car.g.updateMatrixWorld(true);
    (W.carInv.value as THREE.Matrix4).copy(this.car.g.matrixWorld).invert();
    if (!showFamilyCar) (W.carInv.value as THREE.Matrix4).makeTranslation(0, -1000, 0);
    const lvl = cabinWater(ph);
    this.car.water.position.y = lvl; this.car.water.visible = ph > 10.3 && lvl > 0.3;
    this.car.pane.position.y = -winDown(tau); this.car.pane.visible = tau < T_SMASH;
    const br = clamp01((tau - T_BELT) / 0.25);
    this.car.belt.visible = false && br < 1; // v8.3: the strap is drawn on Dave's card this.car.belt.scale.y = 0.72 * (1 - br) + 0.001;
    this.car.crack.visible = s.tags.includes("crack") && tau >= T_CRACK;
    const cg = clamp01((tau - T_CRACK) / 0.2);
    this.car.crack.scale.setScalar(0.3 + 0.7 * cg);
    this.car.crack.rotation.set(-Math.atan2(0.48, 0.48) + Math.PI / 2 - Math.PI / 2 + Math.atan2(0.48, 0.48) - 0.785, 0, 0);
    this.car.crack.position.set(-0.35, 1.17, 0.36);
    // test car on the crane
    const showTest = s.place === "site" || (s.place === "dock" && id === 2);
    this.test.g.visible = s.place === "site";
    this.cable.visible = s.place === "site";
    if (s.place === "site") {
      const ty = testCarY(tau), tp: CarPose = { x: SITE[0] + 3.0, y: ty, z: SITE[2] + 5.4, pitch: 0.05 * Math.sin(t * 1.2), roll: 0.04 * Math.sin(t * 0.9), yaw: 0.6 };
      poseObj(this.test.g, tp);
      this.cable.position.set(SITE[0] + 3.0, 7.4, SITE[2] + 5.4); this.cable.scale.set(1, 7.4 - (ty + 1.5), 1);
    }
    void showTest;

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
float wN(vec2 p){ return sin(p.x * 1.7 + wTime * 1.1 + sin(p.y * 1.3 - wTime * 0.7)) * sin(p.y * 2.1 - wTime * 0.9 + sin(p.x * 0.9)); }`;
const WATER_COL = `
  vec3 cl = (carInv * vec4(vWP, 1.0)).xyz;               // no lake surface inside the car's cabin
  if (abs(cl.x) < 0.86 && cl.y > 0.24 && cl.y < 1.44 && cl.z > -1.56 && cl.z < 0.6) discard;
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.12 * wTime, 0.05 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.5);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  // v8.2: ripple normal -> sky reflection at grazing angles, sun glints, foam hugging the car
  vec2 rp = vWP.xz * 1.4;
  vec3 rn = normalize(vec3(wN(rp + vec2(0.07, 0.0)) - wN(rp), 6.0, wN(rp + vec2(0.0, 0.07)) - wN(rp)));
  vec3 vd = normalize(wV);
  float fres = pow(1.0 - clamp(dot(-vd, rn), 0.0, 1.0), 4.0);
  wc = mix(wc, wSky, clamp(fres * 0.85, 0.0, 0.6));
  vec3 rr = reflect(vd, rn);
  float gl = pow(max(dot(rr, normalize(wSun)), 0.0), 220.0) * (1.0 - smoothstep(30.0, 120.0, wd));
  wc += wGlint * gl * 1.4;
  vec2 cq = vec2(max(abs(cl.x) - 0.95, 0.0), max(abs(cl.z + 0.05) - 2.2, 0.0));
  float cd = length(cq);
  float foam = 0.6 * wFoam * (1.0 - smoothstep(0.0, 0.22, cd + 0.05 * wN(vWP.xz * 4.0))) * step(0.3, cl.y) * step(cl.y, 1.8);
  foam *= 0.55 + 0.45 * smoothstep(0.2, 0.8, abs(wN(vWP.xz * 6.0 + wTime)));
  wc = mix(wc, vec3(0.96, 0.99, 1.0), clamp(foam, 0.0, 0.6));
  diffuseColor.rgb = wc;`;
void ([] as V3[]);
