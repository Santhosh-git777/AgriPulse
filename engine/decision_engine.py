import logging

logger = logging.getLogger(__name__)

MANDATORY_DISCLAIMERS = [
    "This advice is an AI-assisted field interpretation and not a lab-verified agronomic diagnosis.",
    "AgriPulse does not prescribe specific chemical brand dosages or unsafe pesticide mixtures. Always consult your local agricultural extension service or certified agronomist for chemical applications."
]

def evaluate_field_decision(vision_res: dict, weather_res: dict, crop_type: str, evidence: dict) -> dict:
    """
    Evaluates Action Window / Field Decision Logic.
    Returns triage state, action window directive, recommended steps, and safety disclaimers.
    """
    # Check vision success
    if not vision_res.get("success"):
        return {
            "triage_state": "EXPERT REVIEW",
            "action_window": {
                "directive": "Inconclusive AI Vision Analysis — Seek Physical Agronomic Inspection",
                "timing_window": "As Soon As Feasible",
                "recommended_steps": [
                    f"Bring a fresh physical leaf sample of {crop_type} to your local agricultural extension officer.",
                    "Isolate heavily symptomatic plants from healthy rows where practical."
                ]
            },
            "disclaimers": MANDATORY_DISCLAIMERS
        }

    vision_data = vision_res.get("data", {})
    suspected_issues = vision_data.get("suspected_issues", [])
    is_conclusive = vision_data.get("is_conclusive", True)

    rain_6h = weather_res.get("rain_next_6h_mm", 0.0) or 0.0
    rain_48h = weather_res.get("rain_forecast_48h_mm", 0.0) or 0.0
    wind_kmh = weather_res.get("wind_speed_kmh", 0.0) or 0.0
    humidity = weather_res.get("humidity_pct", 0.0) or 0.0
    temp_c = weather_res.get("temperature_c", 0.0) or 0.0

    # Decision Matrix Evaluation
    
    # 1. Adverse Immediate Weather -> WAIT / MONITOR
    if rain_6h > 2.0:
        triage_state = "WAIT / MONITOR"
        directive = "Rain Imminent (<6h) — Postpone Field Sprays & Interventions"
        timing_window = "Next 6–12 Hours"
        steps = [
            f"Hold off on any foliar protection for {crop_type}. Rain within 6 hours will wash off surface treatments.",
            "Ensure proper field drainage channels are clear to prevent waterlogging.",
            "Re-assess symptoms 24 hours after rainfall clears."
        ]
    elif wind_kmh > 20.0:
        triage_state = "WAIT / MONITOR"
        directive = "High Wind Drift Risk — Suspend Aerosol / Foliar Work"
        timing_window = "Next 12 Hours"
        steps = [
            f"Wind speed ({wind_kmh} km/h) creates severe drift hazards.",
            "Delay foliar intervention until wind subsides below 15 km/h.",
            "Inspect lower leaf canopy for progression."
        ]

    # 2. Inconclusive or High Risk Threat -> EXPERT REVIEW
    elif not is_conclusive or not suspected_issues:
        triage_state = "EXPERT REVIEW"
        directive = "Atypical Symptom Pattern — Request Agricultural Extension Review"
        timing_window = "Within 48 Hours"
        steps = [
            f"Symptoms on {crop_type} require physical diagnostic verification.",
            "Contact your local Krishi Vigyan Kendra / agricultural extension specialist.",
            "Record daily symptom progression with clean photos."
        ]

    # 3. High Fungal / Disease Threat with Favorable Window -> ACT / ACTION WINDOW
    elif humidity > 75 and rain_48h > 3.0:
        triage_state = "ACT / ACTION WINDOW"
        directive = f"Optimal Protection Window Open Before Forecasted Rain for {crop_type}"
        timing_window = "Next 12–18 Hours"
        steps = [
            f"Inspect lower canopy of {crop_type} and prune severely damaged, disease-harboring leaves.",
            "Apply approved preventative organic or protective barrier controls BEFORE incoming rain onset.",
            "Ensure tools are sanitized with alcohol between plants to prevent mechanical transmission."
        ]

    # 4. Standard Active Threat Window -> ACT / ACTION WINDOW
    else:
        triage_state = "ACT / ACTION WINDOW"
        directive = f"Standard Field Management Window Active for {crop_type}"
        timing_window = "Next 24 Hours"
        steps = [
            f"Perform targeted cultural control on affected {crop_type} foliage.",
            "Avoid overhead sprinkler irrigation to reduce leaf surface moisture duration.",
            "Monitor adjacent rows for early symptom spread."
        ]

    return {
        "triage_state": triage_state,
        "action_window": {
            "directive": directive,
            "timing_window": timing_window,
            "recommended_steps": steps
        },
        "disclaimers": MANDATORY_DISCLAIMERS
    }
