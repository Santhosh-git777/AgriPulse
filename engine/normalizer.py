import logging

logger = logging.getLogger(__name__)

def normalize_evidence(vision_res: dict, weather_res: dict, farmer_notes: str, crop_type: str) -> dict:
    """
    Combines and normalizes evidence multi-modal inputs:
    Visual symptoms from AI Vision, Textual notes from farmer, and Environmental factors from Weather.
    """
    visual_evidence = []
    textual_evidence = []
    environmental_evidence = []

    # 1. Visual Evidence Extraction
    vision_data = vision_res.get("data", {})
    if isinstance(vision_data, dict):
        visual_evidence = vision_data.get("visual_evidence", [])
        if not visual_evidence and vision_data.get("suspected_issues"):
            for issue in vision_data["suspected_issues"]:
                summary = issue.get("summary")
                if summary:
                    visual_evidence.append(summary)

    if not visual_evidence:
        visual_evidence = [f"Visual leaf imagery submitted for {crop_type}."]

    # 2. Textual Evidence Extraction
    if farmer_notes and farmer_notes.strip():
        textual_evidence.append(f"Farmer observed: \"{farmer_notes.strip()}\"")
    else:
        textual_evidence.append("No additional symptom notes provided by farmer.")

    # 3. Environmental Weather Evidence Extraction
    if weather_res.get("is_available"):
        temp = weather_res.get("temperature_c")
        humidity = weather_res.get("humidity_pct")
        rain_48h = weather_res.get("rain_forecast_48h_mm")
        wind = weather_res.get("wind_speed_kmh")
        rain_6h = weather_res.get("rain_next_6h_mm", 0)

        environmental_evidence.append(f"Current microclimate: {temp}°C, {humidity}% Relative Humidity.")
        
        if humidity and humidity > 80 and temp and 15 <= temp <= 28:
            environmental_evidence.append("High Humidity (>80%) and Moderate Temp (15-28°C) foster optimal fungal spore germination.")
        
        if rain_6h and rain_6h > 2.0:
            environmental_evidence.append(f"Rainfall imminent within 6 hours ({rain_6h}mm expected).")
        elif rain_48h and rain_48h > 5.0:
            environmental_evidence.append(f"Rainfall forecasted in next 48 hours ({rain_48h}mm expected).")
        else:
            environmental_evidence.append("No significant rainfall forecasted over the next 48 hours.")

        if wind and wind > 20:
            environmental_evidence.append(f"High wind velocity ({wind} km/h) creates high spray drift risk.")
    else:
        environmental_evidence.append("Live microclimate weather data currently unavailable.")

    return {
        "visual": visual_evidence,
        "textual": textual_evidence,
        "environmental": environmental_evidence
    }
