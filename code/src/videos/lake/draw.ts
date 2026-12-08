// Our own 2D effect drawings for the lake short (Pen API from the bridge template). No text anywhere.
import { Pen, INK } from "../bridge/toon";
type P2 = [number, number];
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const out: P2[] = [];
  const c: [number, number, number][] = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= 6; i++) { const a = ((a0 + (90 * i) / 6) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return out;
};

/** phone (200 x 360): dark body, bright screen, keypad dots, a green call button. dial 0..1 lights the dots in turn */
export const fxPhone = (p: Pen, dial: number) => {
  p.poly(rr(20, 10, 180, 350, 30), "#2b2f3a", 9);
  p.poly(rr(36, 40, 164, 300, 12), "#bfe6ff", 0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const k = r * 3 + c, lit = dial > 0 && ((k === 8 && dial > 0.1) || (k === 0 && dial > 0.4) || (k === 0 && dial > 0.7));
    p.ell(64 + c * 36, 92 + r * 40, 13, 13, lit ? "#ffffff" : "#7fb5dc", 0);
  }
  p.ell(100, 262, 22, 22, "#3fbf5a", 6);
  p.poly([[90, 255], [98, 250], [112, 266], [108, 272]], "#ffffff", 0);
};

/** cartoon elephant, side view facing screen-right, leaning its shoulder forward (900 x 800, feet at y 770) */
export const fxElephant = (p: Pen, blink = 0, strain = 0) => {
  const G = "#9aa3b5", D = "#7c8598";
  for (const [x, y] of [[250, 600], [560, 610]] as const) p.poly(rr(x - 55, y, x + 55, 770, 30), D, 10); // far legs
  p.ell(430, 440, 300, 220, G, 12, 0, 360, -8); // body
  p.poly([[160, 420], [120, 470], [150, 480], [190, 440]], D, 8); // tail
  for (const [x, y] of [[310, 600], [620, 600]] as const) p.poly(rr(x - 60, y, x + 60, 775, 30), G, 10); // near legs
  p.ell(700, 330 + 6 * strain, 165, 150, G, 12); // head
  p.ell(600, 330, 110, 140, "#b6bdcc", 10, 0, 360, -10); // ear
  p.line([[820, 360], [870, 470], [850, 560], [800, 590]], G, 64); // trunk
  p.dot(745, 300, blink > 0.5 ? 0 : 14, INK);
  if (blink > 0.5) p.stroke([[728, 300], [762, 300]], 9);
  p.stroke([[715, 270], [770, 262 - 10 * strain]], 9); // brow: pushing
  p.poly([[780, 420], [800, 460], [770, 452]], "#f4f0e6", 6); // tusk
};

/** pressure arrow pointing screen-right (400 x 200) */
export const fxArrow = (p: Pen, col = "#2f7fe0") => {
  p.poly([[20, 70], [250, 70], [250, 20], [380, 100], [250, 180], [250, 130], [20, 130]], col, 12);
};

/** small toy-like car seen from the side, facing screen-right (500 x 300) */
export const fxMiniCar = (p: Pen) => {
  p.poly(rr(30, 120, 470, 230, 40), "#6f7f99", 11);
  p.poly([[120, 125], [170, 50], [330, 50], [390, 125]], "#6f7f99", 11);
  p.poly([[145, 118], [182, 64], [245, 64], [245, 118]], "#cfeaff", 7);
  p.poly([[262, 118], [262, 64], [320, 64], [362, 118]], "#cfeaff", 7);
  for (const x of [130, 370]) { p.ell(x, 232, 48, 48, "#2b2f3a", 10); p.ell(x, 232, 18, 18, "#c9ccd2", 6); }
};

/** windscreen crack (600 x 600, transparent): radiating lines + rings; g = growth 0..1 */
export const fxCrack = (p: Pen, g: number) => {
  const c = 300, n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.3 * Math.sin(i * 7), L = (120 + 160 * ((i * 37) % 5) / 5) * g;
    const k = 0.45;
    p.stroke([[c, c], [c + L * k * Math.cos(a + 0.15), c + L * k * Math.sin(a + 0.15)], [c + L * Math.cos(a), c + L * Math.sin(a)]], 7, "#ffffff");
    p.stroke([[c, c], [c + L * k * Math.cos(a + 0.15), c + L * k * Math.sin(a + 0.15)], [c + L * Math.cos(a), c + L * Math.sin(a)]], 3, "#5b7c96");
  }
  for (const r of [40, 95]) if (g > r / 140) {
    const pts: P2[] = [];
    for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2; pts.push([c + r * g * Math.cos(a) * (1 + 0.15 * Math.sin(i * 3)), c + r * g * Math.sin(a) * (1 + 0.15 * Math.cos(i * 5))]); }
    p.stroke(pts, 6, "#ffffff"); p.stroke(pts, 2.5, "#5b7c96");
  }
};

