# VPS Deployment Guide — Hand Glove Rehabilitation Dashboard

> **Goal:** Run the FastAPI backend and React frontend on a VPS so the ESP32 and any browser anywhere can reach the dashboard over the internet.

---

## What You Need

- A VPS running **Ubuntu 22.04 LTS** (DigitalOcean, Linode, AWS EC2, Vultr, etc.)
- Your VPS **public IP address** — referred to as `YOUR_VPS_IP` throughout this guide
- SSH access to the VPS (password or key-based)
- The project files on your local machine

---

## Part 1 — First SSH Into Your VPS

From your local Windows machine, open **PowerShell** or **Command Prompt**:

```bash
ssh root@YOUR_VPS_IP
```

If you use an SSH key:
```bash
ssh -i C:\Users\YourName\.ssh\id_rsa root@YOUR_VPS_IP
```

You are now inside the VPS terminal. All commands from here run **on the VPS** unless stated otherwise.

---

## Part 2 — Initial VPS Setup

### 2.1 Update the system

```bash
apt update && apt upgrade -y
```

### 2.2 Create a non-root user (recommended)

```bash
adduser gloveuser
usermod -aG sudo gloveuser
```

Switch to that user for the rest of the guide:

```bash
su - gloveuser
```

### 2.3 Configure the firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 6625        # FastAPI backend
sudo ufw allow 6635        # React frontend
sudo ufw enable
sudo ufw status
```

Expected output shows ports 22, 6625, and 6635 as **ALLOW**.

---

## Part 3 — Install Required Software

### 3.1 Install Python 3.11

```bash
sudo apt install -y python3.11 python3.11-venv python3.11-pip python3-pip
python3.11 --version    # should print Python 3.11.x
```

### 3.2 Install Node.js 20 (LTS)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node --version    # should print v20.x.x
npm --version
```

### 3.3 Install Git and Nginx

```bash
sudo apt install -y git nginx
```

---

## Part 4 — Transfer Project Files to VPS

You have two options. Choose one.

### Option A — SCP from your local machine (easiest)

Open a **new local PowerShell window** (do NOT close your SSH session):

```powershell
scp -r "C:\Users\Revanth Raj\Desktop\MSI_Projects\Hand_Gloves" root@YOUR_VPS_IP:/home/gloveuser/
```

If using an SSH key:
```powershell
scp -i C:\Users\YourName\.ssh\id_rsa -r "C:\Users\Revanth Raj\Desktop\MSI_Projects\Hand_Gloves" gloveuser@YOUR_VPS_IP:/home/gloveuser/
```

### Option B — Git (if project is on GitHub)

On the VPS:
```bash
cd ~
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git Hand_Gloves
```

---

After transfer, verify files are present:

```bash
ls ~/Hand_Gloves
# Should show: backend  esp32  frontend  README.md  VPSguide.md
```

---

## Part 5 — Backend Setup (FastAPI)

```bash
cd ~/Hand_Gloves/backend
```

### 5.1 Create a Python virtual environment

```bash
python3.11 -m venv .venv
source .venv/bin/activate
```

Your prompt will now show `(.venv)`.

### 5.2 Install dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 5.3 Test the server manually

```bash
python main.py
```

Expected output:
```
INFO:     Started server process
INFO:     Uvicorn running on http://0.0.0.0:6625
```

Test from your local browser: `http://YOUR_VPS_IP:6625`
You should see: `{"status":"ok","service":"Hand Glove Rehabilitation API",...}`

Press `Ctrl+C` to stop.

### 5.4 Create a systemd service (auto-start on reboot)

```bash
deactivate   # exit the venv first
sudo nano /etc/systemd/system/glove-backend.service
```

Paste the following (replace `gloveuser` if you used a different username):

