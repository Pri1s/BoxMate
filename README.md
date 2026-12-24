# BoxMate

Match with a stranger and play shadow boxing, the pointing game, over live webcam.

## The game

On the signal, the attacker points up, down, left or right while the defender looks up, down, left or right.

- Look the way they point and you're hit. The attacker goes again.
- Look anywhere else and you dodge, and it's your turn to attack.
- Three hits in a row wins.
- If only one player makes a clear move, that player wins the turn. If neither does, the turn is replayed.

## Stack

- **Frontend:** React
- **Backend:** FastAPI (Python, async WebSockets)
- **Video:** WebRTC (peer-to-peer via Google STUN)
- **Head and hand tracking:** MediaPipe, running in each player's browser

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
npm run dev
```

Open `http://localhost:3000` in two windows side by side and click **Play** in each. Use windows rather than tabs, because browsers pause tracking in hidden tabs.

### Tests

```bash
cd server && venv/bin/python -m unittest
```

```bash
cd client && npm test
```

## Architecture

```
Browser A ←—WebSocket—→ Signaling Server ←—WebSocket—→ Browser B
                   (queue + relay + game rules)

Browser A ←————————WebRTC (video/audio)————————→ Browser B
```

- **WebSockets** handle matchmaking and WebRTC signaling relay
- **WebRTC** handles peer-to-peer video/audio streaming
- The server never touches video data. It brokers the connection and referees the game
- Each browser reads its own player's move from their own camera and sends only the direction
- The server signals each turn, waits for both moves, then sends both players the result

| Where | What |
| --- | --- |
| `server/game.py` | Rules: hits, misses, combos, winner |
| `server/match.py` | Turn signals, timing, collecting moves |
| `client/src/game/tracker.js` | Finds the face and hand in the camera |
| `client/src/game/directions.js` | Turns them into directions, and how far you have to move |
| `client/src/game/moveCapture.js` | Picks one move per turn |
| `client/src/game/useShadowBoxing.js` | One player's side of the turn flow |
| `client/src/ShadowBoxing.jsx` | Game screen |

`@mediapipe/tasks-vision` is pinned to 0.10.35. Versions from 1.0.0 send usage metrics to Google. The tracking models download from Google's servers on first use.
