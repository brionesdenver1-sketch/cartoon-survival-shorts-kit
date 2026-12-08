// Our own 2D effect drawings for the car-fire short (Pen API from the bridge template).
import { Pen } from "../bridge/toon";
type P2 = [number, number];

/** cartoon flame (300 x 400, base at y 390): red-orange outer tongue, yellow core, ink outline. v = flicker variant 0..7 */
export const fxFlame = (p: Pen, v: number) => {
  const tip = (k: number, amp: number) => amp * Math.sin(v * 1.7 + k * 2.3);
  const outer: P2[] = [[40, 390], [22, 300], [52, 210 + tip(1, 18)], [78, 250], [96, 120 + tip(2, 25)], [128, 190], [150, 18 + tip(3, 22)],
    [176, 170], [206, 96 + tip(4, 24)], [222, 230], [250, 186 + tip(5, 18)], [278, 300], [260, 390]];
  p.poly(outer, "#ef5a24", 9);
  const mid: P2[] = [[78, 388], [64, 316], [92, 262 + tip(6, 12)], [112, 286], [150, 120 + tip(7, 18)], [184, 270], [206, 236 + tip(8, 14)], [232, 318], [222, 388]];
  p.poly(mid, "#ff9a2e", 0);
  const core: P2[] = [[108, 388], [100, 340], [124, 312], [150, 230 + tip(9, 14)], [174, 314], [198, 340], [192, 388]];
  p.poly(core, "#ffe36a", 0);
};

/** smoke puff (256 x 256): soft round cluster, shade 0 light grey .. 2 near black, alpha baked in */
export const fxSmoke = (p: Pen, shade: number, alpha: number, v: number) => {
  const g = p.g;
  const cols = ["206,206,210", "140,138,140", "62,58,60"];
  const c = cols[Math.max(0, Math.min(2, shade))];
  const blobs: [number, number, number][] = [[128, 140, 78], [86, 150, 54], [172, 152, 56], [112, 100, 50], [156, 104, 46]];
  g.save();
  for (let i = 0; i < blobs.length; i++) {
    const [x, y, r] = blobs[i], ox = 10 * Math.sin(v * 2.1 + i), oy = 8 * Math.cos(v * 1.3 + i * 2);
    const gr = g.createRadialGradient(x + ox, y + oy, r * 0.2, x + ox, y + oy, r);
    gr.addColorStop(0, `rgba(${c},${alpha.toFixed(3)})`); gr.addColorStop(0.7, `rgba(${c},${(alpha * 0.75).toFixed(3)})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
};

/** the tyre pop: a jagged white-yellow burst (400 x 400) */
export const fxPop = (p: Pen, t: number) => {
  const e = 1 - (1 - t) ** 3, pts: P2[] = [];
  for (let k = 0; k < 16; k++) { const r = (k % 2 ? 70 : 170) * (0.4 + 0.6 * e), a = (k * Math.PI) / 8; pts.push([200 + r * Math.cos(a), 200 + r * Math.sin(a)]); }
  p.poly(pts, t < 0.5 ? "#fff6c2" : "#ffd25a", 8);
};

/** water mist where the hose hits (256 x 256) */
export const fxMist = (p: Pen, v: number) => {
  const g = p.g;
  for (let i = 0; i < 7; i++) {
    const x = 128 + 70 * Math.sin(v * 1.9 + i * 2.4), y = 128 + 50 * Math.cos(v * 1.1 + i * 1.7), r = 30 + 14 * (i % 3);
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, "rgba(235,246,255,0.7)"); gr.addColorStop(1, "rgba(235,246,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
};

/** green highway sign: EXIT / 2 MI with an arrow up-right (1024 x 560) */
export const drawExitSign = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#1f6b3a"; g.fillRect(0, 0, 1024, 560);
  g.strokeStyle = "#f4f4ee"; g.lineWidth = 16; g.strokeRect(22, 22, 980, 516);
  g.fillStyle = "#f4f4ee"; g.font = "900 190px Helvetica, Arial, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("EXIT", 80, 190);
  g.font = "900 150px Helvetica, Arial, sans-serif"; g.fillText("2 MI", 96, 400);
  g.save(); g.translate(790, 300); g.rotate(-Math.PI / 4);
  g.fillRect(-30, -40, 60, 220);
  g.beginPath(); g.moveTo(-110, -30); g.lineTo(0, -170); g.lineTo(110, -30); g.closePath(); g.fill();
  g.restore();
};
