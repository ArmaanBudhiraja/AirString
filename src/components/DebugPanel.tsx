import { forwardRef, useImperativeHandle, useRef } from 'react';
import type { FingerName } from '../lib/gestureMath';
import type { MusicEvent } from '../lib/gestureToMusic';
import './DebugPanel.css';

export interface HandDebugData {
  fingers: FingerName[];
  count: number;
  indexAngle: number;
}

export interface DebugPanelHandle {
  update: (hand: 'Left' | 'Right', data: HandDebugData | null) => void;
  updateMusic: (event: MusicEvent | null) => void;
}

function useHandSlotRefs() {
  return {
    fingers: useRef<HTMLSpanElement>(null),
    count: useRef<HTMLSpanElement>(null),
    angle: useRef<HTMLSpanElement>(null),
  };
}

function useMusicSlotRefs() {
  return {
    mode: useRef<HTMLSpanElement>(null),
    degree: useRef<HTMLSpanElement>(null),
    quality: useRef<HTMLSpanElement>(null),
    octave: useRef<HTMLSpanElement>(null),
    volume: useRef<HTMLSpanElement>(null),
    distortion: useRef<HTMLSpanElement>(null),
  };
}

const DebugPanel = forwardRef<DebugPanelHandle>((_props, ref) => {
  const left = useHandSlotRefs();
  const right = useHandSlotRefs();
  const music = useMusicSlotRefs();

  useImperativeHandle(ref, () => ({
    update(hand, data) {
      const slot = hand === 'Left' ? left : right;
      if (!data) {
        if (slot.fingers.current) slot.fingers.current.textContent = '—';
        if (slot.count.current) slot.count.current.textContent = '—';
        if (slot.angle.current) slot.angle.current.textContent = '—';
        return;
      }
      if (slot.fingers.current) slot.fingers.current.textContent = data.fingers.join(', ') || 'none';
      if (slot.count.current) slot.count.current.textContent = String(data.count);
      if (slot.angle.current) slot.angle.current.textContent = `${data.indexAngle.toFixed(0)}°`;
    },
    updateMusic(event) {
      const set = (r: React.RefObject<HTMLSpanElement | null>, v: string) => {
        if (r.current) r.current.textContent = v;
      };
      if (!event) {
        set(music.mode, '—'); set(music.degree, '—'); set(music.quality, '—');
        set(music.octave, '—'); set(music.volume, '—'); set(music.distortion, '—');
        return;
      }
      set(music.mode, event.mode);
      set(music.degree, String(event.degree));
      set(music.quality, event.quality);
      set(music.octave, String(event.octave));
      set(music.volume, event.volume.toFixed(2));
      set(music.distortion, event.distortion.toFixed(2));
    },
  }));

  return (
    <div className="debug-panel">
      <div className="debug-hand">
        <div className="debug-hand-title">Left <span className="debug-hint">(camera view)</span></div>
        <Row label="fingers" spanRef={left.fingers} />
        <Row label="count" spanRef={left.count} />
        <Row label="index angle" spanRef={left.angle} />
      </div>
      <div className="debug-hand">
        <div className="debug-hand-title">Right <span className="debug-hint">(camera view)</span></div>
        <Row label="fingers" spanRef={right.fingers} />
        <Row label="count" spanRef={right.count} />
        <Row label="index angle" spanRef={right.angle} />
      </div>
      <div className="debug-hand">
        <div className="debug-hand-title">Music</div>
        <Row label="mode" spanRef={music.mode} />
        <Row label="degree" spanRef={music.degree} />
        <Row label="quality" spanRef={music.quality} />
        <Row label="octave" spanRef={music.octave} />
        <Row label="volume" spanRef={music.volume} />
        <Row label="distortion" spanRef={music.distortion} />
      </div>
    </div>
  );
});

function Row({ label, spanRef }: { label: string; spanRef: React.RefObject<HTMLSpanElement | null> }) {
  return (
    <div className="debug-row">
      <span className="debug-label">{label}</span>
      <span className="debug-value" ref={spanRef}>—</span>
    </div>
  );
}

DebugPanel.displayName = 'DebugPanel';
export default DebugPanel;