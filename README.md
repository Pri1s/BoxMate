# BoxMate

Match with a stranger and play real-time minigames over live webcam.

## Stack

- **Frontend:** React
- **Backend:** FastAPI (Python, async WebSockets)
- **Video:** WebRTC (peer-to-peer via Google STUN)

## Getting Started

### Server

```bash
cd server
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Client

```bash
cd client
npm install
npm start
```

Open two tabs at `http://localhost:3000` and click **Connect** in each to test.

## Architecture

```
Browser A ←—WebSocket—→ Signaling Server ←—WebSocket—→ Browser B
                        (queue + relay)

Browser A ←————————WebRTC (video/audio)————————→ Browser B
```

- **WebSockets** handle matchmaking and WebRTC signaling relay
- **WebRTC** handles peer-to-peer video/audio streaming
- The server never touches video data — it only brokers the connection
