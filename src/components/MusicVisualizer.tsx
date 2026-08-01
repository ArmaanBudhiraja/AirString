import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { MusicEvent } from '../lib/gestureToMusic';
import type { ChordQuality } from '../lib/musicTheory';
import './MusicVisualizer.css';

export interface MusicVisualizerHandle {
  render: (event: MusicEvent | null) => void;
}

// One color per chord quality — major-family qualities get cooler
// indigo/orchid/magenta/rose tones, minor-family qualities get
// blue/cyan/teal/pale-violet tones. Different enough to tell apart at a
// glance, still all living in the same "dead violets" family.
const QUALITY_COLORS: Record<ChordQuality, string> = {
  major: '#8e7fe8',
  majorFirstInversion: '#a97fd6',
  majorSeventh: '#c77fc0',
  dominantSeventh: '#e87fa0',
  minor: '#7f9be8',
  minorFirstInversion: '#7fc3e8',
  minorSeventh: '#7fe8d8',
  diminishedSeventh: '#b9a9ec',
};

// Three layered passes (decreasing opacity/amplitude) so the strip reads
// as a full band of motion rather than one thin wire.
const LAYERS = [
  { alpha: 1.0, ampScale: 1.0, freq: 0.02, speed: 1.0 },
  { alpha: 0.5, ampScale: 0.7, freq: 0.035, speed: 0.6 },
  { alpha: 0.25, ampScale: 0.45, freq: 0.05, speed: 1.4 },
];

const MusicVisualizer = forwardRef<MusicVisualizerHandle>((_props, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    function resize() {
      canvas!.width = canvas!.clientWidth;
      canvas!.height = canvas!.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useImperativeHandle(ref, () => ({
    // Called once per frame from HandOverlay's detection loop — same
    // "skip React state for high-frequency updates" pattern as the hand
    // dots and the debug panel.
    render(event) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Only visible while a chord is actually sounding — an empty
      // canvas is an invisible canvas, nothing more to do.
      if (!event) return;

      const color = QUALITY_COLORS[event.quality];
      const midY = canvas.height / 2;
      const t = performance.now() / 300;

      // Backdrop glow so the line has something dark to pop against,
      // fading up from the bottom edge.
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, 'rgba(12,11,17,0)');
      bg.addColorStop(1, 'rgba(12,11,17,0.6)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Hand volume sets the base wave size; hand distortion sets how
      // much jagged, random jitter rides on top of it — clean curve at
      // 0 distortion, spiky noise at 1.
      // Hand volume sets the base wave size; hand distortion sets how
      // much extra wobble rides on top of it. This used to be per-pixel
      // Math.random() noise, which looked like TV static rather than a
      // smooth line no matter how small the amount was — a "distorted"
      // look should still be a continuous curve, just a busier one. So
      // instead we add two more sine waves at higher frequencies than
      // the base wave: still perfectly smooth, but the extra frequencies
      // make it look more agitated as distortion rises.
      const baseAmplitude = 6 + event.volume * 14;
      const wobbleAmplitude = Math.pow(event.distortion, 1.4) * 22;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 18;
      ctx.shadowColor = color;
      ctx.strokeStyle = color;

      LAYERS.forEach((layer) => {
        ctx.globalAlpha = layer.alpha;
        ctx.beginPath();
        const step = 4;
        for (let x = 0; x <= canvas.width; x += step) {
          const smooth = Math.sin(x * layer.freq + t * layer.speed) * baseAmplitude * layer.ampScale;
          const wobbleA = Math.sin(x * layer.freq * 4.3 + t * layer.speed * 2.7) * wobbleAmplitude * 0.6 * layer.ampScale;
          const wobbleB = Math.sin(x * layer.freq * 7.1 - t * layer.speed * 1.9) * wobbleAmplitude * 0.4 * layer.ampScale;
          const y = midY + smooth + wobbleA + wobbleB;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      ctx.restore();
    },
  }));

  return <canvas ref={canvasRef} className="music-visualizer" />;
});

MusicVisualizer.displayName = 'MusicVisualizer';
export default MusicVisualizer;