```ini
[Unit]
Description=Hand Glove Rehabilitation - FastAPI Backend
After=network.target

[Service]
Type=simple
User=gloveuser
WorkingDirectory=/home/gloveuser/Hand_Gloves/backend
ExecStart=/home/gloveuser/Hand_Gloves/backend/.venv/bin/python main.py
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal
Environment=GLOVE_HOST=0.0.0.0
Environment=GLOVE_PORT=6625

[Install]
WantedBy=multi-user.target
```

Save: `Ctrl+O` → `Enter` → `Ctrl+X`

Enable and start the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable glove-backend
sudo systemctl start glove-backend
sudo systemctl status glove-backend
```

You should see **active (running)** in green. The backend now starts automatically on every reboot.

View live logs anytime:
```bash
sudo journalctl -u glove-backend -f
```

---

## Part 6 — Frontend Setup (React)

```bash
cd ~/Hand_Gloves/frontend
```

### 6.1 Set the VPS IP in the frontend environment

```bash
nano .env.production
```

Paste:
```
VITE_WS_URL=ws://YOUR_VPS_IP:6625/ws
VITE_API_URL=http://YOUR_VPS_IP:6625
```

Replace `YOUR_VPS_IP` with your actual IP (e.g. `ws://45.76.123.45:6625/ws`).

Save: `Ctrl+O` → `Enter` → `Ctrl+X`

### 6.2 Install npm packages

```bash
npm install
```

### 6.3 Build the production bundle

```bash
npm run build
```

This creates a `dist/` folder with the compiled static files.

Verify:
```bash
ls dist/
# Should show: index.html  assets/
```

---

## Part 7 — Serve Frontend with Nginx

Nginx will serve the React build as static files on port **6635**.

### 7.1 Copy build files to Nginx web root

```bash
sudo cp -r ~/Hand_Gloves/frontend/dist/* /var/www/html/
```

