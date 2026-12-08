# PLAYBOOK: cartoon survival shorts with Claude only

This is the rulebook behind "Car in Lake" (Stay Alive Minute, v8.3). It took 8+ versions. Every rule here comes from a real mistake that was fixed. `MASTER_PROMPT.md` tells Claude to follow this file.

Contents
1. Tools and setup
2. Story and script (the Dave formula)
3. Voice-over
4. Shots, camera and edit
5. The look (light, colour, texture, ink)
6. Characters and props
7. Sound, music and captions
8. QA and measuring
9. Publishing
10. Lessons learned: what made it look "cheap", and the fix
11. Timeline and effort

---

## 1. Tools and setup

| Need | Tool | Notes |
|---|---|---|
| Brain + all the work | **Claude Code** (desktop app or terminal) on your own Mac or PC | Claude writes the script, the code, the sound, and runs every render and check. |
| Animation | **Remotion** + `@remotion/three` (three.js) | 3D world with 2D cartoon characters, rendered from code. Free for individuals. |
| Runtime | Node 18+, Python 3.9+, ffmpeg | macOS: `brew install node python ffmpeg`. Windows: install Node and Python, and get ffmpeg from gyan.dev. |
| Voice | ElevenLabs (through Claude's ElevenLabs connector), or any TTS you like | Pick one calm narrator voice and keep it for the whole channel. |
| Music/SFX | Synthesized by Claude in Python (`code/audio/`), or royalty-free | Never copyrighted songs. |
| Optional: style measuring | A "clips checker" script that measures your MP4 against reference shorts (shot length, colour, brightness, dissolves) | Run it locally only. Read its code before you run it. |

Setup steps (Claude can do all of this for you; just say "set up the project in code/"):
1. `cd code && npm install`
2. `npx remotion studio` opens the preview. `npx remotion render ...` renders.
3. Disk: every Remotion bundle copies `public/` into the temp folder and never deletes it. Point `TMPDIR` (Mac) or `TEMP`/`TMP` (Windows) to a folder with space, and clear old `remotion-webpack-bundle-*` folders after a project.
4. A MacBook Air renders a 67 s 1080p short in ~6 min at `--concurrency 4`. The slow part is building and fixing shots, not the render.

---

## 2. Story and script: the Dave formula

**Why it works:** a lived story with a recurring dumb-but-likable character beats a listicle. The viewer learns the steps because they watched Dave get them wrong first.

Structure (160–200 words → 60–70 s at natural speed):

| # | Beat | Example (Car in Lake) |
|---|---|---|
| 1 | **Hook:** a counter-intuitive danger in ONE sentence | "The worst thing you can do in a sinking car is call for help." |
| 2 | **Meet the character** + set up a running gag | "Meet Dave. Dave had a perfect afternoon. Then he hit the wrong pedal." |
| 3 | **Escalation in 3 beats** | "Water at his feet. His ankles. His knees." |
| 4 | **The common mistake** | "So Dave does what everyone does. He calls 911." |
| 5 | **Joke beat** | "'I'm in a lake.' 'Which lake?'" |
| 6 | **Luckily / Unluckily** deadpan | "Luckily, a car floats for about a minute. Unluckily, that's about how long this call takes." |
| 7 | **The WHY via an everyday analogy** (~50–65% in) | "The water is pushing on that door like an elephant leaning on it." |
| 8 | **Expert credibility** (real person or agency) | "Cold-water scientist Gordon Giesbrecht tested this in real sinking cars." |
| 9 | **The fix as short commands**, 1–4 words each | "Seatbelt. Off. Window. Down. Won't open? Break it. Side window, near the corner." |
| 10 | **Payoff** | "Twenty seconds later, the car is gone. Everyone is on the shore." |
| 11 | **Callback** to the gag | "They still asked which lake." |
| 12 | **CTA** | "Send this to someone who drives with their kids. And follow Stay Alive Minute, because one minute is all you get." |

Script rules
- Facts from official sources only, with links in `facts.md`. Hard numbers beat adjectives ("6 inches knocks you over").
- Every line must be something you can SHOW. If you can't picture it, rewrite it.
- Never describe what the viewer already sees.
- The character can return in a series (Part 2 "after the lake, Dave bought a pickup... flood-proof").
- The CTA names a specific person to send it to.

See `examples/` for 3 full scripts.

---

## 3. Voice-over

- One narrator voice for the whole channel. Calm, friendly, slightly deadpan.
- **Natural speed.** A 1.2x speed-up was tried and rejected: too fast to follow.
- For ElevenLabs v3/v4 you can add light tags ([deadpan], [pause]) sparingly.
- Word timestamps: speech-to-text with word times → `words.json`. Every visual change is timed to a word: reactions land 0–3 frames BEFORE the word.
- **Dead-air cut** (keeps it punchy without speeding up):
  - `ffmpeg -i vo.wav -af silencedetect=noise=-40dB:d=0.15 -f null -`
  - Remove every silence, keeping 70 ms of pad on both sides, with an 8 ms fade at each join.
  - Re-time `words.json` to the cut file. Listen to the whole thing once: no word may be clipped.
  - Result for Car in Lake: 78 s raw → 67 s.
- Loudness: the final mix at -14.5 LUFS integrated, true peak ≤ -1.3 dBTP. Make the voice clearly louder than everything else.

---

## 4. Shots, camera and edit

### Shot rules (the most important section)
1. **Every VO line is visualized literally.** "Break it" → we see him break it. "Side window, near the corner" → we see the hit land on the corner.
2. **Show the character DOING the action in a medium shot.** Hand-only inserts, POV shots and face close-ups as the main visual all felt cheap and confusing. The viewer wants to see Dave unbuckle, Dave lower the window, Dave swing the breaker.
3. **Wide and medium by default. Never two character close-ups back to back.** At most 3–4 short close-up reaction beats per video. Back-to-back close-ups "break the flow".
4. **Shot length 2.4–3 s.** v8.1 had 41 shots/min (1 s each): too choppy. v8.3: 28 cuts in 67 s, median 2.4 s. Reference shorts run 11–22 shots/min.
5. **One idea per shot.** The red target + arrow + big X overlays were called "red attack": too many elements make a scene messy. Use at most one small, clean marker, or let the action explain it.
6. **Logic and continuity:**
   - Nothing passes through anything. People exit through the OPEN window, head first. Never through doors, roof or glass.
   - Expressions match the danger. Nobody smiles while the car sinks. Kids look worried and kneel on the seat.
   - Stage visibility: show the in-car steps while the car still floats high, so the window and buckle are above the waterline.
   - Props fully in frame or not at all (a half-cut stopwatch at the top looked broken).
   - The camera never ends up inside a character, a seat or the car body. Check every camera path.
7. **Something moves in every shot:** a camera push-in (0.15–0.35% per frame, faster on punch words), a lateral drift, or character action. No static holds over 4 frames.

### Shot-type mix that worked (67 s, 28 cuts)
- Establishing wide (lake, dock, sun) → medium of Dave in the car → wide of the car hitting the water → medium interior with water rising → medium of the phone call (joke) → wide of the floating car with a full stopwatch prop → medium of Dave shoving the door → wide gag (an elephant on the bank that won't budge) → medium of the expert → mediums of each step (buckle, window, breaker on the corner, windshield cracks but holds) → medium of the kids climbing out the window → wide underwater swim up → wide empty lake, family on the shore → medium callback → wide CTA.

### Transitions
- Default: a **~6-frame dissolve** with the camera move continuing through it (the "smooth fade"). v8.3: 89% of transitions.
- Hard cuts only on big beats (the splash, the glass breaking, the payoff).
- No 1–5-frame flash shots at cuts, no white flash frames. These read as glitches.
- Impact shake: flips sign every frame, decays over ~7 frames, only on real impacts.

### Depth of field
- Subtle background blur on mediums/close-ups (focus on the eyes). Wides stay sharp.

---

## 5. The look

The single biggest factor is **light**, not the characters.

Light
1. One sun as the key light. Shadows must cover the WHOLE frame: set the directional light's shadow camera extent to the visible scene. ~20–25% of the frame in shadow, long shadows from a lowish sun.
2. **No global bloom or haze.** Glow only on true emitters (sun disc, lamps, fire, screens).
3. Colours must not burn out: the red car stays red, wood stays orange, sand stays tan. Tone-map (ACES/neutral) and clamp the key.
4. Ambient occlusion / contact shadows on the ground and props only, never on faces.
5. Warm highlights (#FFB36B-ish key), cool violet-blue shadows (never brown or black).
6. Sunset: deep orange + violet, punchy sky, no pastel pink, no fog close up. Night: ONE saturated tint + ONE strong key, never muddy grey.

Colour targets (measured on reference shorts)
- Saturation ~0.31–0.57 (ours was 0.63 = too candy). Colourfulness 40–81. Brightness 60–129 (0–255 scale). Warm balance: R minus B around +15.
- Brightness should vary inside a shot (luma IQR 6–13): light pools, shade under trees, darker water. Flat even lighting looks cheap.

Texture and ink
- **Thin or no outlines on the environment.** Heavy ink on everything = clip-art look. The world reads through texture: wood grain on the dock, ripples, sky reflection, foam and glints on water, pebbles, grass blades, reeds, lily pads.
- Set dressing makes it feel real: buoys, a cooler, a fishing rod, rope, planks, birds, clouds.
- Characters DO get ink (see §6).
- Water: rippled surface with sky reflection and glints; never flat colour with white lines.

---

## 6. Characters and props

Characters (2D cards in the 3D world, drawn in Canvas2D)
- Big round **white heads**, shaded like a sphere: a bright centre falling to warm grey at the edge and chin, with the shadow side following the sun relative to the camera. Mirrored/left-facing characters must get the shading too (a common bug).
- **Variable-width brush outline:** thick bottom-right, thin top-left, warm brown-black (#201628–#2f1d28).
- **Wedge eyebrows** (heavy, tapered, pointed): their angle IS the expression. Simple dot or line eyes, a mouth library (grin, grimace, O, wavy panic, deadpan).
- ~3.5 head-heights tall, stick limbs, ink-dot hands, one bold outfit colour (Dave: yellow shirt), the same in every shot.
- Blinks every 0.5–2.3 s. A small walk bob. Planted feet. A contact shadow under the feet.
- FX on faces for comedy: spiral eyes, sweat drops, shrinking pupils. Use sparingly.

Props must be DETAILED and readable (~1 head tall when held)
- Seatbelt: a visible strap across the body, a metal tongue, a buckle with a red button.
- Window breaker: a red handle, a steel point, and a belt-cutter hook.
- Car interior: a dashboard with round gauges, a three-spoke steering wheel, a gear lever, padded seats with headrests and stitching, armrests, a door panel with a window switch.
- Car body: solid rounded panels, thick pillars, roof and headliner. **Never a wireframe of tubes.**
- Phone: big enough to read, with a simple call screen.
- Everything a character touches must look like the real object at a glance.

---

## 7. Sound, music and captions

- **SFX quiet and tasteful**, on real actions only: a buckle click, a window motor, a splash, a single glass break, bubbles. SFX ~6 dB under the voice.
- **Banned:** loud or long phone rings (use one short quiet ring), record scratches, harsh stingers, anything that makes viewers turn the volume down.
- Music: original (synthesized) or royalty-free, low and steady, ~13 dB under the voice, ducked on speech, a small resolve at the payoff. Never copyrighted songs.
- Captions: bold white sans with a black stroke, lower third, 1–3 words, the active word highlighted yellow, timed from `words.json`. Keep them clear of the YouTube UI at the bottom.
- Final master: -14.5 LUFS, true peak ≤ -1.3 dBTP.

---

## 8. QA and measuring

Frame QA (every render)
- `python code/scripts/short_qa.py final.mp4 out/qa shots.json` flags black, white, frozen and pop frames, plus loudness.
- Look at every cut and dissolve frame by frame. Real glitches seen in early versions: 1–5-frame flash shots at cuts, white flash frames, slow-motion stutter, the camera inside a kid's head, characters clipping through the car.
- Intended impact shakes may be flagged: check them by eye.

Rule check (Claude does this before showing you anything)
- [ ] Every VO line has a matching visual
- [ ] No two character close-ups in a row
- [ ] Shots 2.4–3 s, something moving in each
- [ ] One idea per shot, no big overlays
- [ ] Nothing clips through anything; exits through the open window
- [ ] Expressions match the danger
- [ ] Props fully in frame and detailed
- [ ] SFX quiet, no harsh sounds
- [ ] -14.5 LUFS

Style measuring (optional)
- A local checker script can measure your MP4 against reference shorts: shots per minute, median shot length, saturation, colourfulness, brightness, warm/cool balance, brightness variation inside a shot, sharpness and dissolve %.
- Car in Lake progression: v8.1 16/24 checks in range → v8.2 19/24 → v8.3 17/24. **v8.3 was the version the channel owner loved**, even with a lower score. The checker can't judge drawing, outlines or set design. Use it to catch pacing and colour problems; let your eye decide the rest.

---

## 9. Publishing

- Title: ≤ 60 chars + `#shorts`, framed as the viewer's emergency ("Your Car Just Drove Into a Lake. You Have 60 Seconds.").
- Description: 3 short lines (the danger, the steps, the key "don't"), the CTA line, 5 hashtags.
- 10–12 tags: the scenario, "how to escape …", "survival tips", the channel name.
- Category: Education.
- Schedule with any scheduler you use. Claude can draft it, but **nothing goes out without your explicit yes.**

---

## 10. Lessons learned: what made it look cheap, and the fix

| Problem (owner's feedback) | Cause | Fix |
|---|---|---|
| "VO too fast" | 1.2x speed-up | Natural speed + dead-air cut only |
| "Only his face here, I can't see the line" | Close-ups instead of action | Medium shots of the character doing each step |
| "Back-to-back close-ups ruin the flow" | Too many CU inserts | Hard rule: never 2 CUs in a row |
| "So messy, too many elements" / "red attack" | Big red targets, arrows, X overlays, water gush | One idea per shot; remove overlays |
| "Cheap style" | Heavy ink on the whole world, flat colours, wireframe car | Thin/no world ink, textures, solid car, warm sun + violet shade |
| "Smiling while sinking" | Default face left on | Expression pass on every shot |
| "They pass through the car" | No collision logic | Exit only through the open window; check every path |
| "Clock cut off at the top" | Prop half out of frame | Fully in frame or removed |
| "Phone ring super loud" | Harsh SFX | One short quiet ring; no record scratch |
| "Frame glitches" | Re-timing a sped-up VO, 1-frame shots | Shots placed directly on the VO timeline, min 9-frame shots, frame-by-frame QA |
| "Too choppy" | 41 shots/min | 2.4–3 s shots |
| Inconsistent faces, errors (AI video) | Google Flow / AI video generators | Everything rendered from code in Remotion |

---

## 11. Timeline and effort (Car in Lake, for reference)
- Script + facts: 30 min, plus 1 revision round.
- VO + timing + dead-air cut: 15 min.
- First full build: a few hours. Each later short reuses the world, characters and props, so expect 2–3 hours per short.
- Render: ~6 min on a MacBook Air (1080p, 67 s). QA: ~10 min.
- Expect 2–4 rounds of feedback before it's great. Give specific notes with timestamps and screenshots.
