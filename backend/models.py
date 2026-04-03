from datetime import datetime, timezone
from typing import List

from pydantic import BaseModel, Field


class FlexSensor(BaseModel):
    name: str
    raw: int = Field(..., ge=0, le=4095)
    percent: float = Field(..., ge=0.0, le=100.0)


class AccelData(BaseModel):
    x: float = Field(..., ge=-16.0, le=16.0)
    y: float = Field(..., ge=-16.0, le=16.0)


class SensorPayload(BaseModel):
    flex: List[FlexSensor] = Field(..., min_length=5, max_length=5)
    accel: AccelData


class SensorReading(BaseModel):
    flex: List[FlexSensor]
    accel: AccelData
    server_timestamp: str

    @classmethod
    def from_payload(cls, payload: SensorPayload) -> "SensorReading":
        return cls(
            flex=payload.flex,
            accel=payload.accel,
            server_timestamp=datetime.now(timezone.utc).isoformat(),
        )
