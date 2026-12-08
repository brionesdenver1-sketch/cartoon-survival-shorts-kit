// The Google Flow version's edit list: which Flow clip covers which part of the VO. Gaps show the Remotion plate
// (the same short rendered without captions), so script, VO, captions, music, SFX and CTA match the Remotion version.
// file: under public/lake/flow/; from: seconds into the clip; at: seconds on the timeline; dur: seconds shown;
// zoom: extra scale (1 = fill frame); punch: seconds (timeline) of extra snap-zoom cuts inside this piece.
export type Piece = { file: string; from: number; at: number; dur: number; zoom?: number; punch?: number[] };
export const PLATE = "lake/flow/plate.mp4";
export const PIECES: Piece[] = [
  { file: "C4.mp4", from: 2.4, at: 0.0, dur: 1.85 },
  { file: "C1.mp4", from: 0.3, at: 3.69, dur: 1.28 },
  { file: "C1.mp4", from: 4.0, at: 4.97, dur: 0.96 },
  { file: "C1.mp4", from: 6.4, at: 5.93, dur: 1.44 },
  { file: "C2.mp4", from: 0.2, at: 7.37, dur: 2.16 },
  { file: "C2.mp4", from: 6.0, at: 9.53, dur: 1.09 },
  { file: "C3.mp4", from: 0.5, at: 10.62, dur: 1.63 },
  { file: "C3.mp4", from: 2.6, at: 12.25, dur: 0.96 },
  { file: "C3.mp4", from: 7.0, at: 13.21, dur: 1.04 },
  { file: "C4.mp4", from: 0.3, at: 14.25, dur: 2.88 },
  { file: "C4.mp4", from: 4.2, at: 17.13, dur: 2.4 },
  { file: "C5.mp4", from: 2.0, at: 22.2, dur: 1.36 },
  { file: "C5.mp4", from: 4.6, at: 23.56, dur: 1.01 },
  { file: "C6.mp4", from: 0.3, at: 31.1, dur: 1.7 },
  { file: "C6.mp4", from: 3.6, at: 32.8, dur: 1.72 },
  { file: "C7.mp4", from: 0.2, at: 35.69, dur: 1.31 },
  { file: "C7.mp4", from: 2.6, at: 37.0, dur: 2.26 },
  { file: "C7.mp4", from: 4.2, at: 40.17, dur: 0.64 },
  { file: "C7.mp4", from: 5.6, at: 44.57, dur: 1.92 },
  { file: "C8.mp4", from: 0.6, at: 50.09, dur: 0.88 },
  { file: "C8.mp4", from: 3.0, at: 50.97, dur: 1.6 },
  { file: "C9.mp4", from: 3.0, at: 61.9, dur: 1.18 },
  { file: "C9.mp4", from: 4.2, at: 63.08, dur: 1.52 },
  { file: "C9.mp4", from: 5.6, at: 64.6, dur: 2.44 },
];
