from fastapi import FastAPI, WebSocket, WebSocketDisconnect
import json

app = FastAPI()

waiting: WebSocket | None = None
pairs: dict[WebSocket, WebSocket] = {}


async def try_pair(ws: WebSocket):
    global waiting
    if waiting is None:
        waiting = ws
        await ws.send_json({"type": "waiting"})
    else:
        partner = waiting
        waiting = None
        pairs[ws] = partner
        pairs[partner] = ws
        await partner.send_json({"type": "matched", "role": "offerer"})
        await ws.send_json({"type": "matched", "role": "answerer"})


async def unpair(ws: WebSocket):
    partner = pairs.pop(ws, None)
    if partner:
        pairs.pop(partner, None)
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

            if msg.get("type") == "next":
                await unpair(ws)
                await try_pair(ws)
            else:
                partner = pairs.get(ws)
                if partner:
                    await partner.send_text(data)
    except WebSocketDisconnect:
        if waiting is ws:
            waiting = None
        await unpair(ws)
