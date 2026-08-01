import { useRef } from 'react';
import { useCamera } from './hooks/useCamera';
import { useHandLandmarker } from './hooks/useHandLandmarker';
import CameraView from './components/CameraView';
import HandOverlay from './components/HandOverlay';
import DebugPanel, { type DebugPanelHandle } from './components/DebugPanel';
import MusicVisualizer, { type MusicVisualizerHandle } from './components/MusicVisualizer';
import { initAudio } from './lib/audioEngine';
import './App.css';
import InstrumentSelector from './components/InstrumentSelector';

function App() {
  const { videoRef, status, error, start } = useCamera();
  const landmarker = useHandLandmarker();
  const debugPanelRef = useRef<DebugPanelHandle>(null);
  const visualizerRef = useRef<MusicVisualizerHandle>(null);

  const cameraReady = status === 'ready';

  async function handleStart() {
    await initAudio();
    start();
  }

  return (
    <>
      <CameraView ref={videoRef}>
        {cameraReady && (
          <HandOverlay
            video={videoRef.current}
            landmarker={landmarker}
            debugPanelRef={debugPanelRef}
            visualizerRef={visualizerRef}
          />
        )}
      </CameraView>

      {cameraReady && <DebugPanel ref={debugPanelRef} />}
      {cameraReady && <MusicVisualizer ref={visualizerRef} />}

      {!cameraReady && (
        <div className="start-overlay">
          <h1>Airstring</h1>
          <p>Play a chord and watch the color-coded line at the bottom react.</p>
          <button onClick={handleStart} disabled={status === 'requesting'}>
            {status === 'requesting' ? 'Requesting camera…' : 'Enable camera'}
          </button>
          {error && <p className="error">{error}</p>}
        </div>
      )}
      {cameraReady && <InstrumentSelector />}

      {cameraReady && !landmarker && (
        <div className="model-loading">Loading hand-tracking model…</div>
      )}
    </>
  );
}

export default App;