/** red window-breaker hammer (300 x 300), head up-left */
export const fxHammer = (p: Pen) => {
  p.line([[190, 270], [120, 110]], "#2b2f3a", 30);
  p.poly([[50, 120], [90, 60], [190, 100], [150, 160]], "#e0423a", 10);
  p.poly([[40, 128], [62, 96], [50, 118]], "#d9dde0", 6);
};

/** glass shard (100 x 100) */
export const fxShard = (p: Pen, k: number) => {
  const pts: P2[][] = [[[10, 20], [90, 10], [40, 90]], [[20, 10], [80, 40], [30, 85]], [[50, 5], [95, 80], [5, 70]]];
  p.poly(pts[k % 3], "#d8f3ff", 5);
};

/** bubble (100 x 100) */
export const fxBubble = (p: Pen) => {
  p.ell(50, 50, 40, 40, "rgba(220,250,255,0.35)", 6);
  p.ell(38, 36, 10, 8, "#ffffff", 0);
};

/** soft underwater light shaft (128 x 512), additive-looking see-through white */
export const fxRay = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(235,255,250,0.55)"); gr.addColorStop(1, "rgba(235,255,250,0)");
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(44, 0); g.lineTo(84, 0); g.lineTo(124, 512); g.lineTo(4, 512); g.closePath(); g.fill();
};

/** big water gush through the smashed window (500 x 300), pointing screen-right; t 0..1 */
export const fxGush = (p: Pen, t: number) => {
  const L = 120 + 330 * Math.min(1, t * 2);
  p.poly([[20, 110], [L, 60 + 20 * Math.sin(t * 20)], [L + 30, 150], [L, 240 - 20 * Math.cos(t * 17)], [20, 190]], "rgba(190,235,255,0.85)", 9);
  for (let i = 0; i < 5; i++) p.ell(60 + ((i * 97 + t * 400) % L), 120 + ((i * 53) % 70), 12, 9, "#ffffff", 0);
};

/** stopwatch (400 x 460) with the hand at fraction u of a turn */
export const fxStopwatch = (p: Pen, u: number) => {
  p.poly(rr(170, 10, 230, 60, 10), "#c9ccd2", 8);
  p.ell(200, 260, 180, 180, "#f4f1ea", 12);
  p.ell(200, 260, 150, 150, "#ffffff", 5);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.stroke([[200 + 125 * Math.sin(a), 260 - 125 * Math.cos(a)], [200 + 142 * Math.sin(a), 260 - 142 * Math.cos(a)]], i % 3 ? 5 : 10); }
  const a = u * Math.PI * 2;
  // the minute already used up, as a red wedge
  const pts: P2[] = [[200, 260]];
  for (let i = 0; i <= 24; i++) { const b = (a * i) / 24; pts.push([200 + 140 * Math.sin(b), 260 - 140 * Math.cos(b)]); }
  if (u > 0.01) p.poly(pts, "rgba(230,70,60,0.35)", 0);
  p.stroke([[200, 260], [200 + 120 * Math.sin(a), 260 - 120 * Math.cos(a)]], 12, "#d4312f");
  p.dot(200, 260, 16);
};

