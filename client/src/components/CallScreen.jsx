import { useState } from 'react';
import { useWebRTC } from '../hooks/useWebRTC';
import ReportModal from './ReportModal';
import { socket } from '../socket';

export default function CallScreen({ roomId, initiator, partner, onSkip }) {
  const {
    localVideoRef,
    remoteVideoRef,
    micOn,
    camOn,
    toggleMic,
    toggleCam,
    connectionState,
    mediaError,
  } = useWebRTC(roomId, initiator);

  const [showReport, setShowReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  function handleReportSubmit({ reason, details }) {
    socket.emit('report', { reason, details });
    setShowReport(false);
    setReportSent(true);
    setTimeout(() => setReportSent(false), 3000);
  }

  const connected = connectionState === 'connected';

  return (
    <div className="call-screen">
      <div className="video-grid">
        <video ref={remoteVideoRef} className="remote-video" autoPlay playsInline />
        <video ref={localVideoRef} className="local-video" autoPlay playsInline muted />

        {!connected && (
          <div className="connection-overlay">
            {mediaError ? mediaError : `Connecting to ${partner?.name || 'your partner'}…`}
          </div>
        )}

        <div className="partner-banner">
          <span className="partner-name">{partner?.name}</span>
          <span className="lang-chip lang-chip-native">{partner?.nativeLang?.toUpperCase()}</span>
          <span className="lang-chip lang-chip-target">{partner?.targetLang?.toUpperCase()}</span>
        </div>
      </div>

      <div className="controls-bar">
        <button
          className={`ctrl-btn ${micOn ? '' : 'ctrl-off'}`}
          onClick={toggleMic}
          aria-pressed={!micOn}
          aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
        >
          {micOn ? 'Mute' : 'Unmute'}
        </button>
        <button
          className={`ctrl-btn ${camOn ? '' : 'ctrl-off'}`}
          onClick={toggleCam}
          aria-pressed={!camOn}
          aria-label={camOn ? 'Turn camera off' : 'Turn camera on'}
        >
          {camOn ? 'Camera off' : 'Camera on'}
        </button>
        <button className="ctrl-btn ctrl-skip" onClick={onSkip}>
          Skip ⏭
        </button>
        <button className="ctrl-btn ctrl-report" onClick={() => setShowReport(true)}>
          Report ⚑
        </button>
      </div>

      {reportSent && <div className="toast">Report sent — thanks for helping keep this space safe.</div>}
      {showReport && <ReportModal onClose={() => setShowReport(false)} onSubmit={handleReportSubmit} />}
    </div>
  );
}
