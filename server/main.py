from fastapi import FastAPI, WebSocket, WebSocketDisconnect
import json

app = FastAPI()

waiting: WebSocket | None = None
pairs: dict[WebSocket, WebSocket] = {}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    global waiting
    await ws.accept()

    if waiting is None:
        waiting = ws
        await ws.send_json({"type": "waiting"})
        try:
            while True:
                data = await ws.receive_text()
                partner = pairs.get(ws)
                if partner:
                    await partner.send_text(data)
        except WebSocketDisconnect:
            if waiting is ws:
                waiting = None
            partner = pairs.pop(ws, None)
            if partner:
                pairs.pop(partner, None)
                await partner.send_json({"type": "partner-left"})
    else:
        partner = waiting
        waiting = None
        pairs[ws] = partner
        pairs[partner] = ws
        await partner.send_json({"type": "matched", "role": "offerer"})
        await ws.send_json({"type": "matched", "role": "answerer"})
        try:
            while True:
                data = await ws.receive_text()
                peer = pairs.get(ws)
                if peer:
                    await peer.send_text(data)
        except WebSocketDisconnect:
            peer = pairs.pop(ws, None)
            if peer:
                pairs.pop(peer, None)
                await peer.send_json({"type": "partner-left"})
