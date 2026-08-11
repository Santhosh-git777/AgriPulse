# AgriPulse — Technical Implementation Plan & Product Blueprint

> **Core Mission:** An AI-powered real-time bridge connecting raw field inputs (Crop Leaf Photo, Crop Type, Location, Live Weather, Unstructured Notes) to actionable agronomic field intelligence via a Flask/Python backend.

---

## 1. Problem Understanding
Farmers face critical time windows when dealing with crop stress, pest infestations, and plant diseases. Standard advisory channels are either too slow or fail to consider local environmental context.

**AgriPulse** bridges this gap by fusing five raw field inputs into a unified Flask backend diagnostic pipeline:
1. **Diseased Crop/Leaf Photo:** Visual symptom detection with image validation.
2. **Crop Type:** Mandatory crop identification (e.g., Tomato, Rice, Wheat, Potato, Corn, Cotton).
3. **Farmer Location:** GPS coordinates / region for environmental contextualization.
4. **Live & Forecasted Weather:** Microclimate conditions (temp, humidity, rain timeline, wind).
5. **Farmer's Unstructured Description:** Contextual notes (e.g., "Yellow spots appeared 2 days ago after heavy morning dew").

The system synthesizes these inputs into evidence-backed, weather-aware field intelligence with clear triage directives (`ACT / ACTION WINDOW`, `WAIT / MONITOR`, `EXPERT REVIEW`).

---

## 2. User Flow & Concurrent Architecture

```
Frontend HTML/CSS/JavaScript
        ↓ (HTTP POST /api/analyze - multipart/form-data)
Flask API (app.py)
        ↓ Concurrent Execution (ThreadPoolExecutor)
   ├── AI Vision Adapter (services/ai_vision.py) ──► Real Gemini 3.6 Flash Multimodal AI
   ├── Weather Service (services/weather.py) ──► Open-Meteo API
   └── Location Service (services/location.py) ──► Nominatim Reverse Geocoder
        ↓
Evidence Normalizer (engine/normalizer.py)
        ↓
Decision Engine (engine/decision_engine.py)
        ↓
Field Intelligence Result JSON
        ↓
Frontend (Hero, Input Form, Pipeline Visualizer, Action Window Report)
```

---

## 3. Product Polish & Enhancements Implemented

- [x] **Hero & Formula Experience:** Competition-grade hero section with core value equation (`Leaf Photo + Crop Context + Live Weather = Action Window`).
- [x] **Real AI Integration:** Google Gemini 3.6 Flash multimodal AI integration via official `google-genai` SDK (`is_mock: false` verified).
- [x] **Open-Meteo Microclimate Engine:** Real-time microclimate queries (temp, relative humidity, 48h rain forecast, wind velocity, weather risk vector).
- [x] **Pipeline Visualizer Overlay:** Animated 5-stage progress visualizer (`01 FIELD INPUT` → `02 VISUAL ANALYSIS` → `03 WEATHER CHECK` → `04 EVIDENCE FUSION` → `05 ACTION WINDOW`).
- [x] **Action Window Signature Component:** Triage directive banner (`ACT / ACTION WINDOW`, `WAIT / MONITOR`, `EXPERT REVIEW`) with evidence reasoning and time-bounded field steps.
- [x] **Design System & Aesthetics:** 8px grid system, dark agricultural obsidian palette (`#090d16`), state glows, glassmorphism cards, and Outfit/Inter typography.
- [x] **Image Preprocessor & Preview:** Drag & drop image uploader displaying thumbnail, filename, file size, dimensions, and replace/remove controls.
- [x] **Agronomic Safety Guardrails:** Strict prohibition against inventing chemical brand dosages or unsafe pesticide mixing recipes.

---

## 📂 Project Directory Structure

```
AgriPulse/
├── app.py                      # Flask App entry point, ThreadPoolExecutor, /api/analyze route
├── requirements.txt            # Python dependencies (Flask, Flask-CORS, requests, Pillow, google-genai)
├── config.py                   # App config, API keys, MOCK_MODE toggle (gemini-3.6-flash)
├── services/
│   ├── ai_vision.py            # Modular AI Vision Adapter & Gemini 3.6 Flash Multimodal integration
│   ├── weather.py              # Open-Meteo Weather API service
│   └── location.py             # Geolocation & reverse geocoding lookup
├── engine/
│   ├── normalizer.py           # Multi-modal evidence normalizer (Visual, Textual, Weather)
│   └── decision_engine.py      # Action Window decision logic & safety guardrails
├── static/
│   ├── css/
│   │   └── style.css           # Custom CSS (Dark Agricultural Design System, 8px grid, WCAG AA)
│   └── js/
│       ├── main.js             # App orchestrator, health check, theme toggle & pipeline animation
│       ├── input_form.js       # Form inputs (Photo, Dropzone, Metadata, Location, Weather, Notes)
│       └── diagnostic_view.js  # Result renderer (Action Window, Evidence Matrix, Weather, Disclaimers)
├── templates/
│   └── index.html              # Semantic HTML5 SPA with Hero, Pipeline, & Report sections
└── progress.md                 # Project progress tracker & approved technical architecture
```

---

## 🚦 Current Status
**FINAL COMPETITION PRODUCT POLISH COMPLETE & VERIFIED.**
- Backend server running live on `http://127.0.0.1:5000`.
- Gemini 3.6 Flash Multimodal AI working live (`is_mock: false`, `mock_mode: false`).
- Open-Meteo weather & Nominatim geocoding working live.
- End-to-end flow verified via HTTP requests and syntax checks.
