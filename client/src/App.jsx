import { useEffect, useState, useCallback } from 'react';
import { socket } from './socket';
import ProfileSetup from './components/ProfileSetup';
import Matchmaking from './components/Matchmaking';
import CallScreen from './components/CallScreen';

export default function App() {
  const [stage, setStage] = useState('profile'); // 'profile' | 'queue' | 'call'
  const [profile, setProfile] = useState(null);
  const [matchData, setMatchData] = useState(null); // { roomId, initiator, partner }
  const [queueError, setQueueError] = useState(null);

  // Connect once on mount, disconnect on unmount.
  useEffect(() => {
    socket.connect();
    return () => socket.disconnect();
  }, []);

  // Re-subscribe event handlers whenever the active profile changes, since
  // "partner left" auto-requeues using the current profile.
  useEffect(() => {
    function handleMatched(data) {
      setMatchData(data);
      setStage('call');
    }

    function handleQueueWaiting() {
      setQueueError(null);
    }

    function handleQueueError({ message }) {
      setQueueError(message);
      setStage('profile');
    }

    function handlePartnerLeft() {
      setMatchData(null);
      if (profile) {
        setStage('queue');
        socket.emit('join-queue', profile);
      } else {
        setStage('profile');
      }
    }

    socket.on('matched', handleMatched);
    socket.on('queue-waiting', handleQueueWaiting);
    socket.on('queue-error', handleQueueError);
    socket.on('partner-left', handlePartnerLeft);

    return () => {
      socket.off('matched', handleMatched);
      socket.off('queue-waiting', handleQueueWaiting);
      socket.off('queue-error', handleQueueError);
      socket.off('partner-left', handlePartnerLeft);
    };
  }, [profile]);

  const startMatchmaking = useCallback((newProfile) => {
    setProfile(newProfile);
    setStage('queue');
    socket.emit('join-queue', newProfile);
  }, []);

  const cancelQueue = useCallback(() => {
    socket.emit('leave-queue');
    setStage('profile');
  }, []);

  const handleSkip = useCallback(() => {
    socket.emit('skip');
    setMatchData(null);
    setStage('queue');
    socket.emit('join-queue', profile);
  }, [profile]);

  return (
    <div className="app-shell">
      {stage === 'profile' && <ProfileSetup onSubmit={startMatchmaking} error={queueError} />}
      {stage === 'queue' && <Matchmaking profile={profile} onCancel={cancelQueue} />}
      {stage === 'call' && matchData && (
        <CallScreen
          key={matchData.roomId}
          roomId={matchData.roomId}
          initiator={matchData.initiator}
          partner={matchData.partner}
          onSkip={handleSkip}
        />
      )}
    </div>
  );
}
