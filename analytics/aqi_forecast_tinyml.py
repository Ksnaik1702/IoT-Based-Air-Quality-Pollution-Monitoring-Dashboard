"""
AQI Calculation, Classification & Predictive Trend Forecasting (Steps 9 & 10).

Implements:
- Piecewise linear AQI formula: AQI = ((I_hi - I_lo) * (C - C_lo)) / (C_hi - C_lo) + I_lo
- Classification tiers: Good (0-50), Moderate (51-100), Unhealthy (101-200), Hazardous (>200)
- Lightweight linear trend forecaster (TinyML-ready edge logic) for multi-node readings
"""

from dataclasses import dataclass
from typing import List, Tuple

PM25_BREAKPOINTS: List[Tuple[float, float, int, int]] = [
    (0.0, 12.0, 0, 50),
    (12.1, 35.4, 51, 100),
    (35.5, 55.4, 101, 150),
    (55.5, 150.4, 151, 200),
    (150.5, 250.4, 201, 300),
    (250.5, 500.4, 301, 500),
]


def calculate_pm25_aqi(pm25: float) -> int:
    """Calculate AQI from PM2.5 concentration (ug/m3) using linear interpolation."""
    if pm25 < 0:
        return 0
    for c_lo, c_hi, i_lo, i_hi in PM25_BREAKPOINTS:
        if pm25 <= c_hi:
            aqi = ((i_hi - i_lo) * (pm25 - c_lo)) / (c_hi - c_lo) + i_lo
            return round(aqi)
    return 500


def classify_aqi(aqi: int) -> str:
    """Classify numeric AQI into standard air quality categories."""
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Moderate"
    if aqi <= 200:
        return "Unhealthy"
    return "Hazardous"


def forecast_next_hours(series: List[float], steps_ahead: int = 3) -> List[float]:
    """
    Lightweight ordinary-least-squares linear trend forecaster
    suitable for TinyML / edge deployment on ESP32 or cloud nodes.
    """
    n = len(series)
    if n < 2:
        return [series[-1]] * steps_ahead if series else [0.0] * steps_ahead

    x_mean = (n - 1) / 2.0
    y_mean = sum(series) / n
    num = sum((i - x_mean) * (y - y_mean) for i, y in enumerate(series))
    den = sum((i - x_mean) ** 2 for i in range(n))
    slope = num / den if den != 0 else 0.0
    intercept = y_mean - slope * x_mean

    return [round(max(0.0, intercept + slope * (n + k)), 2) for k in range(steps_ahead)]


@dataclass
class NodeReading:
    node_id: str
    zone: str
    pm25: float
    pm10: float
    gas: int
    temp: float
    hum: float


if __name__ == "__main__":
    sample_nodes = [
        NodeReading("AirNode1", "Industrial Zone", 118.4, 182.0, 265, 31.2, 58.0),
        NodeReading("AirNode2", "Traffic Junction", 48.6, 84.2, 190, 29.8, 54.5),
        NodeReading("AirNode3", "Residential Park", 11.2, 22.4, 85, 26.4, 62.0),
    ]

    print("=== Multi-Node AQI & Classification Report ===")
    for node in sample_nodes:
        aqi = calculate_pm25_aqi(node.pm25)
        cat = classify_aqi(aqi)
        alert = " [ALERT]" if (node.pm25 > 100 or node.gas > 250) else ""
        print(
            f"{node.node_id} ({node.zone}): PM2.5={node.pm25} ug/m3, "
            f"Gas={node.gas}, AQI={aqi} ({cat}){alert}"
        )

    recent_pm25 = [38.0, 44.5, 52.1, 61.0, 74.2, 88.5]
    forecast = forecast_next_hours(recent_pm25, steps_ahead=3)
    print(f"\nRecent PM2.5: {recent_pm25}")
    print(f"3-Step Forecast (ug/m3): {forecast}")
    print(f"Forecasted AQI: {[calculate_pm25_aqi(v) for v in forecast]}")
