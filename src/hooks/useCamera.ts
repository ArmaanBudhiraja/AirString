import { useEffect, useRef, useState } from 'react';

// useCamera: asks the browser for webcam access and hands back
// a <video> ref that's already playing, plus loading/error state.
// This is the standard React place to bundle "async setup + cleanup."

type CameraStatus = 'idle' | 'requesting' | 'ready' | 'error';

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Exposed so a button click can trigger this — browsers require a
  // real user gesture before granting camera access, so we can't just
  // call this automatically when the page loads.
  async function start() {
    setStatus('requesting');
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Could not access the camera.');
      setStatus('error');
    }
  }

  // Cleanup: if this component ever unmounts, stop the camera hardware
  // instead of leaving your webcam light on forever.
  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | undefined;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return { videoRef, status, error, start };
}