/** SWOC step icons (300 x 300) in a round badge: 0 seatbelt, 1 window, 2 children, 3 out */
export const fxIcon = (p: Pen, k: number) => {
  const cols = ["#f2c230", "#2f9fe0", "#ef6a4a", "#3fbf5a"];
  p.ell(150, 150, 135, 135, cols[k], 12);
  p.ell(150, 150, 110, 110, "#fffaf0", 0);
  if (k === 0) { // buckle opening
    p.poly(rr(60, 128, 140, 172, 12), "#3a3f4a", 8);
    p.poly(rr(160, 128, 240, 172, 12), "#9aa3b5", 8);
    p.stroke([[150, 90], [150, 112]], 10); p.stroke([[120, 98], [130, 116]], 10); p.stroke([[180, 98], [170, 116]], 10);
  } else if (k === 1) { // side window with a break star in the corner
    p.poly([[60, 220], [60, 110], [150, 70], [240, 70], [240, 220]], "#cfeaff", 10);
    p.poly([[225, 205], [190, 180], [213, 172], [205, 140], [228, 165], [240, 150], [236, 190]], "#ffffff", 6);
  } else if (k === 2) { // two kids
    for (const [x, s] of [[115, 1], [190, 0.8]] as const) {
      p.ell(x, 125 + (1 - s) * 30, 30 * s, 30 * s, "#ffe2c2", 8);
      p.poly(rr(x - 32 * s, 160 + (1 - s) * 20, x + 32 * s, 235, 18 * s), x < 150 ? "#e2453c" : "#3fa34d", 8);
    }
  } else { // up arrow out of the water
    p.poly([[150, 50], [230, 140], [185, 140], [185, 210], [115, 210], [115, 140], [70, 140]], "#3fbf5a", 10);
    p.stroke([[50, 235], [90, 225], [130, 238], [170, 225], [210, 238], [250, 228]], 12, "#2f7fe0");
  }
};

/** clipboard (240 x 320) */
export const fxClipboard = (p: Pen) => {
  p.poly(rr(20, 30, 220, 310, 16), "#b5814e", 10);
  p.poly(rr(42, 60, 198, 290, 6), "#ffffff", 0);
  p.poly(rr(85, 14, 155, 52, 10), "#c9ccd2", 8);
  for (let i = 0; i < 6; i++) p.stroke([[62, 92 + i * 32], [i % 2 ? 150 : 178, 92 + i * 32]], 7, "#8a96aa");
};

/** water drip (80 x 120) */
export const fxDrip = (p: Pen) => { p.poly([[40, 8], [62, 70], [40, 108], [18, 70]], "#bfe8ff", 6); };

/** cartoon sweat drop (100 x 140): big, glossy */
export const fxSweat = (p: Pen) => {
  p.poly([[50, 6], [82, 78], [50, 132], [18, 78]], "#9fdcff", 7);
  p.ell(40, 86, 9, 16, "#ffffff", 0);
};
/** shock marks (300 x 300): three thick strokes fanning up-out from the bottom-left */
export const fxShock = (p: Pen) => {
  p.line([[60, 200], [20, 110]], "#ffffff", 30);
  p.line([[120, 160], [130, 40]], "#ffffff", 30);
  p.line([[180, 200], [270, 120]], "#ffffff", 30);
};
/** anger vein (240 x 240): the four-curve cross */
export const fxVein = (p: Pen) => {
  const R = "#ff3b3b";
  for (const a of [0, 90, 180, 270]) {
    p.rot = [(a * Math.PI) / 180, 120, 120];
    p.poly([[100, 30], [140, 30], [140, 70], [170, 100], [100, 100]], R, 9);
  }
  p.rot = null;
};

