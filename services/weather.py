import time
import threading
import requests
import logging
import config

logger = logging.getLogger(__name__)

_WEATHER_CACHE = {}
_WEATHER_CACHE_LOCK = threading.Lock()
_CACHE_TTL_SECONDS = 300  # 5 minutes in-memory TTL

def fetch_weather_data(latitude: float, longitude: float) -> dict:
    """
    Fetches real-time and 7-day forecast weather from Open-Meteo API with in-memory TTL caching.
    Evaluates microclimate risk factors for agronomic decision engine.
    """
    cache_key = (round(float(latitude), 2), round(float(longitude), 2))
    now = time.time()

    with _WEATHER_CACHE_LOCK:
        if cache_key in _WEATHER_CACHE:
            entry = _WEATHER_CACHE[cache_key]
            if now - entry["timestamp"] < _CACHE_TTL_SECONDS:
                logger.info(f"Returning cached weather data for key {cache_key}")
                cached_data = dict(entry["data"])
                cached_data["is_cached"] = True
                return cached_data

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": ["temperature_2m", "relative_humidity_2m", "precipitation", "wind_speed_10m", "weather_code"],
        "hourly": ["temperature_2m", "relative_humidity_2m", "precipitation_probability", "precipitation"],
        "daily": ["precipitation_sum", "temperature_2m_max", "temperature_2m_min"],
        "forecast_days": 3,
        "timezone": "auto"
    }

    try:
        response = requests.get(config.OPEN_METEO_URL, params=params, timeout=6)
        if response.status_code == 200:
            data = response.json()
            current = data.get("current", {})
            hourly = data.get("hourly", {})
            daily = data.get("daily", {})

            temp_c = current.get("temperature_2m", 22.0)
            humidity = current.get("relative_humidity_2m", 65.0)
            wind_speed = current.get("wind_speed_10m", 10.0)
            current_precip = current.get("precipitation", 0.0)

            # Sum next 48h rainfall
            precip_hourly = hourly.get("precipitation", [])
            rain_48h = sum(precip_hourly[:48]) if precip_hourly else sum(daily.get("precipitation_sum", [0, 0]))

            # Check next 6 hours precipitation
            rain_next_6h = sum(precip_hourly[:6]) if len(precip_hourly) >= 6 else current_precip

            # Risk Factor Evaluation
            if humidity > 80 and 15.0 <= temp_c <= 28.0 and rain_48h > 5.0:
                risk_factor = "High Fungal Spore Risk (Humidity > 80% & Rain Expected)"
            elif rain_next_6h > 2.0:
                risk_factor = "Immediate Rainfall Imminent (Washout Threat)"
            elif wind_speed > 20.0:
                risk_factor = "High Wind Drift (Intervention Adverse)"
            elif temp_c > 35.0:
                risk_factor = "Extreme Heat & Drought Stress"
            else:
                risk_factor = "Normal Field Microclimate"

            result = {
                "success": True,
                "temperature_c": round(temp_c, 1),
                "humidity_pct": round(humidity, 1),
                "rain_forecast_48h_mm": round(rain_48h, 1),
                "rain_next_6h_mm": round(rain_next_6h, 1),
                "wind_speed_kmh": round(wind_speed, 1),
                "risk_factor": risk_factor,
                "is_available": True
            }

            with _WEATHER_CACHE_LOCK:
                _WEATHER_CACHE[cache_key] = {
                    "timestamp": now,
                    "data": result
                }

            return dict(result)
    except Exception as e:
        logger.error(f"Weather API request failed: {e}")

    return {
        "success": False,
        "temperature_c": None,
        "humidity_pct": None,
        "rain_forecast_48h_mm": None,
        "rain_next_6h_mm": None,
        "wind_speed_kmh": None,
        "risk_factor": "Weather Service Unavailable",
        "is_available": False
    }
