import asyncio
import json
import logging
import time
import uuid
from collections import deque
from datetime import datetime, timezone
from typing import Deque, Dict, Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from config import settings
from models import SensorPayload, SensorReading
from websocket_manager import ConnectionManager

# ── Structured logging ──────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format='{"timestamp": "%(asctime)s", "level": "%(levelname)s", "msg": %(message)s}',
    datefmt="%Y-%m-%dT%H:%M:%SZ",
)
logger = logging.getLogger(__name__)

# ── App + middleware ─────────────────────────────────────────────────────────
app = FastAPI(
    title="Hand Glove Rehabilitation API",
    description="Real-time sensor data broadcasting for ESP32 rehabilitation glove",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ── Shared state ─────────────────────────────────────────────────────────────
manager = ConnectionManager()
buffer: Deque[Dict[str, Any]] = deque(maxlen=settings.buffer_size)
_start_time: float = time.time()


# ── REST endpoints ────────────────────────────────────────────────────────────
@app.get("/", tags=["health"])
async def health_check() -> Dict[str, str]:
    return {
        "status": "ok",
        "service": "Hand Glove Rehabilitation API",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/status", tags=["monitoring"])
async def get_status() -> Dict[str, Any]:
    return {
        "uptime_seconds": round(time.time() - _start_time, 2),
        "active_connections": manager.connection_count(),
        "buffered_readings": len(buffer),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/history", tags=["data"])
async def get_history() -> Dict[str, Any]:
    return {"readings": list(buffer), "count": len(buffer)}


# ── WebSocket endpoint ────────────────────────────────────────────────────────
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    client_id = str(uuid.uuid4())[:8]
    await manager.connect(websocket, client_id)

    try:
        while True:
            # Wait for a message with a keepalive timeout
            try:
                raw = await asyncio.wait_for(
                    websocket.receive_text(), timeout=30.0
                )
            except asyncio.TimeoutError:
                try:
                    await websocket.send_text(json.dumps({"type": "ping"}))
                except Exception:
                    break
                continue

            # ── Rate limiting ────────────────────────────────────────────────
            if manager.is_rate_limited(client_id, settings.rate_limit_per_second):
                logger.warning('"rate_limit_exceeded for %s"', client_id)
                continue

            # ── Validate payload ─────────────────────────────────────────────
            try:
                data = json.loads(raw)
                payload = SensorPayload.model_validate(data)
            except json.JSONDecodeError:
                await websocket.send_text(
                    json.dumps({"type": "error", "message": "Invalid JSON"})
                )
                continue
            except ValidationError as exc:
                await websocket.send_text(
                    json.dumps({"type": "error", "message": str(exc)})
                )
                continue

            # ── Enrich + buffer ──────────────────────────────────────────────
            reading = SensorReading.from_payload(payload)
            reading_dict = reading.model_dump()
            buffer.append(reading_dict)

            # ── Fan-out broadcast ────────────────────────────────────────────
            broadcast_msg = json.dumps({"type": "sensor_data", "data": reading_dict})
            asyncio.create_task(manager.broadcast(broadcast_msg))

            logger.info(
                '"broadcast from %s — buffer %d/%d"',
                client_id,
                len(buffer),
                settings.buffer_size,
            )

    except WebSocketDisconnect:
        logger.info('"client %s disconnected normally"', client_id)
    except Exception as exc:
        logger.error('"unexpected error for %s: %s"', client_id, exc)
    finally:
        await manager.disconnect(client_id)


# ── Dev runner ────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=True,
        log_level="info",
    )
