import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

// A single shared socket instance for the whole app. Connection is started
// explicitly (autoConnect: false) so App.jsx controls the lifecycle.
export const socket = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});
