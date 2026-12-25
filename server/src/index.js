require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { nanoid } = require('nanoid');

const { findMatch, addToQueue, removeFromQueue, queueSize } = require('./matchmaking');
const { addReport, getReports } = require('./reports');

const PORT = process.env.PORT || 4000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', waiting: queueSize() });
});

// MVP-only: unauthenticated view of safety reports. Protect this route
// with real auth (or remove it) before deploying anywhere public.
app.get('/admin/reports', (_req, res) => {
  res.json(getReports());
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CLIENT_URL, methods: ['GET', 'POST'] },
});

// roomId -> [socketId, socketId]
const rooms = new Map();
// socketId -> roomId
const socketRoom = new Map();

function leaveCurrentRoom(socket, notifyPartner) {
  const roomId = socketRoom.get(socket.id);
  if (!roomId) return;

  const members = rooms.get(roomId) || [];
  const partnerId = members.find((id) => id !== socket.id);

  rooms.delete(roomId);
  socketRoom.delete(socket.id);
  if (partnerId) {
    socketRoom.delete(partnerId);
    if (notifyPartner) {
      io.to(partnerId).emit('partner-left');
    }
  }
  socket.leave(roomId);
}

io.on('connection', (socket) => {
  socket.on('join-queue', (rawProfile) => {
    const profile = {
      name: String(rawProfile?.name || 'Anonymous').slice(0, 30),
      nativeLang: rawProfile?.nativeLang,
      targetLang: rawProfile?.targetLang,
    };

    if (!profile.nativeLang || !profile.targetLang) {
      socket.emit('queue-error', { message: 'Please choose both a native and a target language.' });
      return;
    }

    const user = { socketId: socket.id, profile };
    const match = findMatch(user);

    if (match) {
      const roomId = nanoid(10);
      rooms.set(roomId, [match.socketId, socket.id]);
      socketRoom.set(match.socketId, roomId);
      socketRoom.set(socket.id, roomId);

      socket.join(roomId);
      io.sockets.sockets.get(match.socketId)?.join(roomId);

      // The user who was already waiting initiates the WebRTC offer.
      io.to(match.socketId).emit('matched', {
        roomId,
        initiator: true,
        partner: profile,
      });
      io.to(socket.id).emit('matched', {
        roomId,
        initiator: false,
        partner: match.profile,
      });
    } else {
      addToQueue(user);
      socket.emit('queue-waiting');
    }
  });

  socket.on('leave-queue', () => {
    removeFromQueue(socket.id);
  });

  // --- WebRTC signaling relay (server never touches media, just SDP/ICE) ---
  socket.on('webrtc-offer', ({ roomId, sdp }) => {
    socket.to(roomId).emit('webrtc-offer', { sdp });
  });

  socket.on('webrtc-answer', ({ roomId, sdp }) => {
    socket.to(roomId).emit('webrtc-answer', { sdp });
  });

  socket.on('ice-candidate', ({ roomId, candidate }) => {
    socket.to(roomId).emit('ice-candidate', { candidate });
  });

  socket.on('skip', () => {
    leaveCurrentRoom(socket, true);
  });

  socket.on('report', ({ reason, details } = {}) => {
    const roomId = socketRoom.get(socket.id);
    const members = roomId ? rooms.get(roomId) || [] : [];
    const reportedId = members.find((id) => id !== socket.id) || 'unknown';

    addReport({
      reporterId: socket.id,
      reportedId,
      reason: reason || 'Unspecified',
      details: String(details || '').slice(0, 500),
      timestamp: new Date().toISOString(),
    });

    socket.emit('report-received');
  });

  socket.on('disconnect', () => {
    removeFromQueue(socket.id);
    leaveCurrentRoom(socket, true);
  });
});

server.listen(PORT, () => {
  console.log(`Lingua Buddy signaling server listening on port ${PORT}`);
  console.log(`Allowing CORS from ${CLIENT_URL}`);
});
