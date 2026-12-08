"""v8: phrase->segment map for the Justin VO (original timeline), syllable-spread words snapped to energy dips,
mapped through the dead-air trim (segs.json) and atempo 1.2; writes src/videos/lake/caps.ts and warpData.ts."""
import wave, array, math, re, json, sys
W = 'out/vo2'
r = wave.open(W + '/orig.wav'); sr = r.getframerate(); A = array.array('h', r.readframes(r.getnframes()))
t = open(W + '/sil.txt').read()
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', t)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', t)]
SP = []; cur = 0.0
for s, e in zip(st, en):
    if s > 0.001: SP.append((cur, s))
    cur = e
# segment index -> text ('' = breath/sigh, no caption)
P = {0: "The worst thing you can do in a sinking car is call for help.", 1: "A calm afternoon.", 2: "A wet dock.", 3: "One wrong pedal.",
     4: "", 5: "The car hits the lake,", 6: "and floats.", 7: "For now.", 8: "Water creeps in around your feet.", 9: "Then your ankles.",
     10: "Then your knees.", 11: "You grab your phone and dial 911.", 12: "", 13: "Luckily,", 14: "most cars float for about a minute.",
     15: "Unluckily,", 16: "that's about how long the call takes.", 17: "", 18: "So you shove the door.", 19: "It won't budge.",
     20: "You see, once the water outside is higher than inside,", 21: "it presses on that door like the weight of a small car.",
     22: "It's like pushing a door with an elephant leaning on the other side.", 23: "So forget the door.", 24: "Seatbelt off.",
     25: "Window down,", 26: "while the power still works.", 27: "Won't open?", 28: "Break it.", 29: "Not the windshield.", 30: "It's laminated.",
     31: "It cracks, but it holds.", 32: "Hit a side window,", 33: "near the corner.", 34: "Kids go first.",
     35: "Oldest first, so they can help the little ones.", 36: "Then you.", 37: "Swim up,", 38: "toward the light.", 39: "Seatbelt.",
     40: "Window.", 41: "Children.", 42: "Out.", 43: "Cold water researcher Gordon Giesbrecht tested it in real sinking cars. He calls it",
     44: "SWOC.", 45: "And the phone call?", 46: "Make it", 47: "from the shore."}
SYL = {"911.": 3, "SWOC.": 1, "Giesbrecht": 2, "researcher": 3, "afternoon.": 3, "laminated.": 4, "windshield.": 2, "elephant": 3,
       "Luckily,": 3, "Unluckily,": 4, "Children.": 2, "Seatbelt.": 2, "Seatbelt": 2, "Window.": 2, "Window": 2, "window,": 2, "pushing": 2,
       "leaning": 2, "other": 2, "presses": 2, "higher": 2, "inside,": 2, "outside": 2, "water": 2, "Water": 2, "minute.": 2, "about": 2,
       "around": 2, "ankles.": 2, "pedal.": 2, "power": 2, "Oldest": 2, "little": 2, "toward": 2, "corner.": 2, "open?": 2, "Gordon": 2,
       "sinking": 2, "forget": 2, "Cold": 1}
def syl(w):
    if w in SYL: return SYL[w]
    v = re.findall(r'[aeiouy]+', w.lower().strip('.,?!')); n = len(v)
    if w.lower().strip('.,?!').endswith('e') and n > 1: n -= 1
    return max(1, n)
H = int(sr * 0.01)
def env(a, b):
    out = []
    for i in range(int(a * sr), int(b * sr) - H, H):
        seg = A[i:i + H]; out.append(math.sqrt(sum(x * x for x in seg) / H))
    return out
words = []  # (word, start_orig, end_orig)
for i, (a, b) in enumerate(SP):
    txt = P[i]
    if not txt: continue
    ws = txt.split(); wt = [syl(w) + 0.35 for w in ws]; T = sum(wt)
    e = env(a, b); bounds = [a]; acc = 0
    for k in range(len(ws) - 1):
        acc += wt[k]; g = a + (b - a) * acc / T
        # snap to the quietest 10 ms frame within +-70 ms
        gi = int((g - a) / 0.01); lo, hi = max(1, gi - 7), min(len(e) - 1, gi + 7)
        j = min(range(lo, hi + 1), key=lambda q: e[q]) if hi > lo else gi
        bounds.append(max(bounds[-1] + 0.06, a + j * 0.01))
    bounds.append(b)
    for k, w in enumerate(ws): words.append([w, bounds[k], bounds[k + 1], i])
segs = json.load(open(W + '/segs.json'))
def tmap(x):  # original -> final (trim then 1.2x)
    for s, e, o in segs:
        if x <= e + 1e-6: return (o + max(0.0, x - s)) / 1.2
    s, e, o = segs[-1]; return (o + (e - s)) / 1.2
for w in words: w[1] = round(tmap(w[1]), 3); w[2] = round(tmap(w[2]), 3)
print(len(words), 'words; last ends', words[-1][2])
# ---- captions: 1-3 words, break after punctuation / segment ends ----
caps = []; grp = []
for k, w in enumerate(words):
    grp.append(w)
    nxt = words[k + 1] if k + 1 < len(words) else None
    end = nxt is None or nxt[3] != w[3] or w[0][-1] in '.,?!' or len(grp) == 3
    if end:
        caps.append(grp); grp = []
out = []
for k, g in enumerate(caps):
    a = g[0][1]; b = caps[k + 1][0][1] if k + 1 < len(caps) else g[-1][2] + 0.3
    if b - g[-1][2] > 0.35: b = g[-1][2] + 0.35  # don't hold a caption over a pause/breath
    out.append({"a": round(a, 3), "b": round(b, 3), "w": [[w[0], w[1]] for w in g]})
open('src/videos/lake/caps.ts', 'w').write('export const CAPS: {a:number;b:number;w:[string,number][]}[] = ' + json.dumps(out) + ';\n')
# ---- warp anchors: old v7 phrase starts -> new phrase starts ----
old = open('out/caps.ts.before_v8.bak').read(); oc, _ = json.JSONDecoder().raw_decode(old[old.index('= [') + 2:])
ow = [(w, s) for c in oc for w, s in c['w']]
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())
anch = []; oi = 0
for i in sorted(set(w[3] for w in words)):
    first = next(w for w in words if w[3] == i)
    # find this phrase's first word in the old word list, in order
    seq = [norm(w[0]) for w in words if w[3] == i][:3]
    for j in range(oi, len(ow) - len(seq) + 1):
        if [norm(x[0]) for x in ow[j:j + len(seq)]] == seq:
            anch.append((round(ow[j][1], 3), first[1])); oi = j + 1; break
    else: print('no match', i, seq)
CTA_OLD = 64.6
new_cta = round(words[-1][2] + 0.3, 3)
anch.append((CTA_OLD, new_cta))
pass
for k in range(1, len(anch)): assert anch[k][0] > anch[k - 1][0] and anch[k][1] > anch[k - 1][1], anch[k]
total = new_cta + 4.0
open('src/videos/lake/warpData.ts', 'w').write(
    '// generated by scripts/vo_retime.py: [v7 VO s, v8 VO s] anchors at phrase starts\n'
    f'export const WARP: [number, number][] = {json.dumps(anch)};\n'
    f'export const NEW_TOTAL_S = {round(total, 3)};\nexport const NEW_CTA_S = {new_cta};\nexport const CTA_BEATS = null;\n')
print('anchors', len(anch), 'cta', new_cta, 'total', round(total, 2))
for k in range(1, len(anch)): print(anch[k], round((anch[k][1]-anch[k-1][1])/(anch[k][0]-anch[k-1][0]), 2), end=' | ')
