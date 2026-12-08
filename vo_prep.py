"""generic: python3 scripts/vo_prep.py out/p2 -> trim.wav, vo12.mp3, timing.json (word times on the 1.2x timeline)"""
import wave, array, re, json, subprocess, os, sys
D = sys.argv[1]; FF = os.path.abspath('node_modules/@remotion/compositor-darwin-arm64')
run = lambda *a: subprocess.run([FF + '/ffmpeg', '-hide_banner', '-y', *a], cwd=FF, capture_output=True, text=True)
src = os.path.abspath(D + '/content.mp3'); W = os.path.abspath(D)
run('-i', src, '-ac', '1', '-c:a', 'pcm_s16le', W + '/orig.wav')
sil = run('-i', W + '/orig.wav', '-af', 'silencedetect=noise=-40dB:d=0.15', '-f', 'null', '-').stderr
r = wave.open(W + '/orig.wav'); sr = r.getframerate(); n = r.getnframes(); a = array.array('h', r.readframes(n)); r.close()
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', sil)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', sil)]
if len(en) < len(st): en.append(n / sr)
PAD = int(.07 * sr); F = int(.008 * sr); keep = []; cur = 0
for s, e in zip(st, en):
    S = int(s * sr); E = min(n, int(e * sr))
    if S == 0: cur = max(0, E - PAD); continue
    if E >= n - 1: keep.append((cur, min(n, S + PAD))); cur = None; break
    keep.append((cur, S + PAD)); cur = E - PAD
if cur is not None: keep.append((cur, n))
out = array.array('h'); segs = []
for i, (s, e) in enumerate(keep):
    seg = a[s:e]; L = len(seg)
    if i > 0:
        for k in range(min(F, L)): seg[k] = int(seg[k] * k / F)
    if i < len(keep) - 1:
        for k in range(min(F, L)): seg[L - 1 - k] = int(seg[L - 1 - k] * k / F)
    segs.append((s / sr, e / sr, len(out) / sr)); out.extend(seg)
w = wave.open(W + '/trim.wav', 'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(out.tobytes()); w.close()
run('-i', W + '/trim.wav', '-af', 'atempo=1.2', '-c:a', 'libmp3lame', '-b:a', '192k', W + '/vo12.mp3')
chk = run('-i', W + '/trim.wav', '-af', 'silencedetect=noise=-40dB:d=0.15', '-f', 'null', '-').stderr.count('silence_start')
print(f'gaps {len(keep)-1}  raw {n/sr:.2f}s -> trimmed {len(out)/sr:.2f}s -> 1.2x {len(out)/sr/1.2:.2f}s  silences left {chk}')
def tmap(x):
    for s, e, o in segs:
        if x < s: return o / 1.2            # inside a removed gap: snap to the join
        if x <= e: return (o + x - s) / 1.2
    s, e, o = segs[-1]; return (o + e - s) / 1.2
J = json.load(open(D + '/words.json'))
J = J.get('words', J) if isinstance(J, dict) else J
words = []
for x in J:
    txt = (x.get('text') or x.get('word') or '').strip()
    if x.get('type', 'word') != 'word' or not txt or txt.startswith('['): continue
    words.append([txt, round(tmap(float(x['start'])), 3), round(tmap(float(x['end'])), 3)])
clip = 0
for x in J:
    if x.get('type','word') != 'word' or (x.get('text') or '').startswith('['): continue
    a0, a1 = float(x['start']), float(x['end'])
    for (s0, e0, _), (s1, e1, _) in zip(segs, segs[1:]):
        if a0 < s1 - 0.02 and a1 > e0 + 0.02: clip += 1; print('  word overlaps a cut:', x['text'], a0, a1, 'cut', round(e0, 2), round(s1, 2))
print(len(words), 'spoken words; VO ends', words[-1][2], '; words overlapping a removed gap:', clip)

json.dump({"words": words}, open(D + "/timing.json", "w"))
line = []
for w_, a_, b_ in words:
    line.append(f"{w_}@{a_:.2f}")
    if w_[-1] in ".?!": print(" ".join(line)); line = []
if line: print(" ".join(line))
