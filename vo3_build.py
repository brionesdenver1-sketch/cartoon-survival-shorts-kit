"""v8 on script v2: trim dead air of out/vo3/content.mp3 (pauses -> 70 ms each side, 8 ms fades), atempo 1.2,
map scribe word times (out/vo3/words.json) through both, write captions, the edit decision list and CTA beats."""
import wave, array, re, json, subprocess, os, sys
D = 'out/vo3'; FF = os.path.abspath('node_modules/@remotion/compositor-darwin-arm64')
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
SP = float(os.environ.get('SPEED', '1.2'))  # v8.2: natural speed (SPEED=1)
run('-i', W + '/trim.wav', '-af', f'atempo={SP}', '-c:a', 'libmp3lame', '-b:a', '192k', W + ('/vo12.mp3' if SP != 1 else '/vo_nat.mp3'))
chk = run('-i', W + '/trim.wav', '-af', 'silencedetect=noise=-40dB:d=0.15', '-f', 'null', '-').stderr.count('silence_start')
print(f'gaps {len(keep)-1}  raw {n/sr:.2f}s -> trimmed {len(out)/sr:.2f}s -> {SP}x {len(out)/sr/SP:.2f}s  silences left {chk}')
def tmap(x):
    for s, e, o in segs:
        if x < s: return o / SP            # inside a removed gap: snap to the join
        if x <= e: return (o + x - s) / SP
    s, e, o = segs[-1]; return (o + e - s) / SP
J = json.load(open(D + '/words.json'))
J = J.get('words', J) if isinstance(J, dict) else J
words = []
for x in J:
    txt = (x.get('text') or x.get('word') or '').strip()
    if x.get('type', 'word') != 'word' or not txt or txt.startswith('[') or txt.endswith(']'): continue
    words.append([txt, round(tmap(float(x['start'])), 3), round(tmap(float(x['end'])), 3)])
clip = 0
for x in J:
    if x.get('type','word') != 'word' or (x.get('text') or '').startswith('[') or (x.get('text') or '').strip().endswith(']'): continue
    a0, a1 = float(x['start']), float(x['end'])
    for (s0, e0, _), (s1, e1, _) in zip(segs, segs[1:]):
        if a0 < s1 - 0.02 and a1 > e0 + 0.02: clip += 1; print('  word overlaps a cut:', x['text'], a0, a1, 'cut', round(e0, 2), round(s1, 2))
print(len(words), 'spoken words; VO ends', words[-1][2], '; words overlapping a removed gap:', clip)
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
# ---- v2 phrases -> v7 footage (v7 VO seconds) ----
PH = [("The worst thing you can do in a sinking car is call for help.", 0.09, 3.69),
      ("Meet Dave. Dave had a perfect afternoon.", 3.69, 5.93),
      ("Then he hit the wrong pedal.", 5.93, 7.37),
      ("The car hits the lake, and floats.", 7.37, 9.53),
      ("For now.", 9.53, 10.62),
      ("Water at his feet.", 10.62, 12.25), ("His ankles.", 12.25, 13.21), ("His knees.", 13.21, 14.25),
      ("So Dave does what everyone does.", 14.25, 15.25), ("He calls 911.", 15.25, 17.13),
      ("What's your emergency?", 19.53, 20.28), ("I'm in a lake.", 15.61, 17.13), ("Which lake?", 20.28, 21.1),
      ("Luckily, a car floats for about a minute.", 17.13, 19.53), ("Unluckily, that's about how long this call takes.", 19.53, 22.2),
      ("So he shoves the door.", 22.2, 23.56), ("Nothing.", 23.56, 24.15),
      ("The water outside is pushing on that door", 24.57, 26.9), ("like an elephant leaning on it.", 31.1, 32.6),
      ("And Dave is not stronger than an elephant.", 32.6, 34.5),
      ("Cold-water scientist Gordon Giesbrecht tested this in real sinking cars.", 55.45, 60.41),
      ("His answer is four words.", 60.41, 61.9),
      ("Seatbelt. Off.", 95.0, None),
      ("Window. Down, while the power still works.", 100.0, None), ("Won't open? Break it.", 75.0, None),
      ("Side window, near the corner.", 80.0, None),
      ("Never the windshield. It cracks, but it holds.", 85.0, None),
      ("Children. Out first, oldest first, so they can help the little ones.", 46.45, 50.09),
      ("Then out. Swim up, toward the light.", 50.09, 52.57),
      ("Twenty seconds later, the car is gone.", 92.0, None), ("Everyone is on the shore.", 62.05, 63.0),
      ("And the 911 call? Dave made it from the shore.", 63.0, 63.72),
      ("They still asked which lake.", 63.75, 64.55)]
