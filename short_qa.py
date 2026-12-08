"""Frame QA for a rendered short: flash frames, micro-shots, frozen runs, black/white frames.
usage: venv/python short_qa.py video.mp4 workdir"""
import sys, os, glob, subprocess
from PIL import Image
vid, wd = sys.argv[1], sys.argv[2]
FF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'node_modules/@remotion/compositor-darwin-arm64')
os.makedirs(wd, exist_ok=True)
for p in glob.glob(wd + '/*.png'): os.remove(p)
subprocess.run(['./ffmpeg', '-v', 'error', '-i', vid, '-vf', 'scale=48:86', wd + '/%04d.png'], cwd=FF, check=True)
F = [list(Image.open(p).convert('L').getdata()) for p in sorted(glob.glob(wd + '/*.png'))]
N = len(F[0]); df = lambda a, b: sum(abs(x - y) for x, y in zip(a, b)) / N
D = [0] + [df(F[i - 1], F[i]) for i in range(1, len(F))]
issues = []
for n in range(1, len(F) - 1):
    c = df(F[n - 1], F[n + 1])
    if D[n] > 10 and D[n + 1] > 10 and c < 0.6 * min(D[n], D[n + 1]): issues.append((n, 'flash frame'))
    m = sum(F[n]) / N
    if m < 8: issues.append((n, 'black frame'))
    if m > 245: issues.append((n, 'white frame'))
cuts = [n for n in range(len(D)) if D[n] > 30]
for a, b in zip(cuts, cuts[1:]):
    if b - a < 6: issues.append((a, f'micro-shot {b - a} frames'))
run = 0
for n in range(1, len(D)):
    run = run + 1 if D[n] < 0.05 else 0
    if run == 6: issues.append((n - 5, 'frozen 6+ frames'))
print(f'{len(F)} frames, {len(cuts)} hard cuts, {len(issues)} issues')
for n, k in issues: print(f'  frame {n} ({n/30:.2f}s): {k}')
