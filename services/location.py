import time
import threading
import requests
import logging
import config

logger = logging.getLogger(__name__)

_LOCATION_CACHE = {}
_LOCATION_CACHE_LOCK = threading.Lock()
_CACHE_TTL_SECONDS = 600  # 10 minutes in-memory TTL

def get_location_name(latitude: float, longitude: float) -> dict:
    """
    Reverse geocodes latitude and longitude using Nominatim OpenStreetMap API with in-memory TTL caching.
    Returns location metadata dictionary.
    """
    cache_key = (round(float(latitude), 2), round(float(longitude), 2))
    now = time.time()

    with _LOCATION_CACHE_LOCK:
        if cache_key in _LOCATION_CACHE:
            entry = _LOCATION_CACHE[cache_key]
            if now - entry["timestamp"] < _CACHE_TTL_SECONDS:
                logger.info(f"Returning cached location data for key {cache_key}")
                cached_data = dict(entry["data"])
                cached_data["is_cached"] = True
                return cached_data

    try:
        headers = {"User-Agent": "AgriPulse-Agronomic-Bridge/1.0"}
        params = {
            "lat": latitude,
            "lon": longitude,
            "format": "json",
            "zoom": 10
        }
        response = requests.get(config.NOMINATIM_REVERSE_URL, params=params, headers=headers, timeout=5)
        if response.status_code == 200:
            data = response.json()
            address = data.get("address", {})
            city = address.get("city") or address.get("town") or address.get("village") or address.get("county") or "Unknown Region"
            state = address.get("state", "")
            country = address.get("country", "")
            display_name = f"{city}, {state}".strip(", ") if state else city
            result = {
                "display_name": display_name or f"{latitude:.2f}°N, {longitude:.2f}°E",
                "city": city,
                "state": state,
                "country": country,
                "latitude": latitude,
                "longitude": longitude
            }

            with _LOCATION_CACHE_LOCK:
                _LOCATION_CACHE[cache_key] = {
                    "timestamp": now,
                    "data": result
                }

            return dict(result)
    except Exception as e:
        logger.warning(f"Reverse geocoding failed: {e}")

    return {
        "display_name": f"{latitude:.2f}°, {longitude:.2f}°",
        "city": "Current Location",
        "state": "",
        "country": "",
        "latitude": latitude,
        "longitude": longitude
    }
