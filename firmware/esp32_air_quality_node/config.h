#ifndef CONFIG_H
#define CONFIG_H

// ============================================================
// Wi-Fi & Cloud Credentials
// ============================================================
#define WIFI_SSID           "Your_SSID"
#define WIFI_PASSWORD       "Your_Password"

// MQTT Broker (Step 4)
#define MQTT_SERVER         "broker.hivemq.com"
#define MQTT_PORT           1883
#define NODE_ID             "AirNode1"
#define MQTT_TOPIC          "airquality/node1/data"

// Optional ThingSpeak HTTP Integration (Step 6)
#define ENABLE_THINGSPEAK   false
#define THINGSPEAK_API_KEY  "YOUR_THINGSPEAK_WRITE_API_KEY"

// Optional Local Web Dashboard HTTP Ingest (Step 5)
#define ENABLE_LOCAL_HTTP   false
#define LOCAL_DASHBOARD_URL "http://192.168.1.100:3000/api/ingest"

// ============================================================
// Hardware Pin Definitions (Step 3)
// ============================================================
#define MQ135_PIN           34      // Analog input ADC1_CH6
#define DHTPIN              4       // Digital pin with 10k pull-up
#define DHTTYPE             DHT22
#define SDS_RX2             16      // Connect to SDS011 TX
#define SDS_TX2             17      // Connect to SDS011 RX

// Optional Local Alert Indicators (Step 3 & Step 7)
#define LED_RED_PIN         25
#define LED_GREEN_PIN       26
#define LED_BLUE_PIN        27
#define BUZZER_PIN          14

// ============================================================
// Calibration Offsets & Alert Thresholds (Step 7 & Step 8)
// ============================================================
#define TEMP_OFFSET         0.0f
#define HUM_OFFSET          0.0f
#define PM25_OFFSET         0.0f
#define PM10_OFFSET         0.0f

#define PM25_ALERT_LIMIT    100.0f  // ug/m3
#define GAS_ALERT_LIMIT     250     // Scaled gas index / ADC threshold
#define PUBLISH_INTERVAL_MS 5000    // 5 seconds

#endif // CONFIG_H
