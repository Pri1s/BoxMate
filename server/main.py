from fastapi import FastAPI, WebSocket, WebSocketDisconnect
import json

from match import Match

app = FastAPI()

# Only these pass straight from one browser to the other. Anything else would let a
# player fake a message that should come from the server.
RELAYED = {"offer", "answer", "ice-candidate"}

waiting: WebSocket | None = None
matches: dict[WebSocket, Match] = {}


async def try_pair(ws: WebSocket):
    global waiting
    if waiting is None or waiting is ws:
        waiting = ws
        await ws.send_json({"type": "waiting"})
    else:
        partner = waiting
        waiting = None
        match = Match(ws, partner)
        matches[ws] = match
        matches[partner] = match
        await partner.send_json({"type": "matched", "role": "offerer"})
        await ws.send_json({"type": "matched", "role": "answerer"})


async def unpair(ws: WebSocket):
    match = matches.pop(ws, None)
    if match:
        match.stop()
        partner = match.partner(ws)
        matches.pop(partner, None)
        try:
            await partner.send_json({"type": "partner-left"})
        except Exception:
            pass


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    global waiting
    await ws.accept()
    await try_pair(ws)

    try:
        while True:
            data = await ws.receive_text()
            msg = json.loads(data)
            match = matches.get(ws)

            if msg.get("type") == "next":
                await unpair(ws)
                await try_pair(ws)
            elif match and msg.get("type") in RELAYED:
                await match.partner(ws).send_text(data)
            elif match:
                await match.handle(ws, msg)
    except WebSocketDisconnect:
        pass
    finally:
        if waiting is ws:
            waiting = None
        await unpair(ws)
