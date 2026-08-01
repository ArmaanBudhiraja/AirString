import { useEffect, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

// The model is heavy (~10MB of WASM + weights). We only want to load it
// ONCE no matter how many components ask for it — this module-level
// promise acts as a cache: first caller triggers loading, everyone else
// just awaits the same promise.
let landmarkerPromise: Promise<HandLandmarker> | null = null;

function loadHandLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.0/wasm'
      );
      return HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });
    })();
  }
  return landmarkerPromise;
}

export function useHandLandmarker() {
  const [landmarker, setLandmarker] = useState<HandLandmarker | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadHandLandmarker().then((lm) => {
      if (!cancelled) setLandmarker(lm);
    });
    return () => { cancelled = true; };
  }, []);

  return landmarker;
}