CTA_TXT = "Send this to someone who drives with their kids. And follow YOUR CHANNEL, because one minute is all you get."
# align transcript words to the script tokens (difflib), so every spoken word gets its phrase index
import difflib
stoks = []; sph = []
for k, (text, _, _) in enumerate(PH + [(CTA_TXT, 0, 0)]):
    for t in text.replace('-', ' ').split():
        if norm(t): stoks.append(norm(t)); sph.append(k)
wt = [norm(w_[0].replace('-', '')) for w_ in words]
sm = difflib.SequenceMatcher(None, wt, stoks, autojunk=False)
phrase_of = {}
for blk in sm.get_matching_blocks():
    for d in range(blk.size): phrase_of[blk.a + d] = sph[blk.b + d]
last = 0
for j in range(len(words)):  # unmatched words (e.g. "nine one one") inherit the previous phrase
    if j in phrase_of: last = phrase_of[j]
    else: phrase_of[j] = last
print('matched', sum(b.size for b in sm.get_matching_blocks()), 'of', len(words), 'words to', len(stoks), 'script tokens')
edl = []
for k, (text, oa, ob) in enumerate(PH):
    idx = [j for j in range(len(words)) if phrase_of[j] == k]
    if not idx: print('NO WORDS for', text); sys.exit(1)
    edl.append([words[idx[0]][1], None, oa, ob])
for k in range(len(edl)): edl[k][1] = edl[k + 1][0] if k + 1 < len(edl) else None
for k in range(len(edl) - 1):
    if edl[k][3] is None: edl[k][3] = edl[k][2] + edl[k][1] - edl[k][0]  # virtual shot: real time
cta_idx = [j for j in range(len(words)) if phrase_of[j] == len(PH)]
cta_at = words[cta_idx[0]][1] if cta_idx else words[-1][2] + 0.3
edl[-1][1] = cta_at
if edl[-1][3] is None: edl[-1][3] = edl[-1][2] + cta_at - edl[-1][0]
vo_end = words[-1][2]; total = round(vo_end + 0.8, 3)
edl.append([cta_at, total, 64.6, 64.6 + total - cta_at])
edl = [[round(x, 3) for x in e] for e in edl]
# ---- CTA beats from the CTA words ----
cw = [(norm(words[j][0]), words[j][1]) for j in cta_idx]
def at(word, nth=0, default=0.0):
    hits = [t for w_, t in cw if w_ == word]
    return round(hits[nth] - cta_at, 3) if len(hits) > nth else default
beats = {"share": at("send"), "sent": at("kids", 0, 1.2), "follow": at("follow", 0, 2.0), "followed": at("minute", 0, 2.9),
         "watch": at("one", 0, 3.3), "zero": at("get", 0, 4.6)}
# ---- captions: 1-3 words, break on punctuation / phrase change ----
caps = []; grp = []
for k, w_ in enumerate(words):
    grp.append(w_)
    nxt = k + 1 < len(words) and words[k + 1]
    if not nxt or phrase_of.get(k) != phrase_of.get(k + 1) or w_[0][-1] in '.,?!' or len(grp) == 3:
        caps.append(grp); grp = []
capout = []
for k, g in enumerate(caps):
    b = caps[k + 1][0][1] if k + 1 < len(caps) else g[-1][2] + 0.4
    b = min(b, g[-1][2] + 0.35)
    capout.append({"a": g[0][1], "b": round(b, 3), "w": [[x[0].replace('"', "").replace("\u201c", "").replace("\u201d", ""), x[1]] for x in g]})
open('src/videos/lake/caps.ts', 'w').write('export const CAPS: {a:number;b:number;w:[string,number][]}[] = ' + json.dumps(capout) + ';\n')
SOFT_KEYS = ('Meet Dave.', 'Cold-water scientist', 'Seatbelt. Off.', 'Twenty seconds later', 'Everyone is on the shore.')
soft = [edl[k][0] for k, p in enumerate(PH) if p[0].startswith(SOFT_KEYS)]
open('src/videos/lake/warpData.ts', 'w').write('// generated by scripts/vo3_build.py: [new start, new end, v7 start, v7 end] seconds, one row per v2 phrase\n'
    f'export const EDL: [number, number, number, number][] = {json.dumps(edl)};\nexport const NEW_TOTAL_S = {total};\nexport const NEW_CTA_S = {round(cta_at, 3)};\n'
    f'export const CTA_BEATS: Record<string, number> | null = {json.dumps(beats)};\n'
    f'export const SOFT: number[] = {json.dumps(soft)};\n')
json.dump({"words": words, "edl": edl, "beats": beats}, open(D + '/timing.json', 'w'), indent=1)
print('phrases', len(PH), 'CTA at', round(cta_at, 2), 'beats', beats, 'total', total)
for e, p in zip(edl, PH + [("CTA",)]): print(f'{e[0]:6.2f}-{e[1]:6.2f}  v7 {e[2]:5.2f}-{e[3]:5.2f}  x{(e[3]-e[2])/max(.01,e[1]-e[0]):.2f}  {p[0][:50]}')
