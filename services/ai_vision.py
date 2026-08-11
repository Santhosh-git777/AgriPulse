import io
import json
import logging
from PIL import Image, ImageOps
from google import genai
from google.genai import types
import config

logger = logging.getLogger(__name__)

def preprocess_image(image_bytes: bytes) -> tuple[Image.Image | None, str | None]:
    """
    Validates, repairs orientation, and resizes image to maximum 1600px dimension.
    Returns (PIL Image, error_string).
    """
    if not image_bytes:
        return None, "No image file provided."

    if len(image_bytes) > config.MAX_IMAGE_SIZE_BYTES:
        return None, f"Image size exceeds limit of {config.MAX_IMAGE_SIZE_BYTES // (1024*1024)}MB."

    try:
        image = Image.open(io.BytesIO(image_bytes))
        image.verify()  # Verify integrity
        
        # Re-open after verify()
        image = Image.open(io.BytesIO(image_bytes))
        image = ImageOps.exif_transpose(image)  # Fix EXIF orientation

        # Convert to RGB if needed
        if image.mode in ("RGBA", "P"):
            image = image.convert("RGB")

        # Resize if max dimension > 1600px
        max_dim = 1600
        if max(image.width, image.height) > max_dim:
            image.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

        return image, None
    except Exception as e:
        logger.error(f"Image preprocessing error: {e}")
        return None, "Uploaded file is corrupted, unreadable, or not a valid image format."


class BaseVisionAdapter:
    def analyze_crop_health(self, image: Image.Image, crop_type: str, farmer_notes: str) -> dict:
        raise NotImplementedError


class GeminiVisionAdapter(BaseVisionAdapter):
    """
    Multimodal AI Vision Adapter powered by official Google GenAI SDK.
    """
    def __init__(self, api_key: str, model_name: str = None):
        self.api_key = api_key
        self.model_name = model_name or config.GEMINI_MODEL

    def analyze_crop_health(self, image: Image.Image, crop_type: str, farmer_notes: str) -> dict:
        prompt = f"""
You are an expert agronomic plant pathologist analyzing a crop leaf image.
Target Crop Type: {crop_type}
Farmer's Observed Notes: "{farmer_notes or 'No specific notes provided.'}"

Task:
Analyze the image for visible signs of plant disease, pest damage, nutrient deficiency, or environmental stress.

IMPORTANT AGRO-SAFETY CONSTRAINTS:
1. Frame diagnoses as POSSIBILITES/SUSPECTED issues, never 100% guaranteed facts.
2. Rate evidence strength as "High", "Medium", or "Low" based on visual clarity and symptom alignment. Do NOT invent fake numerical percentages.
3. NEVER prescribe chemical dosages, pesticide brand recipes, or unsafe chemical mixing instructions.

Return strictly a raw JSON object with this structure (no markdown formatting outside JSON):
{{
  "suspected_issues": [
    {{
      "issue_name": "Possible Early Blight (Alternaria solani)",
      "evidence_strength": "High",
      "summary": "Concentric dark brown leaf spots with chlorotic yellow halos observed on leaf margins."
    }}
  ],
  "visual_evidence": [
    "Concentric rings on affected leaf surface",
    "Yellowing chlorosis along lower leaf edges"
  ],
  "textual_symptom_match": [
    "Farmer notes confirm onset following warm humid period"
  ],
  "is_conclusive": true,
  "confidence_explanation": "Visual symptoms match classic Alternaria solani patterns for Tomato."
}}
"""
        try:
            client = genai.Client(api_key=self.api_key)
            response = client.models.generate_content(
                model=self.model_name,
                contents=[prompt, image],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json"
                )
            )
            data = json.loads(response.text)
            return {
                "success": True,
                "data": data,
                "provider": f"GenAI-SDK-{self.model_name}"
            }
        except Exception as e:
            err_str = str(e)
            if self.api_key and self.api_key in err_str:
                err_str = err_str.replace(self.api_key, "[REDACTED_KEY]")
            logger.error(f"Gemini Vision SDK call failed ({type(e).__name__}): {err_str}")
            return {
                "success": False,
                "error": f"[{type(e).__name__}] {err_str}"
            }


def analyze_crop_image(image_bytes: bytes, crop_type: str, farmer_notes: str) -> dict:
    """
    Main vision service entry point. Preprocesses image and invokes AI vision adapter.
    """
    image, error = preprocess_image(image_bytes)
    if error:
        return {
            "success": False,
            "error_type": "INVALID_IMAGE",
            "message": error
        }

    if config.MOCK_MODE or not config.GEMINI_API_KEY:
        logger.info("Using MOCK_MODE vision service fallback.")
        return {
            "success": True,
            "is_mock": True,
            "provider": "AgriPulse-Mock-Vision",
            "data": {
                "suspected_issues": [
                    {
                        "issue_name": f"Suspected Early Blight / Alternaria on {crop_type}",
                        "evidence_strength": "Medium",
                        "summary": "Target-shaped dark lesions with chlorotic yellow halos identified on lower leaf canopy."
                    }
                ],
                "visual_evidence": [
                    "Dark brown concentric leaf spots observed",
                    "Chlorotic yellowing along leaf margins"
                ],
                "textual_symptom_match": [
                    f"Reported symptoms match typical fungal leaf spot progression for {crop_type}."
                ],
                "is_conclusive": True,
                "confidence_explanation": "Demo fallback analysis: Visual markers align with fungal leaf spot patterns."
            }
        }

    adapter = GeminiVisionAdapter(config.GEMINI_API_KEY, config.GEMINI_MODEL)
    result = adapter.analyze_crop_health(image, crop_type, farmer_notes)
    if result.get("success"):
        return {
            "success": True,
            "is_mock": False,
            "provider": result.get("provider"),
            "data": result.get("data")
        }
    else:
        return {
            "success": False,
            "error_type": "AI_UNAVAILABLE",
            "message": "AI Vision service is currently unavailable. Please check API key configuration.",
            "details": result.get("error")
        }
