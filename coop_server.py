import argparse
import json
import secrets
import os
from pathlib import Path
from aiohttp import web, WSMsgType

root = Path(__file__).resolve().parent
rooms = {}
public_url = os.environ.get("OUTER_RIM_PUBLIC_URL", "").rstrip("/")

async def socket(request):
    if request.headers.get("Origin") not in {f"{request.scheme}://{request.host}", public_url or None, "https://kc9gpj.github.io"} or not request.headers.get("Origin"):
        raise web.HTTPForbidden()
    ws = web.WebSocketResponse(heartbeat=15, max_msg_size=2**21)
    await ws.prepare(request)
    token = request.query.get("join")
    host = token is None
    if host:
        if len(rooms) >= 128:
            await ws.close(code=1013, message=b"Rooms busy")
            return ws
        token = secrets.token_urlsafe(24)
        room = rooms[token] = {"host": ws, "guest": None}
        await ws.send_json({"type": "room", "token": token, "publicUrl": public_url})
    else:
        room = rooms.get(token)
        if not room or room["guest"] is not None:
            await ws.close(code=1008, message=b"Room closed or full")
            return ws
        room["guest"] = ws
    joined = False
    try:
        async for message in ws:
            if message.type != WSMsgType.TEXT:
                break
            other = room["guest" if host else "host"]
            if other is not None and not other.closed:
                if not host:
                    if len(message.data) > 256:
                        break
                    try:
                        payload = json.loads(message.data)
                    except ValueError:
                        break
                    if not isinstance(payload, dict):
                        break
                    kind = payload.get("type")
                    if not joined and kind == "join":
                        joined = True
                    elif not joined or kind not in ("move", "pick", "chest"):
                        break
                await other.send_str(message.data)
    finally:
        if host:
            rooms.pop(token, None)
            if room["guest"] is not None:
                await room["guest"].close(message=b"Host left")
        elif room["guest"] is ws:
            room["guest"] = None
            if not room["host"].closed:
                await room["host"].send_json({"type": "left"})
    return ws

async def files(request):
    name = request.match_info["path"] or "index.html"
    path = (root / name).resolve()
    if not path.is_relative_to(root) or any(p.startswith(".") for p in Path(name).parts) or path.suffix.lower() not in {".html",".js",".css",".png",".jpg",".svg",".gif",".mp3",".ogg",".wav",".webp",".txt",".m4a"} or not path.is_file():
        raise web.HTTPNotFound()
    return web.FileResponse(path, headers={"Cache-Control": "no-cache"} if path.suffix in {".js", ".html", ".css"} else None)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8776)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    app = web.Application()
    app.router.add_get("/room", socket)
    app.router.add_get("/{path:.*}", files)
    web.run_app(app, host=args.host, port=args.port)
