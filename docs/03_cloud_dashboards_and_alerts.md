# Step 5, Step 6 & Step 7 — Cloud Dashboards, Analytics & Alerts

## Step 5 — Cloud Dashboard & Visualization

### Option A — Node-RED Dashboard
1. Install Node-RED and `node-red-dashboard`:
   ```bash
   npm install -g node-red
   node-red-dashboard
   ```
2. Import [node-red/flow.json](file:///c:/Users/KOMAL/OneDrive/Desktop/IoT-Based%20Air%20Quality%20&%20Pollution%20Monitoring%20Dashboard/node-red/flow.json) via **Menu → Import**.
3. The flow connects:
   - **MQTT In** (`airquality/node1/data` on `broker.hivemq.com`) → **JSON Parser** →
     - **UI Gauges** for `PM2.5`, `PM10`, `Gas/CO₂`, `Temperature`, `Humidity`
     - **UI Line Chart** for 24-hour pollution trends
     - **Color-coded AQI Status Indicator** (Good / Moderate / Unhealthy / Hazardous)
     - **Alert Function Node**: triggers when `pm25 > 100` or `gas > 200` (or `250`).

### Option B — Blynk Mobile/Web Dashboard
Configure a new Blynk Template with the following **Virtual Pins**:
| Virtual Pin | Parameter | Unit | Widget |
| :--- | :--- | :--- | :--- |
| `V1` | **PM2.5** | µg/m³ | Gauge + SuperChart |
| `V2` | **PM10** | µg/m³ | Gauge + SuperChart |
| `V3` | **Gas Index (MQ-135)** | ppm / ADC | Gauge + LED Alert |
| `V4` | **Temperature** | °C | Value Display |
| `V5` | **Humidity** | % | Value Display |

### Option C — Built-in Live Web Dashboard (Included in `dashboard/`)
Run `node dashboard/server.js` and open `http://localhost:3000` for an instant smart-city dashboard with live gauges, 24h trends, multi-node map, AQI classification, and alert logs.

---

## Step 6 — Cloud Analytics (ThingSpeak & AWS IoT)

### ThingSpeak + MATLAB Analysis
1. Create a ThingSpeak channel with fields:
   - Field 1: `PM2.5`
   - Field 2: `PM10`
   - Field 3: `Gas (MQ-135)`
   - Field 4: `Temperature`
   - Field 5: `Humidity`
   - Field 6: `AQI`
2. Set `THINGSPEAK_API_KEY` in `firmware/esp32_air_quality_node/config.h`.
3. Run [analytics/thingspeak_aqi_analysis.m](file:///c:/Users/KOMAL/OneDrive/Desktop/IoT-Based%20Air%20Quality%20&%20Pollution%20Monitoring%20Dashboard/analytics/thingspeak_aqi_analysis.m) in ThingSpeak MATLAB Analysis to compute daily average PM2.5/PM10 and classify AQI categories.

### AWS IoT Alternative (Enterprise Scale)
- **Ingestion**: ESP32 publishes over **MQTT over TLS (port 8883)** to **AWS IoT Core**.
- **Storage**: AWS IoT Rule routes JSON messages into **Amazon DynamoDB** (or Timestream).
- **Visualization**: **Amazon QuickSight** connects to DynamoDB/Athena to render city-wide pollution heatmaps and historical compliance reports.

---

## Step 7 — Alert & Notification Mechanism

### Thresholds & Logic
In Node-RED (`function` node):
```javascript
if (msg.payload.pm25 > 100 || msg.payload.gas > 250) {
  return {
    payload: "⚠️ Air Quality Alert: Pollution Level High! PM2.5=" +
             msg.payload.pm25 + " µg/m³, Gas=" + msg.payload.gas
  };
}
return null;
```

### Notification Channels
1. **Email Node** (`node-red-node-email`): Sends formatted alert emails to facility managers or environmental officers.
2. **Telegram Bot** (`node-red-contrib-telegrambot`): Sends instant push notifications to a community or ops Telegram group.
3. **Twilio SMS API**: Sends SMS alerts for critical hazardous spikes (`AQI > 200`).
4. **Local Hardware Alert**: ESP32 activates the **Red RGB LED** (`GPIO 25`) and pulses the **Piezo Buzzer** (`GPIO 14`) immediately on the node.
