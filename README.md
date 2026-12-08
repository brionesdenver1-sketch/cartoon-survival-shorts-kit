# Cartoon Survival Shorts Kit (Claude only)

Make 60–75 s vertical cartoon survival shorts, like "Car in Lake" from Stay Alive Minute, using only **Claude Code** and code on your own computer. No AI video generator, no stock footage.

## What's inside
| File | What it is |
|---|---|
| `MASTER_PROMPT.md` | **Start here.** Fill in 4 blanks, paste it into Claude Code, and it runs the whole pipeline with you. |
| `PLAYBOOK.md` | The full rulebook: script formula, VO, shot rules, look, characters, props, sound, QA, publishing, and every lesson learned from 8+ versions. |
| `examples/` | 3 finished scripts in the house formula (lake, flash flood, car fire). |
| `code/` | The working Remotion + three.js project that rendered Car in Lake v8.3 (world, characters, props, captions, audio, QA scripts). |

## Quick start
1. Install Claude Code (desktop app or CLI), Node 18+, Python 3.9+ and ffmpeg.
2. Make a folder, put this kit in it, and open Claude Code there.
3. Open `MASTER_PROMPT.md`, fill in the `[[ ]]` blanks, and paste it into Claude.
4. Approve the script, then the stills. Claude renders, checks and gives you the MP4 plus a title, description and tags.

## What you need
- A Mac or PC (a MacBook Air works; a render takes ~6 min).
- Optional: an ElevenLabs account connected to Claude for the voice. Any TTS works if you drop the file in.

## Rules of the kit
- Your story, your characters, your voice. Use reference shorts only to measure the look; never copy or re-upload them.
- No voice clones of real people. No copyrighted music.
- Claude never enters your passwords or API keys and never posts without your yes.

## Credits and license
- The animation pipeline builds on the open-source "Claude Animated Shorts" skill (MIT, github.com/mromidev/claude-animated-shorts). See `code/LICENSE-claude-animated-shorts`.
- The kit docs and the Car in Lake code are shared by Stay Alive Minute. Characters (Dave and family) and scripts are Stay Alive Minute's. Please make your own characters for your channel.
