<div align="center">
  <img src="dashboard/public/logo.svg" alt="AeroPulse Logo" width="76" height="76" />
  <h1>AeroPulse — IoT-Based Air Quality &amp; Pollution Monitoring Dashboard</h1>
  <p>
    <strong>Real-Time Smart City Environmental Telemetry &bull; ESP32 + MQ-135 + SDS011 + DHT22 &bull; MQTT &bull; Node-RED &bull; ThingSpeak &bull; Live Web Dashboard</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/MCU-ESP32-0284c7?style=flat-square" alt="ESP32" />
    <img src="https://img.shields.io/badge/Protocol-MQTT%20%7C%20HTTP-2563eb?style=flat-square" alt="MQTT" />
    <img src="https://img.shields.io/badge/Dashboard-Node.js%20%7C%20Node--RED%20%7C%20Blynk-0369a1?style=flat-square" alt="Dashboard" />
    <img src="https://img.shields.io/badge/Analytics-Python%20%7C%20MATLAB-16a34a?style=flat-square" alt="Analytics" />
  </p>
</div>

---

## Objective
Design and implement an IoT system that measures air quality parameters (**CO₂, CO, NH₃, NOₓ, Benzene, PM2.5, PM10, temperature, humidity**) in real time, transmits them to a cloud dashboard, and alerts users or authorities when pollution exceeds safe limits.

## Industry Relevance
Air pollution management is a critical domain of smart city and environmental technology. Similar systems are used by organizations like **Bosch Air Quality**, **Siemens Smart City**, **Honeywell Analytics**, and **AQMesh** for urban and industrial air quality tracking. Governments also deploy IoT-based air monitoring networks to meet sustainability and public health goals under initiatives like **India’s National Clean Air Programme (NCAP)**.

---

## System Architecture (Step 1)

```mermaid
flowchart LR
    subgraph Edge["Field Sensor Node (ESP32)"]
        MQ["MQ-135\n(CO2, NH3, NOx)"] --> ESP["ESP32 MCU\n(Wi-Fi + ADC + UART)"]
        PM["SDS011 / PMS5003\n(PM2.5 & PM10)"] --> ESP
        DHT["DHT22\n(Temp & Humidity)"] --> ESP
        ESP --> IND["RGB LED & Buzzer\n(Local Alert)"]
    end

    subgraph Cloud["Cloud & Analytics"]
        ESP -- "MQTT (JSON)\nairquality/node1/data" --> BROKER["MQTT Broker\n(HiveMQ / Mosquitto / AWS IoT)"]
        ESP -- "HTTP POST" --> TS["ThingSpeak / InfluxDB"]
        TS --> MAT["MATLAB / Python\nTrend & AQI Analytics"]
    end

    subgraph UI["Dashboard & Notifications"]
        BROKER --> NR["Node-RED / Web Dashboard\n(Gauges, 24h Charts, Map)"]
        NR -- "PM2.5 > 100 or Gas > 250" --> ALERT["Email / Telegram / Twilio SMS"]
        NR --> USER["Web / Mobile User"]
    end
```

- **MCU**: ESP32 (Wi-Fi)
- **Sensors**: MQ-135 (Gases), SDS011 / PMS5003 (PM2.5 & PM10), DHT22 (Temperature & Humidity)
- **Connectivity**: Wi-Fi → MQTT Broker (Mosquitto / HiveMQ / AWS IoT) or HTTP → ThingSpeak
- **Dashboard**: Live Web Dashboard (`dashboard/`), Node-RED (`node-red/flow.json`), Blynk (`V1`–`V5`), or Grafana + InfluxDB
- **Power**: 5 V USB or Solar + Li-ion backup

---

## Repository Structure

