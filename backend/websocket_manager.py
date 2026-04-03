import asyncio
import logging
import time
from typing import Dict, List

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: Dict[str, WebSocket] = {}
        self._lock = asyncio.Lock()
        self._rate_tracker: Dict[str, List[float]] = {}

    async def connect(self, websocket: WebSocket, client_id: str) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections[client_id] = websocket
            self._rate_tracker[client_id] = []
        logger.info(
            '{"event": "connect", "client": "%s", "total": %d}',
            client_id,
            len(self._connections),
        )

    async def disconnect(self, client_id: str) -> None:
        async with self._lock:
            self._connections.pop(client_id, None)
            self._rate_tracker.pop(client_id, None)
        logger.info(
            '{"event": "disconnect", "client": "%s", "total": %d}',
            client_id,
            len(self._connections),
        )

    def is_rate_limited(self, client_id: str, max_per_second: float) -> bool:
        now = time.monotonic()
        history = self._rate_tracker.get(client_id, [])
        # Keep only events from the last second
        history = [t for t in history if now - t < 1.0]
        if len(history) >= int(max_per_second):
            self._rate_tracker[client_id] = history
            return True
        history.append(now)
        self._rate_tracker[client_id] = history
        return False

    async def broadcast(self, message: str) -> None:
        if not self._connections:
            return

        async with self._lock:
            clients = dict(self._connections)

        dead: List[str] = []
        tasks = [
            self._safe_send(cid, ws, message, dead)
            for cid, ws in clients.items()
        ]
        await asyncio.gather(*tasks, return_exceptions=True)

        for cid in dead:
            await self.disconnect(cid)

    async def _safe_send(
        self,
        client_id: str,
        websocket: WebSocket,
        message: str,
        dead: List[str],
    ) -> None:
        try:
            await asyncio.wait_for(websocket.send_text(message), timeout=0.05)
        except Exception as exc:
            logger.warning(
                '{"event": "send_failed", "client": "%s", "error": "%s"}',
                client_id,
                exc,
            )
            dead.append(client_id)

    def connection_count(self) -> int:
        return len(self._connections)
