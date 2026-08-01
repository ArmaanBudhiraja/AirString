/**
 * musicTheory.ts
 * --------------
 * Pure music theory: scale degrees and chord qualities, as semitone
 * offsets. No gestures, no Tone.js — this is the layer you'd touch if
 * you ever wanted a different tonic, a new scale, or a new chord shape,
 * without going near gesture-detection or audio code at all.
 */

export type ScaleMode = 'major' | 'minor';

export const TONIC = 'C'; // fixed root for now — "degree 1" is always some flavor of C

// Semitone offsets of each scale degree (1-7) from the tonic.
const SCALE_INTERVALS: Record<ScaleMode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10], // natural minor
};

export function degreeToSemitoneOffset(mode: ScaleMode, degree: number): number {
  return SCALE_INTERVALS[mode][degree - 1] ?? 0;
}

export type ChordQuality =
  | 'major' | 'majorFirstInversion' | 'majorSeventh' | 'dominantSeventh'
  | 'minor' | 'minorFirstInversion' | 'minorSeventh' | 'diminishedSeventh';

// Each quality's notes as semitone offsets from ITS OWN root (whatever
// degreeToSemitoneOffset resolved). Inversions push the 3rd up an
// octave (+12) so it becomes the lowest note.
const QUALITY_INTERVALS: Record<ChordQuality, number[]> = {
  major: [0, 4, 7],
  majorFirstInversion: [4, 7, 12],
  majorSeventh: [0, 4, 7, 11],
  dominantSeventh: [0, 4, 7, 10],

  minor: [0, 3, 7],
  minorFirstInversion: [3, 7, 12],
  minorSeventh: [0, 3, 7, 10],
  diminishedSeventh: [0, 3, 6, 9],
};

export function qualityToIntervals(quality: ChordQuality): number[] {
  return QUALITY_INTERVALS[quality];
}