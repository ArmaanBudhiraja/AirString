import type { NormalizedLandmark } from '@mediapipe/tasks-vision';

/**
 * gestureMath.ts
 * --------------
 * Deliberately has ZERO React, ZERO canvas, ZERO Web Audio in it — just
 * math on the 21 landmark points MediaPipe gives us per hand. Keeping it
 * pure like this means you can test it, tweak it, and reason about it
 * without a camera or browser in the loop at all.
 *
 * Landmark indices (MediaPipe's standard hand topology):
 *   0 = wrist
 *   thumb:  1(CMC) 2(MCP) 3(IP)  4(TIP)
 *   index:  5(MCP) 6(PIP) 7(DIP) 8(TIP)
 *   middle: 9(MCP) 10(PIP) 11(DIP) 12(TIP)
 *   ring:   13(MCP) 14(PIP) 15(DIP) 16(TIP)
 *   pinky:  17(MCP) 18(PIP) 19(DIP) 20(TIP)
 */

export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
export const FINGER_ORDER: FingerName[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

const WRIST = 0;
const THUMB_TIP = 4;

// tip + pip indices, used to detect curl (extended vs folded)
const TIP_PIP: Record<Exclude<FingerName, 'thumb'>, [number, number]> = {
  index: [8, 6],
  middle: [12, 10],
  ring: [16, 14],
  pinky: [20, 18],
};

// base + tip indices, used for "which way is this finger pointing"
const BASE_TIP: Record<FingerName, [number, number]> = {
  thumb: [2, 4],
  index: [5, 8],
  middle: [9, 12],
  ring: [13, 16],
  pinky: [17, 20],
};

function distance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * A non-thumb finger counts as "extended" if its tip sits farther from
 * the wrist than its PIP joint does. When you curl a finger into a fist,
 * the tip folds back past the PIP and ends up CLOSER to the wrist —
 * that crossover is the signal we're detecting. The 1.1x margin stops
 * a finger that's borderline-bent from flickering between states.
 */
function isNonThumbExtended(landmarks: NormalizedLandmark[], finger: Exclude<FingerName, 'thumb'>): boolean {
  const [tip, pip] = TIP_PIP[finger];
  const wrist = landmarks[WRIST];
  return distance(landmarks[tip], wrist) > distance(landmarks[pip], wrist) * 1.1;
}

/**
 * The thumb doesn't fold toward the wrist the same way the other fingers
 * do — it swings sideways across the palm. So instead we measure its
 * distance from the index finger's base: far away = sticking out,
 * close = tucked in. We divide by a rough "hand size" (wrist-to-middle-
 * knuckle) so this works regardless of how close your hand is to the camera.
 */
function isThumbExtended(landmarks: NormalizedLandmark[]): boolean {
  const d = distance(landmarks[THUMB_TIP], landmarks[5]);
  const handSpan = distance(landmarks[WRIST], landmarks[9]);
  return d > handSpan * 0.6;
}

export function getExtendedFingers(landmarks: NormalizedLandmark[]): Record<FingerName, boolean> {
  return {
    thumb: isThumbExtended(landmarks),
    index: isNonThumbExtended(landmarks, 'index'),
    middle: isNonThumbExtended(landmarks, 'middle'),
    ring: isNonThumbExtended(landmarks, 'ring'),
    pinky: isNonThumbExtended(landmarks, 'pinky'),
  };
}

export function countExtendedFingers(extended: Record<FingerName, boolean>): number {
  return FINGER_ORDER.filter((f) => extended[f]).length;
}

/**
 * Angle of a finger relative to "straight up", in degrees, AS DISPLAYED
 * on your mirrored screen:
 *
 *    0°   = pointing straight up
 *   +90°  = pointing straight right (on screen)
 *   -90°  = pointing straight left (on screen)
 *
 * The gotcha: MediaPipe's landmarks come from the RAW camera image,
 * before our CSS mirror is applied. So a landmark x that's increasing
 * (moving right in the raw feed) actually appears moving LEFT once we
 * flip the whole stage for display. If we didn't correct for that here,
 * every angle number would be the mirror image of what you're actually
 * doing with your hand — we negate the x component to fix that.
 */
export function fingerAngleFromVertical(landmarks: NormalizedLandmark[], finger: FingerName): number {
  const [baseIdx, tipIdx] = BASE_TIP[finger];
  const base = landmarks[baseIdx];
  const tip = landmarks[tipIdx];

  const rawDx = tip.x - base.x;
  const rawDy = tip.y - base.y; // y grows downward in image coordinates

  const displayedDx = -rawDx; // mirror correction
  const displayedUp = -rawDy; // flip so "up" is positive

  const radians = Math.atan2(displayedDx, displayedUp);
  return radians * (180 / Math.PI);
}