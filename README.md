# Lingua Buddy

A minimal real-time 1:1 video language-exchange app. Pick your native and
target language, get matched with a partner, and talk over WebRTC video —
with mute, camera toggle, skip, and a safety report button.

This is an **MVP**: in-memory matchmaking, no accounts, no database, no
TURN server. It's meant to run locally (or on a small single server) and be
a solid base to build on, not a production-hardened product.

## Tech stack

- **Frontend:** React + Vite, `socket.io-client`
- **Backend:** Node.js + Express, `socket.io` for signaling
- **Video:** WebRTC (peer-to-peer, server never touches media — only SDP/ICE)

## Project structure

```
lingua-buddy/
├── server/                 # Express + Socket.IO signaling & matchmaking
│   ├── src/
│   │   ├── index.js         # HTTP server, socket events
│   │   ├── matchmaking.js   # in-memory queue + matching logic
│   │   └── reports.js       # in-memory safety reports
│   └── .env.example
├── client/                 # React (Vite) frontend
│   ├── src/
│   │   ├── App.jsx          # profile -> queue -> call state machine
│   │   ├── socket.js         # shared socket.io-client instance
│   │   ├── languages.js      # language list for the picker
│   │   ├── hooks/useWebRTC.js
│   │   └── components/
│   │       ├── ProfileSetup.jsx
│   │       ├── Matchmaking.jsx
│   │       ├── CallScreen.jsx
│   │       └── ReportModal.jsx
│   └── .env.example
└── package.json             # convenience scripts to run both at once
```

## Prerequisites

- Node.js 18 or newer (check with `node -v`)
- A webcam + microphone
- Two browser windows/tabs (or two devices) to actually test a call —
  you're matching yourself against a "second user"

## Setup

1. **Install dependencies** (from the repo root):

   ```bash
   npm run install:all
   ```

   (This runs `npm install` inside both `server/` and `client/`. You can
   also `cd server && npm install` and `cd client && npm install`
   separately if you prefer.)

2. **Configure environment variables.** Copy each example file:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   Defaults work out of the box for local dev — see the table below if you
   need to change ports or deploy elsewhere.

3. **Run both apps** (from the repo root):

   ```bash
   npm run dev
   ```

   This starts the signaling server on `:4000` and the Vite dev server on
   `:5173` together. (Or run them separately with `npm run dev:server` and
   `npm run dev:client` in two terminals.)

4. **Open the app in two separate browser contexts** — e.g. one normal
   window and one incognito/private window — both at
   `http://localhost:5173`. Allow camera/mic permissions in each. Pick
   complementary languages (e.g. window A: native English, practicing
   Spanish; window B: native Spanish, practicing English) so the
   matchmaker pairs them, and you should land in a live video call between
   the two windows.

## Environment variables

**`server/.env`**

| Variable      | Default                   | Purpose                                              |
| ------------- | -------------------------- | ----------------------------------------------------- |
| `PORT`        | `4000`                      | Port the signaling server listens on                  |
| `CLIENT_URL`  | `http://localhost:5173`     | Frontend origin, used for CORS                        |

**`client/.env`**

| Variable            | Default                   | Purpose                                   |
| ------------------- | -------------------------- | ------------------------------------------ |
| `VITE_SERVER_URL`   | `http://localhost:4000`     | Where the frontend connects for signaling  |

## How matchmaking works

When someone joins the queue, the server (`server/src/matchmaking.js`)
looks for a partner already waiting, in this order:

1. **Mutual exchange match** — their native language is what you want to
   practice, *and* your native language is what they want to practice
   (the ideal two-way exchange).
2. **Partial match** — either side can still help the other, even if it's
   not a perfect two-way fit (e.g. two people both practicing English).

If nobody suitable is waiting, you're added to the queue until someone
compatible joins.

## Call screen controls

- **Mute / Unmute** — toggles your microphone track
- **Camera off / on** — toggles your camera track
- **Skip** — ends the current call, notifies your partner (they're
  returned to the queue automatically), and puts you back in the queue
  for a new match
- **Report** — logs a report (reason + optional details) against your
  current partner to the server

## Safety notes (read before showing this to real users)

- Reports are stored **in memory only** (`server/src/reports.js`) and
  viewable at the unauthenticated `GET /admin/reports` endpoint. Before
  any real use: persist reports to a database, protect that endpoint with
  auth, and build an actual moderation workflow around it.
- There's no identity verification, age verification, or content
  moderation of the audio/video itself — WebRTC is peer-to-peer, so the
  server never sees the media stream at all.
- There's no blocklist — a reported user isn't prevented from matching
  with the reporter again.
- Add these before any real deployment: rate limiting, authentication,
  a persistent database, and a real moderation/appeals process.

## Going to production

A few things this MVP deliberately leaves out that you'll want before a
real deployment:

- **TURN server.** The app only uses public STUN servers
  (`stun:stun.l.google.com:19302`). STUN alone fails behind restrictive or
  symmetric NATs (common on corporate networks and some mobile carriers).
  Add a TURN server (self-hosted [coturn](https://github.com/coturn/coturn),
  or a hosted provider) and add it to the `iceServers` array in
  `client/src/hooks/useWebRTC.js`.
- **HTTPS.** Browsers block `getUserMedia()` on non-secure origins except
  `localhost`. Any real deployment needs HTTPS on both the frontend and
  the Socket.IO connection.
- **Horizontal scaling.** The matchmaking queue and room state live in a
  single process's memory. Running more than one server instance requires
  a shared store (e.g. Redis) plus the
  [Socket.IO Redis adapter](https://socket.io/docs/v4/redis-adapter/).
- **Accounts & persistence.** There's no login, no user history, and
  nothing survives a server restart.

## License

No license specified — add one appropriate for your use case.
