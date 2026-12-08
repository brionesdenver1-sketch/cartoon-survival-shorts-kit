# Cartoon survival shorts kit (code only)

Remotion 4 + three.js / React Three Fiber. Flat 2D character cards in a 3D toon world, 1080x1920, 30 fps.

## Contents
- `src/index.ts`, `src/Root.tsx`: the compositions (`LakeShort` = Car in Lake v8.3, `FloodShort` = Flash Flood, `BridgeShort`).
- `src/videos/lake/`: Car in Lake (story.ts = shots, cameras and timing; world.ts; cast.ts; Overlay.ts = audio and captions).
- `src/videos/flood/`: Flash Flood, built the same way.
- `src/videos/bridge/`: the shared look modules (ink, lens blur, grade, toon characters, paint) that the others import.
- `scripts/`: `lake-stills.mjs` (stills), `short_qa.py` (frame-by-frame glitch and loudness QA), `sbs_sheet.py` (side-by-side sheets), `master_audio.sh` (-14.5 LUFS master), `vo_*.py` / `vo3_build.py` (voice timing tools), `look_metrics.py`.

## Not included
`node_modules/`, `public/` (voice, music, SFX, textures), renders, keys. Put your own audio in `public/<name>/` with the file names that the `Overlay.ts` files list.

## Use
```
npm install
INPUT_PROPS='{"noCaps":true}' COMP=FloodShort node scripts/lake-stills.mjs out/x_ 100,400 0.5
npx remotion render src/index.ts FloodShort out/flood.mp4 --gl=angle --concurrency=4
bash scripts/master_audio.sh in.mp4 out.mp4
```
