import logging
from concurrent.futures import ThreadPoolExecutor
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS

import config
from services.ai_vision import analyze_crop_image
from services.weather import fetch_weather_data
from services.location import get_location_name
from engine.normalizer import normalize_evidence
from engine.decision_engine import evaluate_field_decision

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)

app = Flask(__name__, template_folder="templates", static_folder="static")
CORS(app)
app.config['MAX_CONTENT_LENGTH'] = config.MAX_IMAGE_SIZE_BYTES


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "online",
        "service": "AgriPulse Field Intelligence Bridge",
        "mock_mode": config.MOCK_MODE,
        "has_gemini_key": bool(config.GEMINI_API_KEY)
    })


@app.route("/api/analyze", methods=["POST"])
def analyze_field_assessment():
    """
    Main API endpoint: Fuses leaf photo, crop type, location, weather, and farmer notes
    into evidence-backed field intelligence.
    """
    # 1. Input Validation
    if 'image' not in request.files:
        return jsonify({
            "status": "error",
            "error_type": "INVALID_IMAGE",
            "message": "No leaf photo attached to request."
        }), 400

    image_file = request.files['image']
    if image_file.filename == '':
        return jsonify({
            "status": "error",
            "error_type": "INVALID_IMAGE",
            "message": "Selected image file is empty."
        }), 400

    crop_type = request.form.get("crop_type", "").strip()
    if not crop_type:
        return jsonify({
            "status": "error",
            "error_type": "MISSING_FIELD",
            "message": "Crop type is required. Please specify the crop being analyzed."
        }), 400

    try:
        latitude = float(request.form.get("latitude"))
        longitude = float(request.form.get("longitude"))
    except (TypeError, ValueError):
        return jsonify({
            "status": "error",
            "error_type": "INVALID_LOCATION",
            "message": "Valid latitude and longitude numerical coordinates are required."
        }), 400

    farmer_notes = request.form.get("farmer_notes", "").strip()
    image_bytes = image_file.read()

    logger.info(f"Received assessment request: Crop={crop_type}, Lat={latitude}, Lon={longitude}, ImgSize={len(image_bytes)} bytes")

    # 2. Concurrent External Service Execution
    with ThreadPoolExecutor(max_workers=3) as executor:
        future_vision = executor.submit(analyze_crop_image, image_bytes, crop_type, farmer_notes)
        future_weather = executor.submit(fetch_weather_data, latitude, longitude)
        future_location = executor.submit(get_location_name, latitude, longitude)

        vision_res = future_vision.result()
        weather_res = future_weather.result()
        location_res = future_location.result()

    # Handle image validation error from vision service
    if not vision_res.get("success") and vision_res.get("error_type") == "INVALID_IMAGE":
        return jsonify({
            "status": "error",
            "error_type": "INVALID_IMAGE",
            "message": vision_res.get("message", "Uploaded file is not a valid image.")
        }), 400

    # 3. Evidence Normalization
    evidence = normalize_evidence(vision_res, weather_res, farmer_notes, crop_type)

    # 4. Decision Engine Evaluation
    decision_res = evaluate_field_decision(vision_res, weather_res, crop_type, evidence)

    # 5. Extract Suspected Issues
    suspected_issues = []
    vision_data = vision_res.get("data", {})
    if isinstance(vision_data, dict):
        suspected_issues = vision_data.get("suspected_issues", [])

    is_mock = vision_res.get("is_mock", False) or config.MOCK_MODE

    # 6. Response Payload Assembly
    response_payload = {
        "status": "success",
        "is_mock": is_mock,
        "crop_type": crop_type,
        "location": location_res,
        "triage_state": decision_res["triage_state"],
        "suspected_issues": suspected_issues,
        "evidence": evidence,
        "weather_summary": weather_res,
        "action_window": decision_res["action_window"],
        "disclaimers": decision_res["disclaimers"]
    }

    return jsonify(response_payload), 200


if __name__ == "__main__":
    logger.info(f"Starting AgriPulse Flask Server on {config.HOST}:{config.PORT} (MOCK_MODE={config.MOCK_MODE})")
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