// ---------------- v8.2 inserts ----------------
/** Dave's fist (yellow sleeve) gripping a red window-breaker, tip at top-left (400 x 400) */
export const fxHandTool = (p: Pen) => {
  p.poly([[250, 400], [395, 400], [330, 255], [235, 290]], "#f2c230", 12);           // sleeve
  p.line([[300, 280], [150, 120]], "#2b2f3a", 34);                                   // handle
  p.poly([[60, 120], [110, 50], [215, 100], [165, 170]], "#e0423a", 11);            // head
  p.poly([[44, 132], [70, 92], [60, 126]], "#d9dde0", 7);                           // steel tip
  p.ell(285, 268, 62, 52, "#fbf7f0", 11, 0, 360, -0.6);                              // fist
  for (let i = 0; i < 3; i++) p.line([[250 + i * 22, 236 + i * 10], [262 + i * 22, 258 + i * 10]], "#241726", 5, false);
};
/** red target: ring + crosshair, pulsing (300 x 300) */
export const fxTarget = (p: Pen) => {
  p.ell(150, 150, 120, 120, null, 0);
  p.g.lineWidth = 26; p.g.strokeStyle = "#ff2a2a"; p.g.beginPath(); p.g.arc(150, 150, 112, 0, Math.PI * 2); p.g.stroke();
  p.g.lineWidth = 10; p.g.strokeStyle = "#ffffff"; p.g.beginPath(); p.g.arc(150, 150, 112, 0, Math.PI * 2); p.g.stroke();
  p.g.lineWidth = 18; p.g.strokeStyle = "#ff2a2a"; p.g.beginPath(); p.g.arc(150, 150, 52, 0, Math.PI * 2); p.g.stroke();
  for (const [a, b, c, d] of [[150, 10, 150, 80], [150, 220, 150, 290], [10, 150, 80, 150], [220, 150, 290, 150]]) p.line([[a, b], [c, d]], "#ff2a2a", 16, true);
};
/** big red X (300 x 300) */
export const fxRedX = (p: Pen) => {
  p.line([[50, 50], [250, 250]], "#ff2a2a", 54, true);
  p.line([[250, 50], [50, 250]], "#ff2a2a", 54, true);
};
/** a cube of tempered glass (100 x 100) */
export const fxCube = (p: Pen, k: number) => {
  const o = [[0, 0], [8, -6], [-6, 4]][k % 3];
  p.poly([[20 + o[0], 30 + o[1]], [62 + o[0], 22 + o[1]], [78, 64], [34, 76]], "#e6f8ff", 6);
  p.poly([[20 + o[0], 30 + o[1]], [62 + o[0], 22 + o[1]], [70, 36], [30, 42]], "#ffffff", 0);
};
/** seatbelt buckle insert: Dave's thumb presses the red button, the latch plate pops out (500 x 500), u 0..1 = release */
export const fxBuckle = (p: Pen, u: number) => {
  const pop = Math.min(1, u * 3), out = 70 * pop;
  p.poly([[0, 120], [60, 60], [330 - out, 310 - out], [270 - out, 370 - out]], "#3a3f4a", 10);      // strap
  p.poly([[250 - out, 280 - out], [320 - out, 210 - out], [380 - out, 270 - out], [310 - out, 340 - out]], "#d9dde0", 10); // latch plate
  p.poly([[300, 300], [420, 180], [500, 260], [500, 500], [420, 500], [300, 380]], "#2b2f3a", 12);  // buckle body
  p.poly([[330, 300], [400, 230], [440, 270], [370, 340]], "#e0423a", 9);                           // red button
  const dy = 18 * (1 - pop);
  p.ell(430, 350 - dy, 70, 52, "#fbf7f0", 11, 0, 360, -0.7);                                        // thumb
  p.poly([[440, 400 - dy], [500, 350 - dy], [500, 500], [470, 500]], "#f2c230", 11);                 // sleeve
  if (pop > 0.2 && pop < 1) for (let i = 0; i < 3; i++) p.line([[230 - out - i * 20, 250 - out + i * 30], [190 - out - i * 20, 210 - out + i * 30]], "#ffffff", 8, false);
};
