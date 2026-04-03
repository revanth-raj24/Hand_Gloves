# Hand Glove Rehabilitation & Therapy Dashboard

Real-time monitoring dashboard for an ESP32-powered smart rehabilitation glove.
Data flows: **ESP32 → FastAPI WebSocket → React Dashboard** at sub-50ms latency.

---

## Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Backend    | Python 3.10+, FastAPI, Uvicorn, Pydantic |
| Frontend   | React 18, TypeScript, Tailwind CSS, Recharts, Zustand |
| Protocol   | WebSocket (bi-directional, real-time)   |

---

## Project Structure

```
Hand_Gloves/
├── backend/
│   ├── main.py               # FastAPI app + WebSocket endpoint
│   ├── models.py             # Pydantic validation models
│   ├── websocket_manager.py  # Connection pool + broadcast engine
│   ├── config.py             # Environment-based settings
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── package.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css
│       ├── store/
│       │   └── useStore.ts       # Zustand global state
│       ├── hooks/
│       │   └── useWebSocket.ts   # Auto-reconnect WS hook
│       ├── types/
│       │   └── index.ts
│       ├── utils/
│       │   └── index.ts
│       └── components/
│           ├── Header.tsx        # Sticky header + clock + WS status
│           ├── KPICard.tsx       # Per-finger card with circular ring
│           ├── FlexGraph.tsx     # Area chart (last 100 readings)
│           ├── Accelerometer.tsx # 2D joystick + numeric readout
│           └── Toast.tsx         # Auto-dismiss notifications
│
├── esp32/                    # Place your Arduino/ESP32 sketch here
└── README.md
```

---

## Setup — Backend

### 1. Create a virtual environment

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Run the server

```bash
python main.py
```

The API is now available at `http://localhost:8000`.

#### Available endpoints

| Endpoint        | Method | Description                        |
|-----------------|--------|------------------------------------|
| `/`             | GET    | Health check                       |
| `/api/status`   | GET    | Uptime + active connection count   |
| `/api/history`  | GET    | Last 100 buffered sensor readings  |
| `/ws`           | WS     | Real-time bi-directional data pipe |

#### Environment variables

| Variable              | Default   | Description                     |
|-----------------------|-----------|---------------------------------|
| `GLOVE_HOST`          | `0.0.0.0` | Bind address                    |
| `GLOVE_PORT`          | `8000`    | Port                            |
| `GLOVE_BUFFER_SIZE`   | `100`     | In-memory ring buffer capacity  |
| `GLOVE_RATE_LIMIT`    | `20.0`    | Max messages/sec per connection |

---

## Setup — Frontend

### 1. Install dependencies

```bash
cd frontend
npm install
```

### 2. Start development server

```bash
npm run dev
```

Dashboard is available at `http://localhost:3000`.

### 3. Production build

```bash
npm run build
npm run preview
```

#### Environment variables (optional)

Create `frontend/.env.local`:

```
VITE_WS_URL=ws://localhost:8000/ws
VITE_API_URL=http://localhost:8000
```

---

## ESP32 — Data Format

Send JSON payloads over the WebSocket connection to `ws://<server-ip>:8000/ws`:

```json
{
  "flex": [
    {"name": "Thumb",  "raw": 2100, "percent": 45.5},
    {"name": "Index",  "raw": 1800, "percent": 23.2},
    {"name": "Middle", "raw": 2500, "percent": 67.8},
    {"name": "Ring",   "raw": 1950, "percent": 35.1},
    {"name": "Pinky",  "raw": 2200, "percent": 52.3}
  ],
  "accel": {"x": 0.234, "y": -0.156}
}
```

**Rules:**
- `flex` must contain exactly **5** entries in order: Thumb, Index, Middle, Ring, Pinky
- `raw` is an integer `0–4095` (12-bit ADC)
- `percent` is a float `0.0–100.0`
- `accel.x` / `accel.y` are floats in **g** (typically ±4 g)

The server adds a `server_timestamp` (ISO-8601 UTC) and broadcasts the enriched payload to all connected dashboard clients.

---

## Dashboard Features

| Feature | Detail |
|---------|--------|
| KPI Cards | Circular progress ring, raw ADC value, trend arrow (↑↓→), color coding |
| Color coding | Green (0–33%), Yellow (34–66%), Red (67–100%) |
| Flex graphs | Area chart, last 100 readings, gradient fill, custom tooltip |
| Accelerometer | 2D joystick canvas, 200ms smooth animation, numeric ±X/Y readout |
| WebSocket | Auto-reconnect with exponential backoff (1s → 30s max) |
| Theme | Dark (navy/cyan) · Light (white/blue) — persistent toggle |
| Toasts | Auto-dismiss after 4s; success / warning / error / info |
| Performance | UI throttled to 10 updates/sec, `React.memo` everywhere, no animation on charts |
| Responsive | 5-col desktop → 2-col tablet → 1-col mobile |

---

## Testing the WebSocket manually

Use [websocat](https://github.com/vi/websocat) or your browser console:

```bash
# Install websocat, then:
websocat ws://localhost:8000/ws

# Paste and press Enter:
{"flex":[{"name":"Thumb","raw":2100,"percent":45.5},{"name":"Index","raw":1800,"percent":23.2},{"name":"Middle","raw":2500,"percent":67.8},{"name":"Ring","raw":1950,"percent":35.1},{"name":"Pinky","raw":2200,"percent":52.3}],"accel":{"x":0.234,"y":-0.156}}
```

You can open multiple browser tabs to simulate 10+ concurrent frontend clients.
