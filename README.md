# Airstring

A camera-based instrument. Your two hands, tracked live through your webcam, control chords, notes, octave, volume, and distortion in real time — no MIDI controller, no keyboard, just your fingers in front of the camera.

## How it works

Hand tracking runs entirely in-browser via [MediaPipe's HandLandmarker](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) — no server, no video ever leaves your machine.

**Left hand** — picks the chord's root and mode:
- Tilt the index finger **inward** (toward your face) for **major**, **outward** for **minor**
- Finger count/pattern picks the scale degree (1–7):

  | Fingers | Degree |
  |---|---|
  | index | 1 |
  | index + middle | 2 |
  | index + middle + ring | 3 |
  | index + middle + ring + pinky | 4 |
  | index + middle + ring + pinky + thumb | 5 |
  | index + pinky | 6 |
  | index + pinky + thumb | 7 |

**Right hand** — picks the chord's quality, and shapes the sound:
- Finger pattern picks the chord quality (major/minor triad, first inversion, seventh, dominant/diminished seventh)
- **Thumb** shifts the octave up
- **Height** (up/down) controls volume
- **Tilt inward** adds distortion; straight up or tilted outward stays clean

A full-width waveform at the bottom of the screen visualizes what's playing — colored by chord quality, and visibly more jagged as distortion increases.

## Instruments

Four selectable synthesized voices (top-left picker): **Piano**, **Guitar**, **Bass**, **Synth** — each a distinct oscillator/envelope combination, with Bass sitting an octave lower.

## Tech stack

- **React + TypeScript** (Vite)
- **[@mediapipe/tasks-vision](https://www.npmjs.com/package/@mediapipe/tasks-vision)** — hand landmark detection
- **[Tone.js](https://tonejs.github.io/)** — synthesis and audio effects
- Canvas 2D — hand skeleton, debug readout, waveform visualizer

## Getting started

```bash
git clone <your-repo-url>
cd airstring
npm install
npm run dev
```

Open the printed `localhost` URL, click **Enable camera**, and play.

## Requirements

- A webcam
- A browser with WebGL + Web Audio support (Chrome/Edge recommended)
- Internet connection on first load (the hand-tracking model loads from a CDN)