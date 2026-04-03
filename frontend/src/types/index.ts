export interface FlexSensor {
  name: string;
  raw: number;
  percent: number;
}

export interface AccelData {
  x: number;
  y: number;
}

export interface SensorReading {
  flex: FlexSensor[];
  accel: AccelData;
  server_timestamp: string;
}

export type WSStatus = "connecting" | "connected" | "disconnected" | "error";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}
