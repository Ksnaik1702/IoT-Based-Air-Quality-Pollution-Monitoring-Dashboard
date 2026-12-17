/**
 * IoT-Based Air Quality & Pollution Monitoring Dashboard
 * ESP32 Firmware: MQ-135, DHT22, SDS011 -> MQTT / ThingSpeak + RGB/Buzzer Alerts
 * Covers Steps 3, 4, 6, 7, 8, and 9.
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <HTTPClient.h>
#include "DHT.h"
#include "config.h"

DHT dht(DHTPIN, DHTTYPE);
WiFiClient espClient;
PubSubClient mqttClient(espClient);

// ============================================================
// AQI Calculation (Step 9: Piecewise Linear Interpolation)
// ============================================================
struct AQIBreakpoint {
  float cLo;
  float cHi;
  int iLo;
  int iHi;
};

const AQIBreakpoint PM25_BREAKPOINTS[] = {
  {  0.0f,  12.0f,   0,  50 }, // Good
  { 12.1f,  35.4f,  51, 100 }, // Moderate
  { 35.5f,  55.4f, 101, 150 }, // Unhealthy for Sensitive Groups
  { 55.5f, 150.4f, 151, 200 }, // Unhealthy
  {150.5f, 250.4f, 201, 300 }, // Very Unhealthy / Hazardous
  {250.5f, 500.4f, 301, 500 }  // Hazardous
};

int calculatePM25AQI(float pm25) {
  if (pm25 < 0.0f) return 0;
  for (const auto& bp : PM25_BREAKPOINTS) {
    if (pm25 <= bp.cHi) {
      return (int)round(((bp.iHi - bp.iLo) * (pm25 - bp.cLo)) / (bp.cHi - bp.cLo) + bp.iLo);
    }
  }
  return 500;
}

const char* classifyAQI(int aqi) {
  if (aqi <= 50)  return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 200) return "Unhealthy";
  return "Hazardous";
}

// ============================================================
// Local Alert Indicators: RGB LED & Buzzer (Step 3 & Step 7)
// ============================================================
void updateLocalIndicators(int aqi, float pm25, int gas) {
  bool alertActive = (pm25 > PM25_ALERT_LIMIT || gas > GAS_ALERT_LIMIT || aqi > 100);

  if (aqi <= 50) {
    // Good -> Green
    digitalWrite(LED_RED_PIN, LOW);
    digitalWrite(LED_GREEN_PIN, HIGH);
    digitalWrite(LED_BLUE_PIN, LOW);
  } else if (aqi <= 100) {
    // Moderate -> Yellow (Red + Green)
    digitalWrite(LED_RED_PIN, HIGH);
    digitalWrite(LED_GREEN_PIN, HIGH);
    digitalWrite(LED_BLUE_PIN, LOW);
  } else {
    // Unhealthy / Hazardous -> Red
    digitalWrite(LED_RED_PIN, HIGH);
    digitalWrite(LED_GREEN_PIN, LOW);
    digitalWrite(LED_BLUE_PIN, LOW);
  }

  if (alertActive) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(250);
    digitalWrite(BUZZER_PIN, LOW);
  } else {
    digitalWrite(BUZZER_PIN, LOW);
  }
}

// ============================================================
// SDS011 UART Reader with Frame Header & Checksum Validation
// ============================================================
bool readSDS011(float& pm25, float& pm10) {
  while (Serial2.available() >= 10) {
    if (Serial2.peek() != 0xAA) {
      Serial2.read(); // Discard until header byte 0xAA
      continue;
    }

    uint8_t data[10];
    if (Serial2.readBytes(data, 10) != 10) return false;

    // Verify command ID (0xC0) and tail byte (0xAB)
    if (data[1] != 0xC0 || data[9] != 0xAB) continue;

    uint8_t checksum = 0;
    for (int i = 2; i <= 7; i++) checksum += data[i];
    if (checksum != data[8]) continue;

    pm25 = ((data[3] << 8) | data[2]) / 10.0f + PM25_OFFSET;
    pm10 = ((data[5] << 8) | data[4]) / 10.0f + PM10_OFFSET;
    if (pm25 < 0) pm25 = 0;
    if (pm10 < 0) pm10 = 0;
    return true;
  }
  return false;
}

// ============================================================
// Network Helpers
// ============================================================
void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.print("Connecting to Wi-Fi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi connected! IP: " + WiFi.localIP().toString());
}

void reconnectMQTT() {
  while (!mqttClient.connected()) {
    Serial.print("Connecting to MQTT broker...");
    if (mqttClient.connect(NODE_ID)) {
      Serial.println("connected.");
    } else {
      Serial.printf("failed (rc=%d), retrying in 3s\n", mqttClient.state());
      delay(3000);
    }
  }
}

void sendToThingSpeak(float pm25, float pm10, int gas, float temp, float hum, int aqi) {
  if (!ENABLE_THINGSPEAK || WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  String url = String("http://api.thingspeak.com/update?api_key=") + THINGSPEAK_API_KEY +
               "&field1=" + String(pm25, 1) +
               "&field2=" + String(pm10, 1) +
               "&field3=" + String(gas) +
               "&field4=" + String(temp, 1) +
               "&field5=" + String(hum, 1) +
               "&field6=" + String(aqi);
  http.begin(url);
  http.GET();
  http.end();
}

void sendToLocalDashboard(const char* payload) {
  if (!ENABLE_LOCAL_HTTP || WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(LOCAL_DASHBOARD_URL);
  http.addHeader("Content-Type", "application/json");
  http.POST(payload);
  http.end();
}

// ============================================================
// Setup & Main Loop
// ============================================================
void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, SDS_RX2, SDS_TX2);

  pinMode(MQ135_PIN, INPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_BLUE_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  dht.begin();
  connectWiFi();
  mqttClient.setServer(MQTT_SERVER, MQTT_PORT);
}

void loop() {
  connectWiFi();
  if (!mqttClient.connected()) reconnectMQTT();
  mqttClient.loop();

  float temp = dht.readTemperature();
  float hum  = dht.readHumidity();
  if (isnan(temp)) temp = 25.0f; else temp += TEMP_OFFSET;
  if (isnan(hum))  hum  = 50.0f; else hum  += HUM_OFFSET;

  // MQ-135 raw 12-bit ADC (0-4095) scaled to 0-500 gas index with simple temp/hum compensation
  int rawGas = analogRead(MQ135_PIN);
  float compFactor = 1.0f + ((temp - 20.0f) * 0.005f) + ((hum - 50.0f) * 0.002f);
  int gas = (int)((rawGas / 4095.0f) * 500.0f / compFactor);

  float pm25 = 0.0f, pm10 = 0.0f;
  if (readSDS011(pm25, pm10)) {
    int aqi = calculatePM25AQI(pm25);
    const char* category = classifyAQI(aqi);

    updateLocalIndicators(aqi, pm25, gas);

    char payload[300];
    snprintf(
      payload, sizeof(payload),
      "{\"node\":\"%s\",\"temp\":%.1f,\"hum\":%.1f,\"gas\":%d,\"pm25\":%.1f,\"pm10\":%.1f,\"aqi\":%d,\"category\":\"%s\"}",
      NODE_ID, temp, hum, gas, pm25, pm10, aqi, category
    );

    Serial.println(payload);
    mqttClient.publish(MQTT_TOPIC, payload);
    sendToThingSpeak(pm25, pm10, gas, temp, hum, aqi);
    sendToLocalDashboard(payload);
  }

  delay(PUBLISH_INTERVAL_MS);
}
