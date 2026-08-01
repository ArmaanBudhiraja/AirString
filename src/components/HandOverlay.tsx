import { useEffect, useRef } from 'react';
import type { HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';
import { getExtendedFingers, countExtendedFingers, fingerAngleFromVertical, FINGER_ORDER } from '../lib/gestureMath';
import { resolveMusicEvent, type HandPose } from '../lib/gestureToMusic';
import type { DebugPanelHandle } from './DebugPanel';
import type { MusicVisualizerHandle } from './MusicVisualizer';
import './HandOverlay.css';
import { playMusicEvent } from '../lib/audioEngine';

interface Props {
  video: HTMLVideoElement | null;
  landmarker: HandLandmarker | null;
  debugPanelRef?: React.RefObject<DebugPanelHandle | null>;
  visualizerRef?: React.RefObject<MusicVisualizerHandle | null>;
}

const FINGERTIPS = [4, 8, 12, 16, 20];

const COLOR_GLOW = '#b9a9ec';
const COLOR_GLOW_TIP = '#d3c8f7';
const COLOR_CORE = '#e4dcfb';

function drawGlowDot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, glowColor: string) {
  const haloRadius = radius * 5;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
  gradient.addColorStop(0, glowColor);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = COLOR_CORE;
  ctx.fill();
}

export default function HandOverlay({ video, landmarker, debugPanelRef, visualizerRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!video || !landmarker) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      canvas!.width = canvas!.clientWidth;
      canvas!.height = canvas!.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    function draw(result: HandLandmarkerResult) {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);

      const seen = { Left: false, Right: false };
      let leftPose: HandPose | null = null;
      let rightPose: HandPose | null = null;

      result.landmarks.forEach((hand, i) => {
        const label = (result.handednesses[i]?.[0]?.categoryName ?? '?') as 'Left' | 'Right';

        hand.forEach((pt, idx) => {
          const isTip = FINGERTIPS.includes(idx);
          const x = pt.x * canvas!.width;
          const y = pt.y * canvas!.height;
          drawGlowDot(ctx!, x, y, isTip ? 4.5 : 2, isTip ? COLOR_GLOW_TIP : COLOR_GLOW);
        });

        const wrist = hand[0];
        ctx!.save();
        ctx!.translate(wrist.x * canvas!.width, wrist.y * canvas!.height + 24);
        ctx!.scale(-1, 1);
        ctx!.font = "600 13px monospace";
        ctx!.fillStyle = COLOR_GLOW_TIP;
        ctx!.textAlign = 'center';
        ctx!.fillText(label, 0, 0);
        ctx!.restore();

        if (label === 'Left' || label === 'Right') {
          seen[label] = true;
          const extended = getExtendedFingers(hand);
          const fingers = FINGER_ORDER.filter((f) => extended[f]);
          const count = countExtendedFingers(extended);
          const indexAngle = fingerAngleFromVertical(hand, 'index');
          debugPanelRef?.current?.update(label, { fingers, count, indexAngle });

          const pose: HandPose = { extended: fingers, indexAngle, wristY: wrist.y };
          if (label === 'Left') leftPose = pose;
          else rightPose = pose;
        }
      });

      if (!seen.Left) debugPanelRef?.current?.update('Left', null);
      if (!seen.Right) debugPanelRef?.current?.update('Right', null);

      const musicEvent = resolveMusicEvent(leftPose, rightPose);
      debugPanelRef?.current?.updateMusic(musicEvent);
      visualizerRef?.current?.render(musicEvent);
      playMusicEvent(musicEvent);
    }

    function loop() {
      if (video!.readyState >= 2) {
        const result = landmarker!.detectForVideo(video!, performance.now());
        draw(result);
      }
      rafRef.current = requestAnimationFrame(loop);
    }
    loop();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, [video, landmarker]);

  return <canvas ref={canvasRef} className="hand-overlay" />;
}