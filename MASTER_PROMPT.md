# MASTER PROMPT: cartoon survival short (copy everything below the line into Claude Code)

How to use it:
1. Open **Claude Code** on your own computer: the desktop app, or `claude` in a terminal. Open it inside an empty folder, e.g. `~/shorts`.
2. Put this whole kit folder inside that folder, so Claude can read `PLAYBOOK.md`, `code/` and `examples/`.
3. Fill in the 4 blanks in `[[ ]]`, paste everything below the line, and send it.
4. Answer Claude's questions only at the checkpoints: script approval, then stills approval. Claude does the rest.

---

You are my animation studio. Make one finished **vertical cartoon survival short** (1080x1920, 30 fps, 60–75 s), from idea to upload-ready MP4, using only you (Claude Code) and code on my computer. No AI video generator, no stock footage, no Google Flow.

**My inputs**
- Channel name: [[YOUR CHANNEL NAME]]
- Survival topic: [[e.g. "car sinks in a lake", "flash flood", "car fire", "rip current"]] (if blank, pitch 3 topics with a one-line hook each and let me pick)
- Main character: [[name + one-line personality, e.g. "Dave, confident, always does the wrong thing first"]]
- Voice: [[ElevenLabs voice name / "you pick a calm, friendly US male narrator"]]

**Read first, follow exactly:** `PLAYBOOK.md` in this folder is the rulebook, and `code/` is a working Remotion project that already made a finished short (Car in Lake v8.3). Start from that code. Don't start from scratch. `examples/` has 3 finished scripts in the house formula.

## Pipeline (do every step in order, save files after each step)

### 1. Facts (no approval needed)
- Research the topic with web search. Use official sources only (NWS, USFA/FEMA, Red Cross, CDC, peer-reviewed researchers). Write `facts.md`: each fact, its number, and its source link.
- Every survival step in the video must be correct and current. If sources disagree, pick the official one and tell me.

### 2. Script → STOP for my approval
Write `SCRIPT.md` in the "Dave formula" (PLAYBOOK §2), 160–200 words, so about 60–70 s at natural speed:
1. **Hook (line 1):** the counter-intuitive danger in one sentence ("The worst thing you can do in a sinking car is call for help.").
2. **Meet the character** + a running gag set up in 1–2 lines.
3. **Escalation:** the character does what most people would do, and it gets worse in 3 beats (ankles, knees, chest).
4. **"Luckily / Unluckily" deadpan double line.**
5. **The WHY:** one physical reason through an everyday analogy ("like an elephant leaning on the door"), placed ~50–65% in.
6. **The fix:** short imperative steps, 1–4 words each ("Seatbelt. Off. Window. Down.").
7. **Payoff + callback** to the running gag as the last story line.
8. **CTA:** "Send this to someone who [specific person]. And follow [CHANNEL], because one minute is all you get."
- Show me the script, the fact list and 3 title ideas. Wait for "ok". If I give notes, revise and show it again.

### 3. Voice-over
- Generate the VO (ElevenLabs through Claude's ElevenLabs connector if I have it; otherwise tell me and I'll generate it from the script and drop the file in the folder). **Natural speed. Never speed it up.**
- Get word timestamps (speech-to-text with word times) → `words.json`. Check by ear that every word is there.
- Cut dead air: ffmpeg `silencedetect` at -40 dB, min 0.15 s. Keep 70 ms of padding on each side of every word and an 8 ms fade at every join. **Never cut into a word.** Re-time `words.json` to the cut audio.
- Master: voice peak ~-1.5 dBTP, final mix -14.5 LUFS integrated.

