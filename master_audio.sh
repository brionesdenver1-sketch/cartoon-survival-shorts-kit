#!/bin/bash
# usage: master_audio.sh in.mp4 out.mp4  -> two-pass loudnorm to -14 LUFS, -1 dBTP, video copied
set -e
FF="$(cd "$(dirname "$0")/.." && pwd)/node_modules/@remotion/compositor-darwin-arm64"
IN=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); OUT=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
cd "$FF"
J=$(./ffmpeg -hide_banner -i "$IN" -vn -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
echo "pass1: I=$(g input_i) TP=$(g input_tp) LRA=$(g input_lra)"
./ffmpeg -y -v error -i "$IN" -c:v copy -af "loudnorm=I=-14:TP=-2:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k -movflags +faststart "$OUT"
J=$(./ffmpeg -hide_banner -i "$OUT" -vn -af loudnorm=I=-14:TP=-1:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
echo "result: I=$(g input_i) LUFS  TP=$(g input_tp) dBTP"
