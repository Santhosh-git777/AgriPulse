import os
from dotenv import load_dotenv

if os.path.isdir(".env"):
    load_dotenv(dotenv_path=os.path.join(".env", ".env"))
else:
    load_dotenv()

# API Configuration
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.6-flash").strip()

# Controlled MOCK_MODE: Active if explicitly requested OR as a fallback when Gemini API key is missing
MOCK_MODE_ENV = os.environ.get("AGRIPULSE_MOCK_MODE", "false").strip().lower() == "true"
MOCK_MODE = MOCK_MODE_ENV or not bool(GEMINI_API_KEY)

# Image Validation Rules
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

# External API Endpoints
OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"

# Application Settings
PORT = int(os.environ.get("PORT", 5000))
HOST = os.environ.get("HOST", "127.0.0.1")
DEBUG = os.environ.get("FLASK_DEBUG", "false").strip().lower() == "true"