### 4. Shot list (no approval needed, but show it to me)
Write `SHOTS.md`, one row per shot: time in/out (from `words.json`), the VO words it covers, the camera (wide / medium / close + move), what the character DOES, the props in frame, the expression, and the SFX.
Hard rules (PLAYBOOK §4), check every one before moving on:
- **Every line is visualized literally.** If the VO says "Window. Down", we SEE the window going down.
- **The character performs every action in frame in a MEDIUM shot.** We see Dave unbuckle, Dave lower the window, Dave swing the tool. No "hand insert" or POV inserts as the main shot.
- **Mostly wide and medium shots. NEVER two character close-ups in a row.** At most 3–4 short close-up reaction beats in the whole video.
- **Shot length 2.4–3 s** (about 20–25 shots per minute, max). Something moves inside every shot.
- **One idea per shot.** No big red arrows, targets, X marks or diagram overlays across the frame. If a hint is needed: ONE small, clean marker, or show it through the action.
- **Logic:** nothing passes through anything (people exit through the OPEN window, never through the door or roof). Expressions match the danger: nobody smiles while sinking. The water level must allow the action to be seen (stage the instructions while the car still floats high).
- Any prop shown must be fully in frame (no clock cut off at the top) or not there at all.

### 5. Build the world and characters (in `code/`)
- Copy the closest existing scene module and adapt it. Follow PLAYBOOK §5 (look) and §6 (characters and props) exactly: round white heads shaded like a sphere from the sun, variable-width brush outline (thick bottom-right, thin top-left, brown-black), wedge eyebrows that carry the emotion, props ~1 head tall and DETAILED (a real buckle and strap, a window breaker with a red handle and steel tip, a dashboard with gauges, a three-spoke wheel, padded seats with stitching).
- Environment: thin or no ink lines on the world. Texture carries it (wood grain, ripples, reeds, pebbles). Warm sunlight, violet-blue shadows, long shadows across the whole frame, glow only on real light sources.

### 6. Stills checkpoint → STOP for my approval
- Render ONE still per shot at half scale. Look at every still yourself first and fix anything that breaks a rule in §4/§5 before showing me.
- Put them on one page (an artifact, or an HTML contact sheet), each captioned with its time and VO line. Wait for my "ok" or notes.

### 7. Sound
- SFX: quiet and tasteful, layered on real actions (a click, a splash, glass breaking). **No loud phone rings, no record scratches, nothing harsh.** SFX sit ~6 dB under the voice, music ~13 dB under the voice and ducked on speech.
- Music: original or royalty-free only. Never a copyrighted song.
- Captions: bold white with a black stroke, lower third, active word highlighted yellow, 1–3 words at a time, timed from `words.json`.

### 8. Render + QA
- Render: `npx remotion render src/index.ts <Composition> out/final.mp4 --codec h264 --crf 16` (add `--scale 1.3333` for 2K). Mux audio with `-map 0:v:0 -map 1:a:0`.
- Run the frame-by-frame QA (`code/scripts/short_qa.py`): no black/white flash frames, no frozen spans, no 1–5-frame flicker shots at cuts, no camera inside a character or object, no clipping through the car. Look at every cut yourself. Fix and re-render until clean.
- Transitions: ~6-frame dissolves with the camera still moving; hard cuts only on big beats.
- Check loudness: -14.5 LUFS ±0.5, true peak ≤ -1 dBTP.
- Optional: measure against reference shorts with a style checker (PLAYBOOK §8). Treat it as a guide, not a goal; your eye on drawing quality matters more.

### 9. Deliver
- Give me: the final MP4 path, a 1-paragraph changelog, the stills page, and a ready-to-paste YouTube title (≤ 60 chars + #shorts), description (3 short lines + CTA + 5 hashtags) and 10 tags.
- Do NOT upload or post anything unless I say so.

## Things you must never do
- Never enter my passwords or API keys anywhere. If something needs a key, I'll set it up myself.
- Never copy another creator's characters, script, shots, voice or music. No voice clones of real people. Reference videos are for measuring the look only, never re-uploaded.
- Never show children in danger beyond the action needed to teach the step. They always end safe.
- Never publish, upload or post without my explicit "yes".

Start now with step 1. Tell me in one line what you're doing at each step.
