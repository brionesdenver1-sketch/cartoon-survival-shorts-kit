"""Look numbers for a still (any size; outline px reported at 1080 wide).
shadow %: non-ink pixels darker than 0.72 x the frame's median luma; ink: luma < 0.1; outline px: median run length of ink pixels."""
import sys, json
from PIL import Image
import numpy as np
def metrics(path):
    im = Image.open(path).convert('RGB'); w, h = im.size
    a = np.asarray(im).astype(np.float32) / 255
    a = np.concatenate([a[: int(h * 0.74)], a[int(h * 0.84):]])  # skip the caption band
    L = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    mx, mn = a.max(-1), a.min(-1); S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    ink = L < 0.1; med = np.median(L[~ink])
    shade = (~ink) & (L < 0.72 * med)
    runs = []
    for m in (ink, ink.T):
        for row in m[::4]:
            d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]]))
            st, en = np.where(d == 1)[0], np.where(d == -1)[0]
            r = en - st; runs += list(r[(r >= 1) & (r <= 30)])
    return dict(bright=round(float(mx.mean()), 3), sat=round(float(S.mean()), 3), shadow_pct=round(100 * float(shade.mean()), 1),
                ink_pct=round(100 * float(ink.mean()), 1), outline_px_1080=round(float(np.median(runs)) * 1080 / w, 1) if runs else 0)
if __name__ == '__main__':
    print(json.dumps({p: metrics(p) for p in sys.argv[1:]}, indent=1))
