import unittest
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from backend.server import summarize_weather


class WeatherSummaryTests(unittest.TestCase):
    def test_rain_summary(self):
        result = summarize_weather({"rain": 2.4, "windSpeed": 10}, "Manaus")
        self.assertIn("chuva", result)
        self.assertIn("Manaus", result)

    def test_wind_summary(self):
        result = summarize_weather({"rain": 0, "windSpeed": 30}, "Belém")
        self.assertIn("vento", result.lower())

    def test_stable_summary(self):
        result = summarize_weather({"rain": 0, "windSpeed": 8}, "Cuiabá")
        self.assertIn("estáveis", result)


if __name__ == "__main__":
    unittest.main()
