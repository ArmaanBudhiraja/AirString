/**
 * gestureToMusic.ts
 * ------------------
 * Left hand: tilt picks major/minor, fingers pick scale degree (1-7).
 * Right hand: fingers pick chord quality (table depends on the left
 * hand's major/minor choice), thumb picks octave, hand height picks
 * volume, tilt picks distortion amount.
 *
 * Still zero Tone.js in here — just data in, MusicEvent out.
 */

import type { FingerName } from './gestureMath';
import type { ScaleMode, ChordQuality } from './musicTheory';

export interface HandPose {
  extended: FingerName[];
  indexAngle: number; // degrees, 0 = up, + = tilted right on screen, - = tilted left
  wristY: number; // 0-1, raw camera-space vertical position — 0 = top of frame
}

export interface MusicEvent {
  mode: ScaleMode;
  degree: number;
  quality: ChordQuality;
  octave: number;
  volume: number;     // 0-1
  distortion: number; // 0-1
}

function matchesExactly(extended: FingerName[], fingers: FingerName[]): boolean {
  if (extended.length !== fingers.length) return false;
  const set = new Set(extended);
  return fingers.every((f) => set.has(f));
}

const DEGREE_PATTERNS: { degree: number; fingers: FingerName[] }[] = [
  { degree: 1, fingers: ['index'] },
  { degree: 2, fingers: ['index', 'middle'] },
  { degree: 3, fingers: ['index', 'middle', 'ring'] },
  { degree: 4, fingers: ['index', 'middle', 'ring', 'pinky'] },
  { degree: 5, fingers: ['index', 'middle', 'ring', 'pinky', 'thumb'] },
  { degree: 6, fingers: ['index', 'pinky'] },
  { degree: 7, fingers: ['index', 'pinky', 'thumb'] },
];

function resolveDegree(pose: HandPose): number | null {
  const match = DEGREE_PATTERNS.find((p) => matchesExactly(pose.extended, p.fingers));
  return match ? match.degree : null;
}

const MAJOR_QUALITY_PATTERNS: { quality: ChordQuality; fingers: FingerName[] }[] = [
  { quality: 'major', fingers: ['index'] },
  { quality: 'majorFirstInversion', fingers: ['index', 'middle'] },
  { quality: 'majorSeventh', fingers: ['index', 'middle', 'ring'] },
  { quality: 'dominantSeventh', fingers: ['index', 'middle', 'ring', 'pinky'] },
];

const MINOR_QUALITY_PATTERNS: { quality: ChordQuality; fingers: FingerName[] }[] = [
  { quality: 'minor', fingers: ['index'] },
  { quality: 'minorFirstInversion', fingers: ['index', 'middle'] },
  { quality: 'minorSeventh', fingers: ['index', 'middle', 'ring'] },
  { quality: 'diminishedSeventh', fingers: ['index', 'middle', 'ring', 'pinky'] },
];

function resolveQuality(pose: HandPose, mode: ScaleMode): ChordQuality | null {
  // Thumb is the octave control on this hand, not part of the quality
  // shape — ignore it here regardless of whether it's up.
  const withoutThumb = pose.extended.filter((f) => f !== 'thumb');
  const patterns = mode === 'major' ? MAJOR_QUALITY_PATTERNS : MINOR_QUALITY_PATTERNS;
  const match = patterns.find((p) => matchesExactly(withoutThumb, p.fingers));
  return match ? match.quality : null;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

const BASE_OCTAVE = 4;

// How far a hand can realistically tilt before we treat it as "fully"
// inward/outward. Past this many degrees we just clamp — you don't need
// to bend your wrist to the extreme to hit max distortion.
const MAX_TILT_DEGREES = 60;

export function resolveMusicEvent(left: HandPose | null, right: HandPose | null): MusicEvent | null {
  if (!left || !right) return null;

  // Left hand tilt picks major/minor. In our angle convention, 0° is
  // straight up, positive is tilted RIGHT on screen, negative is tilted
  // LEFT on screen. The left hand sits on the left side of the frame, so
  // tilting it INWARD (toward your face / the screen's center) means
  // tilting it right — a positive angle. Outward (away from center) is
  // negative. Spec: inward = major, outward = minor.
  const mode: ScaleMode = left.indexAngle > 0 ? 'major' : 'minor';

  const degree = resolveDegree(left);
  if (degree === null) return null;

  const quality = resolveQuality(right, mode);
  if (quality === null) return null;

  const octave = BASE_OCTAVE + (right.extended.includes('thumb') ? 1 : 0);

  // Higher hand (smaller y) -> louder.
  const volume = clamp01(1 - right.wristY);

  // Right hand tilt picks distortion. The right hand sits on the right
  // side of the frame, so INWARD (toward center/face) means tilting it
  // LEFT on screen — a negative angle in our convention. Spec: inward =
  // most distortion, outward = least. So we map -MAX..+MAX degrees onto
  // 1..0 (negative angle -> close to 1, positive angle -> close to 0),
  // clamping anything past the max tilt to the extremes.
  const distortion = clamp01(-right.indexAngle / MAX_TILT_DEGREES);

  return { mode, degree, quality, octave, volume, distortion };
}