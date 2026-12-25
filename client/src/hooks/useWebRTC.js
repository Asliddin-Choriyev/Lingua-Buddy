import { useEffect, useRef, useState, useCallback } from 'react';
import { socket } from '../socket';

// Public STUN servers for NAT traversal during local dev / small demos.
// Behind restrictive/symmetric NATs (common on corporate wifi or mobile
// carriers) a TURN server is required for the connection to succeed - see
// the README's "Going to production" section.
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

/**
 * Manages a single RTCPeerConnection for the lifetime of a call (roomId).
 * Handles local media capture, offer/answer exchange, and ICE candidates
 * over the shared signaling socket.
 */
export function useWebRTC(roomId, initiator) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [connectionState, setConnectionState] = useState('connecting');
  const [mediaError, setMediaError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function handleRemoteOffer({ sdp }) {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc-answer', { roomId, sdp: pc.localDescription });
    }

    async function handleRemoteAnswer({ sdp }) {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    }

    async function handleRemoteIceCandidate({ candidate }) {
      const pc = pcRef.current;
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error('Failed to add ICE candidate', err);
      }
    }

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        pc.ontrack = (event) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = event.streams[0];
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit('ice-candidate', { roomId, candidate: event.candidate });
          }
        };

        pc.onconnectionstatechange = () => {
          setConnectionState(pc.connectionState);
        };

        socket.on('webrtc-offer', handleRemoteOffer);
        socket.on('webrtc-answer', handleRemoteAnswer);
        socket.on('ice-candidate', handleRemoteIceCandidate);

        if (initiator) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('webrtc-offer', { roomId, sdp: pc.localDescription });
        }
      } catch (err) {
        console.error('Could not start call:', err);
        if (!cancelled) {
          setMediaError(
            err?.name === 'NotAllowedError'
              ? 'Camera/microphone access was blocked. Allow permissions and try again.'
              : 'Could not access your camera or microphone.'
          );
          setConnectionState('failed');
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      socket.off('webrtc-offer', handleRemoteOffer);
      socket.off('webrtc-answer', handleRemoteAnswer);
      socket.off('ice-candidate', handleRemoteIceCandidate);

      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
    };
  }, [roomId, initiator]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micOn;
    stream.getAudioTracks().forEach((t) => (t.enabled = next));
    setMicOn(next);
  }, [micOn]);

  const toggleCam = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camOn;
    stream.getVideoTracks().forEach((t) => (t.enabled = next));
    setCamOn(next);
  }, [camOn]);

  return {
    localVideoRef,
    remoteVideoRef,
    micOn,
    camOn,
    toggleMic,
    toggleCam,
    connectionState,
    mediaError,
  };
}
