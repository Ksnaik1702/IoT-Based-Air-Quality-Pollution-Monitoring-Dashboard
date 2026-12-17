# Step 3 & Step 8 — Circuit Wiring, Enclosure, Placement & Calibration

## Step 3 — Circuit & Wiring Connections

### What Are We Doing?
Connecting the MQ-135, DHT22, SDS011, and optional local alert indicators (RGB LED & Buzzer) to the ESP32.

### Why Are We Doing It?
To ensure proper voltage levels (5 V sensor power vs. 3.3 V ESP32 GPIO logic), reliable UART/ADC signal acquisition, and clear local status feedback.

### Pin Mapping Table
| Component | Sensor Pin | ESP32 Pin | Notes |
| :--- | :--- | :--- | :--- |
| **MQ-135** | `AO` (Analog Out) | `GPIO 34` (ADC1_CH6) | Input-only 12-bit ADC pin; use voltage divider if module outputs > 3.3 V |
| | `VCC` | `5V` (VIN) | Heater coil requires 5 V (~150 mA) |
| | `GND` | `GND` | Common ground |
| **DHT22** | `DATA` | `GPIO 4` | Connect **10 kΩ pull-up resistor** between `DATA` and `3.3V` |
| | `VCC` | `3.3V` | 3.3 V logic compatible |
| | `GND` | `GND` | Common ground |
| **SDS011** | `TX` | `GPIO 16` (`RX2`) | Hardware UART2 Receive |
| | `RX` | `GPIO 17` (`TX2`) | Hardware UART2 Transmit |
| | `VCC` | `5V` (VIN) | Laser & fan require 5 V |
| | `GND` | `GND` | Common ground |
| **RGB LED** (Optional) | `R` / `G` / `B` | `GPIO 25` / `26` / `27` | Through 220 Ω current-limiting resistors (Green = Good, Yellow = Moderate, Red = Poor) |
| **Buzzer** (Optional) | `+` (Signal) | `GPIO 14` | Active 3.3 V piezo buzzer for threshold alarms |

### Wiring Schematic (ASCII)
```text
                  +-------------------------------+
                  |           ESP32 DevKit        |
                  |                               |
  MQ-135 (5V)     |                               |     SDS011 (5V)
  +----------+    |                               |    +-----------+
  | VCC -> 5V|    |                               |    | VCC -> 5V |
  | GND ->GND|    |                               |    | GND -> GND|
  | AO  -----+--->| GPIO 34 (ADC1)   GPIO 16 (RX2)|<---+ TX        |
  +----------+    |                  GPIO 17 (TX2)|--->+ RX        |
                  |                               |    +-----------+
  DHT22 (3.3V)    |                               |
  +----------+    |                               |     Alerts (Optional)
  | VCC->3.3V|    |                               |    +-----------+
  |  |--10k--+    |                               |    | LED R->25 |
  | DATA ----+--->| GPIO 4                        |    | LED G->26 |
  | GND->GND |    |                  GPIO 14      |--->| Buzzer +  |
  +----------+    +-------------------------------+    +-----------+
```

---

## Step 8 — Enclosure, Placement & Calibration

### What Are We Doing?
Deploying sensor nodes in weather-resistant enclosures and calibrating readings against reference instruments.

### Why Are We Doing It?
Outdoor environmental sensors are exposed to rain, dust, insects, and direct solar radiation, which can damage electronics or skew temperature/PM readings.

### 1. Enclosure Design
- **Rating**: **IP65-rated** polycarbonate/ABS weatherproof junction box.
- **Airflow**: Bottom-facing **vented intake/exhaust ports** covered with stainless-steel or hydrophobic PTFE **filter mesh** to block water droplets and insects while allowing free air exchange for the SDS011 fan and MQ-135.
- **Solar Shield**: Mount a white radiation shield or louvers if placed in direct sunlight to avoid artificial DHT22 temperature spikes.

### 2. Field Placement Guidelines
- **Height**: **1.5 m – 2.0 m** above ground (human breathing zone).
- **Clearance**: Away from direct rain splash, HVAC exhausts, chimneys, or heavy wind tunnels.
- **Power**: 5 V USB adapter for indoor/building-mounted nodes, or a **6 W–10 W Solar Panel + MPPT/TP4056 + 18650 Li-ion battery pack** for remote pole deployments.

### 3. Calibration Procedure
1. **MQ-135 Burn-in**: Power the MQ-135 continuously for **24–48 hours** before taking baseline measurements.
2. **Co-location Reference Check**: Place the node beside a certified reference AQI monitor (or official CPCB/EPA station feed) for 24 hours.
3. **Offset & Slope Tuning**: Update `PM25_OFFSET`, `PM10_OFFSET`, `TEMP_OFFSET`, `HUM_OFFSET`, and `GAS_BASELINE_R0` in `firmware/esp32_air_quality_node/config.h`.
4. **Preventive Maintenance**:
   - **Monthly**: Clean the intake filter mesh and gently blow dust out of the SDS011 optical chamber.
   - **Every 6–12 months**: Re-verify MQ-135 baseline and SDS011 laser diode health (proper filtration extends outdoor sensor life **beyond 18 months**).