| Path | Description | Brief Coverage |
| :--- | :--- | :--- |
| [dashboard/server.js](dashboard/server.js) | Zero-dependency Node.js HTTP + SSE telemetry server with 3 realistic city nodes & `/api/ingest` | Steps 5, 7, 9, 10 |
| [dashboard/public/](dashboard/public/) | Cerulean-ice blue live web dashboard (`index.html`, `styles.css`, `app.js`, `logo.svg`) | Steps 5, 7, 9, 10 |
| [firmware/esp32_air_quality_node/esp32_air_quality_node.ino](firmware/esp32_air_quality_node/esp32_air_quality_node.ino) | ESP32 firmware: reads MQ-135, DHT22, SDS011; computes AQI; drives RGB LED/Buzzer; publishes MQTT | Steps 3, 4, 6, 7, 8, 9 |
| [firmware/esp32_air_quality_node/config.h](firmware/esp32_air_quality_node/config.h) | Wi-Fi, MQTT, ThingSpeak, calibration offsets, and alert threshold configuration | Steps 4, 6, 8 |
| [node-red/flow.json](node-red/flow.json) | Importable Node-RED flow (MQTT in, JSON parse, gauges, 24h chart, Email/Telegram alert) | Steps 5, 7 |
| [analytics/thingspeak_aqi_analysis.m](analytics/thingspeak_aqi_analysis.m) | ThingSpeak MATLAB script for 24h average PM2.5/PM10 & AQI calculation | Steps 6, 9 |
| [analytics/aqi_forecast_tinyml.py](analytics/aqi_forecast_tinyml.py) | Python AQI calculator, multi-node aggregator, and TinyML-ready trend forecaster | Steps 9, 10 |
| [tests/test_aqi.py](tests/test_aqi.py) | Unit tests for AQI linear interpolation, classification, and forecasting | Step 9, 10 |
| [docs/01_architecture_and_sensors.md](docs/01_architecture_and_sensors.md) | System architecture & sensor working principles | Steps 1, 2 |
| [docs/02_circuit_wiring_and_enclosure.md](docs/02_circuit_wiring_and_enclosure.md) | Pinout, wiring schematic, IP65 enclosure, placement & calibration | Steps 3, 8 |
| [docs/03_cloud_dashboards_and_alerts.md](docs/03_cloud_dashboards_and_alerts.md) | Node-RED, Blynk (`V1`–`V5`), ThingSpeak, AWS IoT & Alert mechanisms | Steps 5, 6, 7 |
| [docs/04_aqi_analytics_and_scaling.md](docs/04_aqi_analytics_and_scaling.md) | AQI formula, thresholds, multi-node deployment & TinyML forecasting | Steps 9, 10 |
| [docs/05_interview_qa_and_facts.md](docs/05_interview_qa_and_facts.md) | Project Facts, Q&A overview, and 8 Predicted Interview Questions | Facts & Viva |

---

## Hardware Wiring (Step 3)

| Sensor / Actuator | Pin | ESP32 Pin | Notes |
| :--- | :--- | :--- | :--- |
| **MQ-135** | `AO` / `VCC` / `GND` | `GPIO 34` / `5V` / `GND` | 12-bit ADC input |
| **DHT22** | `DATA` / `VCC` / `GND` | `GPIO 4` / `3.3V` / `GND` | 10 kΩ pull-up resistor on `DATA` |
| **SDS011** | `TX` / `RX` / `VCC` / `GND` | `GPIO 16 (RX2)` / `GPIO 17 (TX2)` / `5V` / `GND` | 9600 baud UART2 |
| **RGB LED & Buzzer** | `R, G, B` / `Buzzer +` | `GPIO 25, 26, 27` / `GPIO 14` | Local Good / Moderate / Poor alerts |

---

## Data Analytics & AQI Classification (Step 9)

$$AQI = \frac{(I_{hi} - I_{lo})(C - C_{lo})}{(C_{hi} - C_{lo})} + I_{lo}$$

| AQI Range | Category | Indicator |
| :--- | :--- | :--- |
| **0 – 50** | **Good** | 🟢 |
| **51 – 100** | **Moderate** | 🟡 |
| **101 – 200** | **Unhealthy** | 🔴 |
| **> 200** | **Hazardous** | ⚫ |

---

## Quick Start

### 1. Run the Live Web Dashboard
```powershell
$env:PORT = "3678"; node dashboard/server.js
```
Open `http://localhost:3678` in your browser. Click any of the 3 smart-city stations (**Bhosari Industrial Estate**, **Shivajinagar Traffic Hub**, **Baner Biodiversity Park**) or click **Simulate Pollution Spike** to test real-time alerts.

### 2. Run Python AQI Analytics & Unit Tests
```powershell
python -m unittest discover -s tests -v
python analytics/aqi_forecast_tinyml.py
```

---

## Project Facts & Viva Preparation
- **Market Growth 📈**: Expected to reach **USD 9.7 billion by 2030**.
- **Cost Savings 💰**: Low-cost IoT nodes reduce deployment costs by **70%** vs. industrial stations.
- **Equipment Longevity ⚙️**: IP65 filtration and periodic calibration extend outdoor sensor life **beyond 18 months**.
- **Applications 🌍**: Smart cities (Pune, Delhi, Singapore), industrial safety, schools, hospitals, and NCAP labs.

See [docs/05_interview_qa_and_facts.md](docs/05_interview_qa_and_facts.md) for the full **Project Q&A** and **8 Predicted Interview Questions with Answers**.