### 7.2 Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/glove-dashboard
```

Paste:

```nginx
server {
    listen 6635;
    server_name YOUR_VPS_IP;

    root /var/www/html;
    index index.html;

    # Serve React app — fallback to index.html for client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy WebSocket and API requests to FastAPI
    location /ws {
        proxy_pass http://127.0.0.1:6625/ws;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400s;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:6625/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

Save: `Ctrl+O` → `Enter` → `Ctrl+X`

### 7.3 Enable the site and restart Nginx

```bash
sudo ln -s /etc/nginx/sites-available/glove-dashboard /etc/nginx/sites-enabled/
sudo nginx -t        # test config — should say "syntax is ok"
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 7.4 Open the dashboard in your browser

```
http://YOUR_VPS_IP:6635
```

The full dashboard loads. WebSocket connects automatically.

---

## Part 8 — Update the Frontend Environment for Nginx Proxy

Since Nginx now proxies `/ws` and `/api/` to the backend, update the env file so the frontend points to the Nginx port (6635) instead of the backend directly:

```bash
nano ~/Hand_Gloves/frontend/.env.production
```

Change to:
```
VITE_WS_URL=ws://YOUR_VPS_IP:6635/ws
VITE_API_URL=http://YOUR_VPS_IP:6635
```

Rebuild and redeploy:

```bash
cd ~/Hand_Gloves/frontend
npm run build
sudo cp -r dist/* /var/www/html/
```

---

## Part 9 — ESP32 Configuration

On the ESP32 side (in your Arduino sketch), hardcode the VPS IP and WebSocket endpoint.

### Arduino / ESP-IDF WebSocket URL

Replace the server address in your ESP32 sketch:

```cpp
// ── WiFi credentials ──────────────────────────────
const char* ssid     = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// ── VPS endpoint ──────────────────────────────────
const char* ws_host = "YOUR_VPS_IP";   // e.g. "45.76.123.45"
const int   ws_port = 6635;            // Nginx proxy port
const char* ws_path = "/ws";
```

If you are using the **WebSockets library** (links2004/arduinoWebSockets):

```cpp
#include <WebSocketsClient.h>

WebSocketsClient webSocket;

void setup() {
    // ... WiFi connect ...
    webSocket.begin("YOUR_VPS_IP", 6635, "/ws");
    webSocket.onEvent(webSocketEvent);
    webSocket.setReconnectInterval(5000);
}

void loop() {
    webSocket.loop();
    // send sensor data every 50ms
}
```

If connecting directly to the backend (without Nginx):
```cpp
webSocket.begin("YOUR_VPS_IP", 6625, "/ws");
```

### JSON payload to send

```cpp
void sendSensorData() {
    String payload = "{";
    payload += "\"flex\":[";
    payload += "{\"name\":\"Thumb\",\"raw\":" + String(thumbRaw) + ",\"percent\":" + String(thumbPct, 1) + "},";
    payload += "{\"name\":\"Index\",\"raw\":" + String(indexRaw) + ",\"percent\":" + String(indexPct, 1) + "},";
    payload += "{\"name\":\"Middle\",\"raw\":" + String(middleRaw) + ",\"percent\":" + String(middlePct, 1) + "},";
    payload += "{\"name\":\"Ring\",\"raw\":" + String(ringRaw) + ",\"percent\":" + String(ringPct, 1) + "},";
    payload += "{\"name\":\"Pinky\",\"raw\":" + String(pinkyRaw) + ",\"percent\":" + String(pinkyPct, 1) + "}";
    payload += "],";
    payload += "\"accel\":{\"x\":" + String(accelX, 3) + ",\"y\":" + String(accelY, 3) + "}";
    payload += "}";

    webSocket.sendTXT(payload);
}
```

---

## Part 10 — Verify Everything Is Working

### Check backend is running
```bash
sudo systemctl status glove-backend
curl http://localhost:6625/api/status
```

### Check Nginx is running
```bash
sudo systemctl status nginx
curl http://localhost:6635/
```

### Check WebSocket reaches the ESP32
```bash
# On the VPS — watch live logs
sudo journalctl -u glove-backend -f
```

When the ESP32 connects and sends data, you will see broadcast log lines.

### Open the dashboard
```
http://YOUR_VPS_IP:6635
```

The WS status indicator in the header should turn green.

---

## Part 11 — Useful Commands

| Task | Command |
|------|---------|
| Restart backend | `sudo systemctl restart glove-backend` |
| View backend logs | `sudo journalctl -u glove-backend -f` |
| Restart Nginx | `sudo systemctl restart nginx` |
| Redeploy frontend | `cd ~/Hand_Gloves/frontend && npm run build && sudo cp -r dist/* /var/www/html/` |
| Check open ports | `sudo ufw status` |
| Check what's on port 6625 | `sudo ss -tlnp \| grep 6625` |
| Check what's on port 6635 | `sudo ss -tlnp \| grep 6635` |
| Reboot VPS | `sudo reboot` |

---

## Part 12 — Troubleshooting

**Dashboard shows "Offline" / WebSocket won't connect**
- Check `ufw` allows ports 6625 and 6635: `sudo ufw status`
- Check backend is running: `sudo systemctl status glove-backend`
- Check Nginx proxy config: `sudo nginx -t`
- Check `VITE_WS_URL` in `.env.production` matches your VPS IP exactly

**ESP32 won't connect**
- Verify ESP32 is on WiFi and can reach the internet (ping test)
- Confirm `ws_host` in the sketch matches `YOUR_VPS_IP`
- Confirm the correct port (6635 if using Nginx, 6625 if direct)
- Check VPS firewall allows that port

**Frontend shows old version after rebuild**
- Hard refresh browser: `Ctrl + Shift + R`
- Re-copy dist: `sudo cp -r dist/* /var/www/html/`

**Permission denied when copying to /var/www/html**
```bash
sudo chown -R gloveuser:www-data /var/www/html
sudo chmod -R 755 /var/www/html
```
