# Step 9 & Step 10 — Data Analytics, AQI Classification & Scaling

## Step 9 — Data Analytics & AQI Classification

### AQI Calculation Formula (PM2.5)
The Air Quality Index (AQI) is computed using piecewise linear interpolation between pollutant concentration breakpoints:

$$AQI = \frac{(I_{hi} - I_{lo})(C - C_{lo})}{(C_{hi} - C_{lo})} + I_{lo}$$

Where:
- $C$ = measured pollutant concentration (e.g., PM2.5 in $\mu\text{g/m}^3$)
- $C_{lo}, C_{hi}$ = concentration breakpoints surrounding $C$
- $I_{lo}, I_{hi}$ = AQI index breakpoints corresponding to $C_{lo}, C_{hi}$

### AQI Classification Tiers
| AQI Range | Category | Indicator | Health Advisory |
| :--- | :--- | :--- | :--- |
| **0 – 50** | **Good** | 🟢 Green | Air quality is satisfactory; minimal risk. |
| **51 – 100** | **Moderate** | 🟡 Yellow | Acceptable; unusually sensitive individuals should limit prolonged outdoor exertion. |
| **101 – 200** | **Unhealthy** | 🔴 Red | General public may experience health effects; sensitive groups at higher risk. |
| **> 200** | **Hazardous** | ⚫ Purple/Black | Health warning of emergency conditions; avoid outdoor activity. |

*(Implemented in `firmware/esp32_air_quality_node/esp32_air_quality_node.ino`, `dashboard/server.js`, and `analytics/aqi_forecast_tinyml.py`.)*

---

## Step 10 — Expansion & Deployment

### Multi-Node City / Campus Network
1. **Zone-Based Deployment**: Deploy multiple ESP32 nodes (`airquality/node1/data`, `airquality/node2/data`, `airquality/node3/data`, ...) across industrial zones, traffic intersections, residential areas, schools, and hospitals.
2. **Centralized Map Panel**: Use Node-RED Worldmap, Grafana Geomap, or the built-in **City Node Map** in `dashboard/` to visualize live AQI pins across the city.
3. **Predictive Analytics (TinyML / TensorFlow Lite)**:
   - Train a lightweight regression / LSTM / linear trend model on historical PM2.5, gas, temperature, and humidity sequences.
   - Deploy quantized **TensorFlow Lite for Microcontrollers** onto ESP32 or run [analytics/aqi_forecast_tinyml.py](file:///c:/Users/KOMAL/OneDrive/Desktop/IoT-Based%20Air%20Quality%20&%20Pollution%20Monitoring%20Dashboard/analytics/aqi_forecast_tinyml.py) in the cloud to forecast pollution spikes 1–6 hours ahead.
4. **Citizen Engagement**: Connect public LED display boards and mobile/web portals so citizens can check local AQI before commuting or exercising.
