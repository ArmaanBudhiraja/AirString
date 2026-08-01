import { forwardRef, type ReactNode} from 'react';
import './CameraView.css';

// Pure presentation: renders the <video> element full-screen, mirrored.
// forwardRef lets the PARENT (App) own the actual video DOM node via
// the ref useCamera created — this component just needs somewhere to
// plug that ref in.

interface Props {
  children?: ReactNode;
}

const CameraView = forwardRef<HTMLVideoElement, Props>(({children}, ref) => {
  return (
    <div className="camera-stage">
      <video ref={ref} className="camera-video" playsInline muted autoPlay />
      {children}
    </div>
  );
});

CameraView.displayName = 'CameraView';
export default CameraView;