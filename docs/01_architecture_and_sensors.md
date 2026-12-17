# Step 1 & Step 2 — Architecture, System Design & Sensor Working Principles

## Step 1 — Architecture & System Design

### What Are We Doing?
Building a distributed IoT architecture for real-time air quality measurement:
**Sensors → MCU (ESP32) → Cloud → Dashboard + Alerts → Web/Mobile User**

### Why Are We Doing It?
To continuously collect, visualize, and analyze environmental air data for pollution tracking, regulatory compliance, and community awareness.

### System Components
| Layer | Component | Role |
| :--- | :--- | :--- |
| **Sensing Layer** | **MQ-135** | Detects harmful gases: CO₂, CO, NH₃, NOₓ, Benzene, Alcohol, Smoke |
| | **SDS011 / PMS5003** | Laser scattering particulate matter sensor for **PM2.5** and **PM10** |
| | **DHT22** (or DHT11) | Ambient **Temperature** and **Humidity** for gas sensor compensation |
| **Edge / MCU Layer** | **ESP32 (Wi-Fi)** | Dual-core 32-bit MCU with 12-bit ADC, hardware UART2, and built-in Wi-Fi |
| **Power Layer** | **5 V USB** or **Solar + Li-ion** | Continuous indoor USB power or autonomous outdoor solar + TP4056 + 18650 Li-ion |
| **Connectivity & Cloud** | **MQTT Broker** (HiveMQ / Mosquitto / AWS IoT) or **HTTP** (ThingSpeak) | Lightweight pub/sub (`airquality/node1/data`) or REST API ingestion |
| **Visualization & Alerts** | **Node-RED / Blynk / Grafana + InfluxDB / Custom Web Dashboard** | Real-time gauges, 24h trends, AQI classification, Email/Telegram/SMS alerts |

### Architecture Diagram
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
        NR -- "PM2.5 > 100 or Gas > 200" --> ALERT["Email / Telegram / Twilio SMS"]
        NR --> USER["Web / Mobile User"]
    end
```

---

## Step 2 — Working Principle of Sensors

### What Are We Doing?
Understanding how each sensor measures pollutants and why combining them produces an accurate pollution profile.

### Why Are We Doing It?
Different pollutants have different physical and chemical properties (gaseous molecules vs. suspended solid/liquid particulates), requiring distinct sensing technologies plus environmental compensation.

### 1. MQ-135 Gas Sensor (CO₂, CO, NH₃, NOₓ, Benzene)
- **Sensing Element**: Tin Dioxide ($\text{SnO}_2$) semiconductor layer heated by an internal heater coil.
- **Principle**: In clean air, $\text{SnO}_2$ has low conductivity (high resistance $R_s$). When reducing or oxidizing pollutant gases (CO₂, NH₃, NOₓ, Benzene, smoke) adsorb onto the heated $\text{SnO}_2$ surface, the sensor resistance $R_s$ drops, changing the analog output voltage ($V_{out}$) across the load resistor $R_L$.
- **Calibration**: Requires a 24–48 hour initial burn-in ("preheat") and clean-air baseline resistance $R_0$ calculation. Temperature and humidity from the DHT22 are used to compensate $R_s / R_0$ drift.

### 2. SDS011 / PMS5003 Particulate Matter Sensor (PM2.5 & PM10)
- **Principle**: **Laser Scattering**. A tiny internal fan draws ambient air through a dark chamber where a laser diode illuminates suspended particles.
- **Detection**: A photodiode measures the intensity and angular distribution of scattered light pulses. Pulse count and amplitude map to particle diameter and concentration ($\mu\text{g/m}^3$) for:
  - **PM2.5**: Fine inhalable particles $\le 2.5\ \mu\text{m}$
  - **PM10**: Coarse inhalable particles $\le 10\ \mu\text{m}$
- **Interface**: Outputs a 10-byte binary frame over **UART Serial (9600 baud)**:
  - `PM2.5 (µg/m³) = ((data[3] << 8) | data[2]) / 10.0`
  - `PM10  (µg/m³) = ((data[5] << 8) | data[4]) / 10.0`

### 3. DHT22 Temperature & Humidity Sensor
- **Principle**: Uses a capacitive humidity sensor and a negative-temperature-coefficient (NTC) thermistor, read via a single-wire digital protocol.
- **Role in Air Quality**: High humidity causes hygroscopic particle growth (skewing optical PM readings) and alters $\text{SnO}_2$ surface conductivity in the MQ-135. DHT22 readings enable software compensation for accurate gas and AQI reporting.
