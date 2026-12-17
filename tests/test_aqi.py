import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "analytics"))
from aqi_forecast_tinyml import calculate_pm25_aqi, classify_aqi, forecast_next_hours


class TestAQICalculations(unittest.TestCase):
    def test_good_range(self):
        self.assertEqual(calculate_pm25_aqi(0.0), 0)
        self.assertEqual(calculate_pm25_aqi(12.0), 50)
        self.assertEqual(classify_aqi(50), "Good")

    def test_moderate_range(self):
        aqi = calculate_pm25_aqi(23.75)
        self.assertEqual(aqi, 76)
        self.assertEqual(classify_aqi(aqi), "Moderate")

    def test_unhealthy_range(self):
        aqi = calculate_pm25_aqi(100.0)
        self.assertGreater(aqi, 100)
        self.assertLessEqual(aqi, 200)
        self.assertEqual(classify_aqi(aqi), "Unhealthy")

    def test_hazardous_range(self):
        aqi = calculate_pm25_aqi(200.0)
        self.assertGreater(aqi, 200)
        self.assertEqual(classify_aqi(aqi), "Hazardous")

    def test_forecast_increasing_trend(self):
        preds = forecast_next_hours([10.0, 20.0, 30.0, 40.0], steps_ahead=2)
        self.assertEqual(preds, [50.0, 60.0])


if __name__ == "__main__":
    unittest.main()
