import asyncio
import json
import uuid
import sys

async def run():
    import websockets
    async with websockets.connect("ws://127.0.0.1:8001/ws/game/room_1/") as ws:
        await ws.send(json.dumps({"action": "join", "user_name": "test_user"}))
        print("Received:")
        print(await ws.recv())

asyncio.run(run())
