/**
 * AgriPulse Main Controller — Master Build
 * Handles Centralized I18N Multilingual Localization (EN, TE, HI), Single Source of Truth ActiveLocationState,
 * SPA Navigation, Dashboard Metrics, My Crops Manager, Analysis History, AgriPulse Assistant, Guided Demo Mode, & Settings.
 */

// Global Single Source of Truth for Active Location & Weather State
const ActiveLocationState = (function () {
  let state = {
    latitude: null,
    longitude: null,
    city: null,
    district: null,
    state: null,
    country: null,
    display_name: null,
    source: "device", // "device" | "demo" | "manual"
    weather: null
  };

  function init() {
    try {
      const savedLoc = localStorage.getItem("agripulse_active_location");
      const savedWea = localStorage.getItem("agripulse_active_weather");
      if (savedLoc) {
        const parsed = JSON.parse(savedLoc);
        if (parsed && parsed.latitude && parsed.longitude) {
          state = parsed;
        }
      }
      if (savedWea) {
        state.weather = JSON.parse(savedWea);
      }
    } catch (e) {
      console.warn("ActiveLocationState init error:", e);
    }
  }

  function updateLocation(lat, lon, sourceName = "device", customDisplayName = null) {
    if (!lat || !lon) return;
    state.latitude = parseFloat(lat);
    state.longitude = parseFloat(lon);
    state.source = sourceName;
    if (customDisplayName) state.display_name = customDisplayName;

    localStorage.setItem("agripulse_active_location", JSON.stringify(state));
    fetchLocationAndWeather(lat, lon, sourceName);
  }

  function updateFromBackendResponse(data) {
    if (!data) return;
    if (data.location) {
      state.latitude = data.location.latitude;
      state.longitude = data.location.longitude;
      state.city = data.location.city || state.city;
      state.state = data.location.state || state.state;
      state.country = data.location.country || state.country;
      state.display_name = data.location.display_name || state.display_name;
    }
    if (data.weather_summary) {
      state.weather = data.weather_summary;
      localStorage.setItem("agripulse_active_weather", JSON.stringify(state.weather));
    }
    localStorage.setItem("agripulse_active_location", JSON.stringify(state));
    updateAllLocationViews();
  }

  function fetchLocationAndWeather(lat, lon, sourceName) {
    // Reverse Geocoding via Nominatim
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
    fetch(nomUrl)
      .then(res => res.json())
      .then(data => {
        if (data && data.address) {
          state.city = data.address.city || data.address.town || data.address.village || data.address.county || "";
          state.district = data.address.state_district || data.address.county || "";
          state.state = data.address.state || "";
          state.country = data.address.country || "";
          const parts = [state.city, state.district, state.state, state.country].filter(Boolean);
          state.display_name = parts.length > 0 ? parts.join(", ") : `${lat}°N, ${lon}°E`;
        } else {
          state.display_name = `${lat}°N, ${lon}°E`;
        }
        localStorage.setItem("agripulse_active_location", JSON.stringify(state));
        updateAllLocationViews();
      })
      .catch(() => {
        if (!state.display_name) state.display_name = `${lat}°N, ${lon}°E`;
        updateAllLocationViews();
      });

    // Open-Meteo Weather Forecast
    const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,rain&daily=temperature_2m_max,temperature_2m_min,rain_sum,precipitation_probability_max&timezone=auto`;
    fetch(omUrl)
      .then(res => res.json())
      .then(data => {
        if (data && data.current) {
          const cur = data.current;
          const daily = data.daily || {};
          const rain48h = (daily.rain_sum && daily.rain_sum.length > 1) 
            ? parseFloat((daily.rain_sum[0] + daily.rain_sum[1]).toFixed(1)) 
            : parseFloat(cur.rain || 0);

          let riskFactor = "Normal Field Microclimate";
          if (cur.relative_humidity_2m > 75 && cur.temperature_2m > 20) {
            riskFactor = "High Humidity Fungal Vector (>75% RH)";
          } else if (rain48h > 10) {
            riskFactor = "Significant Precipitation Threat";
          }

          state.weather = {
            temperature_c: cur.temperature_2m,
            humidity_pct: cur.relative_humidity_2m,
            wind_speed_kmh: cur.wind_speed_10m,
            rain_forecast_48h_mm: rain48h,
            risk_factor: riskFactor,
            daily: daily,
            is_available: true
          };
          localStorage.setItem("agripulse_active_weather", JSON.stringify(state.weather));
          updateAllLocationViews();
        }
      })
      .catch(() => {});
  }

  function getState() { return state; }

  return {
    init: init,
    updateLocation: updateLocation,
    updateFromBackendResponse: updateFromBackendResponse,
    getState: getState
  };
})();

// Centralized Multilingual Dictionary (120+ Keys)
const I18N = {
  en: {
    sub_title: "Field-to-Agronomic Guidance Bridge",
    btn_demo: "🚀 Live Demo",
    ai_checking: "Checking AI Engine...",
    status_connecting: "Connecting...",
    nav_dash: "Dashboard",
    nav_assess: "Assessment",
    nav_hist: "History",
    nav_weather: "Weather",
    nav_risk: "Crop Risk",
    nav_crops: "My Crops",
    nav_assistant: "Assistant",
    nav_expert: "Expert Help",
    nav_res: "Resources",
    nav_about: "About",
    nav_settings: "Settings",

    // Hero Section
    hero_badge: "AI FIELD INTELLIGENCE",
    hero_title_1: "SEE THE FIELD.",
    hero_title_2: "UNDERSTAND THE RISK.",
    hero_title_3: "ACT AT THE RIGHT TIME.",
    hero_subtitle: "AgriPulse combines crop vision, field observations and weather intelligence to turn real-world field evidence into an actionable decision window.",
    btn_submit: "Generate Field Intelligence",
    network_header: "LIVING FIELD SCANNER NETWORK",
    node_visual: "VISUAL VISION",
    node_context: "FIELD CONTEXT",
    node_weather: "WEATHER VECTOR",
    node_location: "GPS LOCATION",
    tag_visual_evidence: "VISUAL EVIDENCE DETECTED",
    lbl_destination_directive: "DESTINATION DIRECTIVE",
    title_field_intel: "⚡ FIELD INTELLIGENCE",
    badge_act_window: "🟢 ACTION WINDOW",
    sub_field_active: "Field Management Active",

    pipe_crop: "CROP",
    pipe_ai: "AI VISION",
    pipe_weather: "WEATHER",
    pipe_evidence: "EVIDENCE",
    pipe_action: "ACTION",

    // Assessment Form & Options
    form_badge: "MULTIMODAL FIELD SCANNER",
    form_title: "FIELD SCAN",
    form_sub: "Upload a leaf or crop image, specify crop context, and detect microclimate coordinates.",
    preset_label: "⚡ DEMO SCENARIO PRESETS:",
    preset_tomato: "🍅 Tomato Early Blight",
    preset_rice: "🌾 Rice Humidity Risk",
    preset_chilli: "🌶️ Expert Review Sample",

    lbl_crop: "Target Crop Type",
    opt_select_crop: "-- Select Target Crop --",
    opt_crop_tomato: "Tomato",
    opt_crop_potato: "Potato",
    opt_crop_rice: "Rice",
    opt_crop_wheat: "Wheat",
    opt_crop_maize: "Corn / Maize",
    opt_crop_cotton: "Cotton",
    opt_crop_soybean: "Soybean",
    opt_crop_apple: "Apple",
    opt_crop_custom: "Other / Custom Crop...",
    ph_custom_crop: "Type custom crop name (e.g. Groundnut)...",

    lbl_photo: "Diseased Leaf / Crop Photo",
    dz_drag: "Drag & Drop",
    dz_text: "leaf photo here or",
    dz_browse: "browse files",
    dz_hint: "Supports JPG, PNG, WEBP (Max 10MB)",
    btn_replace: "📷 Replace Photo",
    btn_remove: "✕ Remove",

    lbl_location: "Field Location Coordinates",
    btn_gps: "Detect GPS Location",
    status_gps_auto: "Coordinates auto-fetch live microclimate weather",
    lbl_lat: "Latitude (°N/S)",
    ph_lat: "e.g. 16.5062",
    lbl_lon: "Longitude (°E/W)",
    ph_lon: "e.g. 80.6480",

    lbl_notes: "Farmer's Unstructured Description",
    ph_farmer_notes: "Describe observed symptoms, onset timing, affected plant parts, or recent field weather (e.g. 'Yellow spots appeared 2 days ago on lower leaves after heavy morning dew')...",

    // Loading Pipeline
    title_pipeline: "FIELD INTELLIGENCE PROCESSING",
    sub_pipeline: "Analyzing leaf patterns...",
    pstep_1: "VISUAL SCAN",
    pstep_2: "SYMPTOM ANALYSIS",
    pstep_3: "FARMER CONTEXT",
    pstep_4: "WEATHER FUSION",
    pstep_5: "EVIDENCE REASONING",
    pstep_6: "ACTION WINDOW",

    pmsg_0: "01 VISUAL SCAN — Scanning leaf surface patterns...",
    pmsg_1: "02 SYMPTOM ANALYSIS — Examining lesion characteristics...",
    pmsg_2: "03 FARMER CONTEXT — Fusing field observations...",
    pmsg_3: "04 WEATHER FUSION — Reading Open-Meteo microclimate...",
    pmsg_4: "05 EVIDENCE REASONING — Synthesizing multi-modal matrix...",
    pmsg_5: "06 ACTION WINDOW — Calculating field decision directive...",
    pmsg_ready: "FIELD INTELLIGENCE READY",

    // Dashboard
    badge_dash_cmd: "FIELD COMMAND CENTER",
    src_live_gps: "🟢 Live Device Location",
    src_demo_loc: "🟣 Demo Scenario Location",
    title_dash_cmd: "📊 AgriPulse Command Center",
    sub_dash_cmd: "Real-time agricultural decision intelligence & microclimate vectors.",
    lbl_mission_directive: "MISSION CONTROL ACTION WINDOW DIRECTIVE",
    title_act_window: "ACT / ACTION WINDOW",
    directive_act_default: "Execute foliar inspection or protection before forecasted rainfall.",

    lbl_m_health: "Estimated Crop Health",
    sub_optimal_field: "Optimal Field State",
    lbl_m_risk: "Disease Risk Index",
    risk_moderate: "Moderate",
    sub_humidity_vector: "Relative Humidity Vector Active",
    lbl_m_microclimate: "Live Microclimate",
    lbl_m_next_window: "Next Action Window",
    val_inspect_canopy: "Inspect Lower Canopy",
    sub_target_window: "Target Window: Next 12–18 Hours",

    title_smart_alerts: "💡 Smart Field Alerts",
    alert_weather_title: "Microclimate Weather Alert",
    alert_weather_text: "Select or detect a location to load real-time Open-Meteo forecasts.",
    title_recent_scans: "🕒 Recent Field Scans",
    btn_new_scan: "➕ New Field Scan",
    no_recent_scans: "No recent field scans in session. Click \"New Field Scan\" to run visual analysis.",

    // Diagnostic Results Report
    badge_live_gemini: "⚡ Live Gemini 3.6 Flash",
    badge_coords: "📍 Field Coordinates",
    title_report: "Agronomic Field Intelligence Report",
    sub_report: "Analysis generated based on multi-modal evidence fusion.",
    btn_print: "🖨️ Print Advisory",
    btn_share: "📤 Share",
    btn_new_assessment: "➕ New Assessment",
    lbl_directive: "FIELD DECISION DIRECTIVE",
    title_suspected_issues: "🔍 Suspected Agronomic Issues",
    title_weather_vector: "🌦️ Microclimate & Weather Vector",
    title_evidence_matrix: "🧩 Multi-Modal Evidence & Reasoning Matrix",
    ev_visual: "Visual Symptoms (Gemini Vision)",
    ev_context: "Farmer Context",
    ev_env: "Microclimate Factors",
    title_actions: "⏳ Recommended Field-Level Actions",
    lbl_target_window: "Target Window:",
    title_disclaimers: "⚠️ Agronomic Safety Disclaimers",
    title_error: "Service Exception",
    msg_error: "An unexpected error occurred while processing field intelligence.",
    btn_try_again: "Try Again",

    // Other Tabs
    lbl_recent_session: "🕒 Recent Session Assessments:",
    title_history: "📚 Field Intelligence Timeline",
    sub_history: "Chronological record of multi-modal field assessments and Action Window directives.",
    no_history: "No assessment history recorded yet. Run a field assessment to view past advisories.",

    title_weather_page: "🌦️ Microclimate Intelligence Engine",
    sub_weather_page: "Live Open-Meteo microclimate monitoring & 3-day agronomic rainfall forecast.",
    title_active_location: "📍 Active Field Location",
    loc_not_detected: "Location Not Detected — Click \"Detect GPS Location\"",
    sub_weather_matrix: "Live weather vectors automatically feed into the Action Window decision matrix.",
    title_current_conditions: "🌡️ Current Microclimate Conditions",
    title_3day_forecast: "📅 3-Day Agronomic Forecast Timeline",
    day_today: "Today",
    fetching_forecast: "Fetching Forecast...",

    title_risk_page: "⚠️ Field Risk Map & Threat Radar",
    sub_risk_page: "Real-time disease & environmental threat estimates derived from active microclimate vectors.",
    title_risk_radar: "📡 Segmented Field Risk Radar",
    risk_fungal_title: "🍄 Fungal Disease Threat",
    risk_high: "HIGH RISK",
    risk_fungal_sub: "High relative humidity (>75% RH) creates optimal spore germination conditions for leaf spot pathogens.",
    risk_pest_title: "🐛 Pest Activity Risk",
    risk_pest_sub: "Warm canopy temperatures favor sucking pest populations (thrips/aphids).",
    risk_water_title: "💧 Water & Washout Stress",
    risk_low: "LOW RISK",
    risk_water_sub: "Rainfall forecast monitored against chemical washout thresholds.",

    title_crops_page: "🌱 Farm Field Map & Crops Manager",
    sub_crops_page: "Track registered field plots, growth stages, and health indices.",
    btn_add_crop: "➕ Add Crop Plot",

    title_assistant_page: "🤖 Agri Intelligence Core Assistant",
    sub_assistant_page: "Farmer-friendly conversational assistant for crop symptoms & weather timing.",
    orb_active: "AGRI INTELLIGENCE CORE ACTIVE",
    chat_welcome: "Hello! I am your AgriPulse Assistant. Ask me any field question or tap a glowing quick-action topic below.",
    chip_diagnose: "🌱 Diagnose my crop",
    chip_rain: "🌧 Check upcoming rain",
    chip_inspect: "🔎 What should I inspect?",
    chip_action_window: "📅 Find the best action window",
    ph_chat_input: "Type your farming or crop question...",
    btn_send: "Send ⚡",

    title_expert_page: "👨‍🌾 Agronomist Extension Review",
    sub_expert_page: "When symptoms are non-specific, submit your field details for extension officer review.",
    lbl_farmer_name: "Farmer Name",
    ph_expert_name: "e.g. Ramesh Kumar",
    lbl_expert_loc: "Location / Village",
    ph_expert_loc: "e.g. Haveli, District Extension",
    lbl_expert_crop: "Target Crop",
    ph_expert_crop: "e.g. Tomato",
    lbl_expert_desc: "Problem Description",
    ph_expert_desc: "Detail observed symptoms and field history...",
    btn_submit_expert: "Submit Expert Review Request 👨‍🌾",

    title_res_page: "📖 Agricultural Knowledge Hub",
    sub_res_page: "Field inspection best practices, disease prevention, and weather safety guidance.",
    title_prevention_rules: "🍃 Disease Prevention Principles",
    rule_row_spacing: "Ensure proper row spacing to maximize canopy ventilation and sunlight penetration.",
    rule_drip_irrigation: "Use drip or furrow irrigation to avoid extending leaf wetness duration.",
    rule_pruning: "Sanitize pruning shears with alcohol between rows to avoid mechanical transmission.",
    title_weather_rules: "🌦️ Weather-Aware Application Rules",
    rule_rain_washout: "Never apply foliar sprays within 6 hours of expected rain (washout threat).",
    rule_wind_drift: "Suspend spraying when wind velocity exceeds 15–20 km/h to prevent spray drift.",
    rule_post_rain: "Inspect lower canopy leaves 24 hours after heavy rain for early lesion onset.",

    about_desc: "An AI-powered real-time bridge connecting raw field observations, crop photos, farmer location, live weather forecasts, and unstructured notes to actionable field intelligence.",
    about_footer: "Built for Farmers, Agronomists & Field Decision Making • Powered by Flask, Open-Meteo & Gemini 3.6 Flash",

    title_settings_page: "⚙️ System Control Center",
    sub_settings_page: "Preferences, theme, language, and prototype toggles.",
    lbl_default_lang: "Default Interface Language",
    lbl_theme_mode: "Theme Mode",
    btn_toggle_theme: "Toggle Theme Mode 🌙",

    demo_badge: "🚀 2-MINUTE JUDGE DEMO",
    demo_step1_title: "Step 1: Select Demo Scenario",
    demo_step1_desc: "Choose a pre-configured crop threat scenario to execute a live multimodal AI analysis pass.",
    btn_run_scenario: "Run Scenario ⚡",
    btn_next_step: "Next Step →",
    footer_sub: "Built for Farmers, Agronomists & Field Decision Making"
  },
  te: {
    sub_title: "పంట క్షేత్ర మార్గదర్శక వేదిక",
    btn_demo: "🚀 లైవ్ డెమో",
    ai_checking: "AI ఇంజిన్ తనిఖీ చేస్తోంది...",
    status_connecting: "కనెక్ట్ అవుతోంది...",
    nav_dash: "డాష్‌బోర్డ్",
    nav_assess: "అంచనా",
    nav_hist: "చరిత్ర",
    nav_weather: "వాతావరణం",
    nav_risk: "పంట ప్రమాదం",
    nav_crops: "నా పంటలు",
    nav_assistant: "సహాయకుడు",
    nav_expert: "నిపుణుల సహాయం",
    nav_res: "వనరులు",
    nav_about: "గురించి",
    nav_settings: "సెట్టింగులు",

    // Hero Section
    hero_badge: "AI క్షేత్ర ఇంటెలిజెన్స్",
    hero_title_1: "క్షేత్రాన్ని చూడండి.",
    hero_title_2: "ప్రమాదాన్ని అర్థం చేసుకోండి.",
    hero_title_3: "సరియైన సమయంలో స్పందించండి.",
    hero_subtitle: "అగ్రిపల్స్ పంట దృష్టి, క్షేత్ర గమనింపులు మరియు లైవ్ వాతావరణాన్ని అనుసంధానించి కార్యాచరణ నిర్ణయం అందిస్తుంది.",
    btn_submit: "ఫీల్డ్ ఇంటెలిజెన్స్ తయారు చేయండి",
    network_header: "లైవ్ ఫీల్డ్ స్కేనర్ నెట్‌వర్క్",
    node_visual: "దృష్టి విశ్లేషణ",
    node_context: "క్షేత్ర వివరం",
    node_weather: "వాతావరణం",
    node_location: "GPS స్థానం",
    tag_visual_evidence: "దృశ్య ఆధారాలు గుర్తించబడ్డాయి",
    lbl_destination_directive: "గమ్యస్థాన నిర్దేశం",
    title_field_intel: "⚡ ఫీల్డ్ ఇంటెలిజెన్స్",
    badge_act_window: "🟢 యాక్షన్ విండో",
    sub_field_active: "క్షేత్ర నిర్వహణ క్రియాశీలంలో ఉంది",

    pipe_crop: "పంట",
    pipe_ai: "AI విజన్",
    pipe_weather: "వాతావరణం",
    pipe_evidence: "ఆధారం",
    pipe_action: "చర్య",

    // Assessment Form & Options
    form_badge: "మల్టీమోడల్ ఫీల్డ్ స్కేనర్",
    form_title: "ఫీల్డ్ స్కాన్",
    form_sub: "ఆకు ఫోటో అప్‌లోడ్ చేయండి, పంటను ఎంచుకోండి మరియు వాతావరణ స్థానాన్ని గుర్తించండి.",
    preset_label: "⚡ డెమో దృశ్య నమూనాలు:",
    preset_tomato: "🍅 టమాటా ఆకు మచ్చల వ్యాధి",
    preset_rice: "🌾 వరి తేమ ముప్పు",
    preset_chilli: "🌶️ మిరప నిపుణుల సమీక్ష",

    lbl_crop: "లక్ష్య పంట రకం",
    opt_select_crop: "-- పంటను ఎంచుకోండి --",
    opt_crop_tomato: "టమాటా (Tomato)",
    opt_crop_potato: "బంగాళాదుంప (Potato)",
    opt_crop_rice: "వరి (Rice)",
    opt_crop_wheat: "గోధుమ (Wheat)",
    opt_crop_maize: "మొక్కజొన్న (Maize)",
    opt_crop_cotton: "పత్తి (Cotton)",
    opt_crop_soybean: "సోయాబీన్ (Soybean)",
    opt_crop_apple: "ఆపిల్ (Apple)",
    opt_crop_custom: "ఇతర / అనుకూల పంట...",
    ph_custom_crop: "పంట పేరును టైప్ చేయండి (ఉదా: వేరుశనగ)...",

    lbl_photo: "వ్యాధిగ్రస్తుడైన ఆకు ఫోటో",
    dz_drag: "డ్రాగ్ & డ్రాప్",
    dz_text: "చేయండి లేదా",
    dz_browse: "ఫైళ్ళను ఎంచుకోండి",
    dz_hint: "JPG, PNG, WEBP మద్దతు (గరిష్టంగా 10MB)",
    btn_replace: "📷 ఫోటో మార్చండి",
    btn_remove: "✕ తొలగించు",

    lbl_location: "క్షేత్ర స్థాన అక్షాంశాలు",
    btn_gps: "GPS స్థానాన్ని గుర్తించండి",
    status_gps_auto: "స్థానం ప్రత్యక్ష వాతావరణాన్ని పొందుతుంది",
    lbl_lat: "అక్షాంశం (Latitude)",
    ph_lat: "ఉదా: 16.5062",
    lbl_lon: "రేఖాంశం (Longitude)",
    ph_lon: "ఉదా: 80.6480",

    lbl_notes: "రైతు వివరణాత్మక గమనింపులు",
    ph_farmer_notes: "గుర్తించిన లక్షణాలు మరియు ఇటీవలి వాతావరణాన్ని నివేదించండి...",

    // Loading Pipeline
    title_pipeline: "ఫీల్డ్ ఇంటెలిజెన్స్ ప్రాసెసింగ్",
    sub_pipeline: "ఆకు నమూనాలను విశ్లేషిస్తోంది...",
    pstep_1: "దృశ్య స్కాన్",
    pstep_2: "లక్షణ విశ్లేషణ",
    pstep_3: "రైతు సందర్భం",
    pstep_4: "వాతావరణ కలయిక",
    pstep_5: "ఆధారాల తర్కం",
    pstep_6: "యాక్షన్ విండో",

    pmsg_0: "01 దృశ్య స్కాన్ — ఆకు ఉపరితల నమూనాలను స్కాన్ చేస్తోంది...",
    pmsg_1: "02 లక్షణ విశ్లేషణ — వ్యాధి లక్షణాలను పరిశీలిస్తోంది...",
    pmsg_2: "03 రైతు సందర్భం — రైతు గమనింపులను విలీనం చేస్తోంది...",
    pmsg_3: "04 వాతావరణ కలయిక — లైవ్ వాతావరణాన్ని చదువుతోంది...",
    pmsg_4: "05 ఆధారాల తర్కం — మల్టీమోడల్ ఆధారాలను సేకరిస్తోంది...",
    pmsg_5: "06 యాక్షన్ విండో — క్షేత్ర నిర్ణయాన్ని లెక్కిస్తోంది...",
    pmsg_ready: "ఫీల్డ్ ఇంటెలిజెన్స్ సిద్ధంగా ఉంది",

    // Dashboard
    badge_dash_cmd: "ఫీల్డ్ కమాండ్ సెంటర్",
    src_live_gps: "🟢 లైవ్ పరికరం స్థానం",
    src_demo_loc: "🟣 డెమో దృశ్య స్థానం",
    title_dash_cmd: "📊 అగ్రిపల్స్ కమాండ్ సెంటర్",
    sub_dash_cmd: "నిజసమయ వ్యవసాయ నిర్ణయాలు మరియు వాతావరణ సూచికలు.",
    lbl_mission_directive: "మిషన్ కంట్రోల్ యాక్షన్ విండో నిర్దేశం",
    title_act_window: "చర్య / యాక్షన్ విండో",
    directive_act_default: "వర్షపాతానికి ముందే ఆకుల సంరక్షణ చర్యలు చేపట్టండి.",

    lbl_m_health: "అంచనా వేసిన పంట ఆరోగ్యం",
    sub_optimal_field: "అనుకూల క్షేత్ర స్థితి",
    lbl_m_risk: "వ్యాధి ప్రమాద సూచిక",
    risk_moderate: "మధ్యస్థం",
    sub_humidity_vector: "అధిక తేమ ప్రభావం ఉనికిలో ఉంది",
    lbl_m_microclimate: "లైవ్ వాతావరణం",
    lbl_m_next_window: "తదుపరి యాక్షన్ విండో",
    val_inspect_canopy: "దిగువ ఆకులను తనిఖీ చేయండి",
    sub_target_window: "లక్ష్య సమయం: తదుపరి 12-18 గంటలు",

    title_smart_alerts: "💡 స్మార్ట్ ఫీల్డ్ హెచ్చరికలు",
    alert_weather_title: "వాతావరణ హెచ్చరిక",
    alert_weather_text: "లైవ్ వాతావరణం పొందడానికి స్థానాన్ని ఎంచుకోండి.",
    title_recent_scans: "🕒 ఇటీవలి క్షేత్ర స్కాన్లు",
    btn_new_scan: "➕ కొత్త ఫీల్డ్ స్కాన్",
    no_recent_scans: "ఇటీవలి స్కాన్లు లేవు. విశ్లేషణ కోసం 'కొత్త ఫీల్డ్ స్కాన్' క్లిక్ చేయండి.",

    // Diagnostic Results Report
    badge_live_gemini: "⚡ లైవ్ Gemini 3.6 Flash",
    badge_coords: "📍 ఫీల్డ్ అక్షాంశాలు",
    title_report: "వ్యవసాయ ఫీల్డ్ ఇంటెలిజెన్స్ నివేదిక",
    sub_report: "మల్టీమోడల్ ఆధారాల ఆధారంగా తయారు చేయబడిన విశ్లేషణ.",
    btn_print: "🖨️ ప్రింట్ చేయండి",
    btn_share: "📤 షేర్ చేయండి",
    btn_new_assessment: "➕ కొత్త అంచనా",
    lbl_directive: "క్షేత్ర నిర్ణయ నిర్దేశం",
    title_suspected_issues: "🔍 అనుమానిత పంట సమస్యలు",
    title_weather_vector: "🌦️ వాతావరణ సూచికలు",
    title_evidence_matrix: "🧩 ఆధారాలు మరియు తార్కిక విశ్లేషణ",
    ev_visual: "దృశ్య లక్షణాలు (Gemini Vision)",
    ev_context: "రైతు వివరాలు",
    ev_env: "వాతావరణ అంశాలు",
    title_actions: "⏳ సిఫార్సు చేసిన క్షేత్ర చర్యలు",
    lbl_target_window: "లక్ష్య సమయం:",
    title_disclaimers: "⚠️ వ్యవసాయ భద్రతా సమాచారం",
    title_error: "సేవా మినహాయింపు",
    msg_error: "విశ్లేషణ ప్రాసెస్ చేయడంలో ఊహించని పొరపాటు జరిగింది.",
    btn_try_again: "మళ్లీ ప్రయత్నించండి",

    // Other Tabs
    lbl_recent_session: "🕒 ఇటీవలి సెషన్ అంచనాలు:",
    title_history: "📚 ఫీల్డ్ ఇంటెలిజెన్స్ చరిత్ర",
    sub_history: "పూర్వపు క్షేత్ర అంచనాలు మరియు యాక్షన్ విండో రికార్డులు.",
    no_history: "చరిత్ర రికార్డులు లేవు. అంచనా వేయడానికి ఫీల్డ్ స్కాన్ ప్రారంభించండి.",

    title_weather_page: "🌦️ మైక్రోక్లైమేట్ ఇంటెలిజెన్స్ ఇంజిన్",
    sub_weather_page: "లైవ్ Open-Meteo వాతావరణం & 3 రోజుల వర్ష సూచన.",
    title_active_location: "📍 ప్రస్తుత క్షేత్ర స్థానం",
    loc_not_detected: "స్థానం గుర్తించబడలేదు — GPS స్థానాన్ని క్లిక్ చేయండి",
    sub_weather_matrix: "వాతావరణ సూచికలు యాక్షన్ విండో నిర్ణయానికి అనుసంధానించబడతాయి.",
    title_current_conditions: "🌡️ ప్రస్తుత వాతావరణ పరిస్థితులు",
    title_3day_forecast: "📅 3 రోజుల వాతావరణ అంచనా సమయక్రమం",
    day_today: "ఈరోజు",
    fetching_forecast: "వాతావరణం పొందుతోంది...",

    title_risk_page: "⚠️ క్షేత్ర ప్రమాద పటం & రాడార్",
    sub_risk_page: "ప్రస్తుత వాతావరణం ఆధారంగా వ్యాధి మరియు పర్యావరణ అంచనాలు.",
    title_risk_radar: "📡 క్షేత్ర ప్రమాద రాడార్",
    risk_fungal_title: "🍄 శిలీంద్ర వ్యాధి ముప్పు",
    risk_high: "అధిక ప్రమాదం",
    risk_fungal_sub: "అధిక తేమ (>75% RH) శిలీంద్ర బీజాలు పెరగడానికి అనుకూలం.",
    risk_pest_title: "🐛 పురుగుల వ్యాప్తి ప్రమాదం",
    risk_moderate: "మధ్యస్థ ప్రమాదం",
    risk_pest_sub: "వెచ్చని ఉష్ణోగ్రతలు రసం పీల్చే పురుగుల వృద్ధికి దోహదపడతాయి.",
    risk_water_title: "💧 నీటి ఒత్తిడి & కడిగివేత",
    risk_low: "తక్కువ ప్రమాదం",
    risk_water_sub: "వర్షపాతం మందుల కడిగివేత పరిమితులకు లోబడి ఉంది.",

    title_crops_page: "🌱 పంట క్షేత్రాల నిర్వహణ",
    sub_crops_page: "నమోదిత క్షేత్రాలు మరియు పెరుగుదల దశలను ట్రాక్ చేయండి.",
    btn_add_crop: "➕ కొత్త పంట ప్లాట్ జోడించు",

    title_assistant_page: "🤖 అగ్రి ఇంటెలిజెన్స్ సహాయకుడు",
    sub_assistant_page: "పంట లక్షణాలు మరియు వాతావరణ సమయాలపై సంభాషణ సహాయకుడు.",
    orb_active: "అగ్రి ఇంటెలిజెన్స్ కోర్ క్రియాశీలంలో ఉంది",
    chat_welcome: "నమస్కారం! నేను మీ అగ్రిపల్స్ సహాయకుడిని. వ్యవసాయ సందేహాలను అడగండి.",
    chip_diagnose: "🌱 నా పంటను నిర్ధారించు",
    chip_rain: "🌧 రాబోయే వర్షాన్ని తనిఖీ చేయి",
    chip_inspect: "🔎 నేను దేనిని తనిఖీ చేయాలి?",
    chip_action_window: "📅 ఉత్తమ యాక్షన్ విండో కనుగొను",
    ph_chat_input: "మీ వ్యవసాయ లేదా పంట ప్రశ్నను టైప్ చేయండి...",
    btn_send: "పంపు ⚡",

    title_expert_page: "👨‍🌾 వ్యవసాయ నిపుణుల సమీక్ష",
    sub_expert_page: "లక్షణాలు అస్పష్టంగా ఉంటే నిపుణుల సమీక్ష కోసం సమర్పించండి.",
    lbl_farmer_name: "రైతు పేరు",
    ph_expert_name: "ఉదా: రమేష్ కుమార్",
    lbl_expert_loc: "స్థలం / గ్రామం",
    ph_expert_loc: "ఉదా: హవేలి గ్రామం",
    lbl_expert_crop: "లక్ష్య పంట",
    ph_expert_crop: "ఉదా: టమాటా",
    lbl_expert_desc: "సమస్య వివరాలు",
    ph_expert_desc: "గుర్తించిన లక్షణాలు మరియు క్షేత్ర వివరాలను వ్రాయండి...",
    btn_submit_expert: "సమీక్ష కోసం సమర్పించండి 👨‍🌾",

    title_res_page: "📖 వ్యవసాయ విజ్ఞాన కేంద్రం",
    sub_res_page: "తనిఖీ పద్ధతులు, వ్యాధి నివారణ మరియు వాతావరణ భద్రత నిబంధనలు.",
    title_prevention_rules: "🍃 వ్యాధి నివారణ సూత్రాలు",
    rule_row_spacing: "గాలి వెలుతురు బాగా ప్రసరించడానికి సరైన వరుసల దూరం పాటించండి.",
    rule_drip_irrigation: "ఆకులపై తేమ ఎక్కువ సేపు ఉండకుండా బిందు సేద్యం ఉపయోగించండి.",
    rule_pruning: "వ్యాప్తిని నిరోధించడానికి కత్తిరింపు పరికరాలను శభ్రపరచండి.",
    title_weather_rules: "🌦️ వాతావరణ ఆధారిత పిచికారీ నిబంధనలు",
    rule_rain_washout: "వర్షానికి 6 గంటల ముందు పిచికారీ చేయవద్దు.",
    rule_wind_drift: "గాలి వేగం 15-20 కిమీ/గం దాటితే పిచికారీ నిలిపివేయండి.",
    rule_post_rain: "భారీ వర్షం తర్వాత 24 గంటలకు దిగువ ఆకులను తనిఖీ చేయండి.",

    about_desc: "రైతు గమనింపులు, పంట ఫోటోలు, స్థానం మరియు వాతావరణాన్ని అనుసంధానించే AI మార్గదర్శక వేదిక.",
    about_footer: "రైతులు మరియు అగ్రానమిస్టుల కోసం తయారు చేయబడింది • Powered by Flask, Open-Meteo & Gemini 3.6 Flash",

    title_settings_page: "⚙️ సిస్టమ్ సెట్టింగులు",
    sub_settings_page: "భాష, థీమ్ మరియు ప్రాధాన్యతలు.",
    lbl_default_lang: "డిఫాల్ట్ భాష",
    lbl_theme_mode: "థీమ్ మోడ్",
    btn_toggle_theme: "థీమ్ మార్చండి 🌙",

    demo_badge: "🚀 2 నిమిషాల న్యాయనిర్ణేతల డెమో",
    demo_step1_title: "దశ 1: డెమో నమూనాను ఎంచుకోండి",
    demo_step1_desc: "విశ్లేషణ కోసం ముందస్తు నమూనాను ఎంచుకోండి.",
    btn_run_scenario: "రన్ చేయండి ⚡",
    btn_next_step: "తదుపరి దశ →",
    footer_sub: "రైతులు మరియు అగ్రానమిస్టుల కోసం తయారు చేయబడింది"
  },
  hi: {
    sub_title: "ఫసల్ క్షేత్ర కృషి మార్గదర్శన్ ప్లాట్‌ఫామ్",
    btn_demo: "🚀 లైవ్ డెమో",
    ai_checking: "ఏఐ ఇంజిన్ జాంచ్ రహా హై...",
    status_connecting: "కనెక్ట్ హో రహా హై...",
    nav_dash: "డాష్‌బోర్డ్",
    nav_assess: "మూల్యాంకన్",
    nav_hist: "ఇతిహాస్",
    nav_weather: "మౌసం",
    nav_risk: "ఫసల్ జోఖిమ్",
    nav_crops: "మేరీ ఫసలేం",
    nav_assistant: "సహాయక్",
    nav_expert: "విశేషజ్ఞ సహాయతా",
    nav_res: "సన్సాధన్",
    nav_about: "హమారే బారే మేం",
    nav_settings: "సెంటింగ్స్",

    // Hero Section
    hero_badge: "ఏఐ ఫీల్డ్ ఇంటెలిజెన్స్",
    hero_title_1: "ఖేత్ కో దేఖేం।",
    hero_title_2: "జోఖిమ్ కో సమ్ఝేం।",
    hero_title_3: "సహీ సమయ్ పర్ కార్రవాయీ కరేం।",
    hero_subtitle: "ఎగ్రీపల్స్ ఫసల్ విజన్, ఖేత్ కే అవలోకన్ ఔర్ మోసమ్ ఇంటెలిజెన్స్ కో జోడ్కర్ సటీక్ కార్య యోజనా దేతా హై।",
    btn_submit: "ఫీల్డ్ ఇంటెలిజెన్స్ జెనరేట్ కరేం",
    network_header: "లైవ్ ఫీల్డ్ స్కేనర్ నెట్‌వర్క్",
    node_visual: "విజువల్ విజన్",
    node_context: "ఫీల్డ్ కాంటెక్స్ట్",
    node_weather: "మోసమ్ వేక్టర్",
    node_location: "జీపీఎస్ స్థాన్",
    tag_visual_evidence: "విజువల్ సాక్ష్య మిలా",
    lbl_destination_directive: "గంతవ్య నిర్దేశ్",
    title_field_intel: "⚡ ఫీల్డ్ ఇంటెలిజెన్స్",
    badge_act_window: "🟢 ఎక్షన్ విండో",
    sub_field_active: "ఫీల్డ్ మేనేజ్‌మెంట్ సక్రియ హై",

    pipe_crop: "ఫసల్",
    pipe_ai: "ఏఐ విజన్",
    pipe_weather: "మౌసమ్",
    pipe_evidence: "సాక్ష్య",
    pipe_action: "కార్రవాయీ",

    // Assessment Form & Options
    form_badge: "మల్టీమోడల్ ఫీల్డ్ స్కేనర్",
    form_title: "ఫీల్డ్ స్కాన్",
    form_sub: "పత్తీ కా ఫోటో అప్‌లోడ్ కరేం, ఫసల్ చునేం, ఔర్ స్థాన్ కా పతా లగాయేం।",
    preset_label: "⚡ డెమో పరిదృశ్య ప్రిసెట్:",
    preset_tomato: "🍅 టమాటర్ అర్లీ బ్లైట్",
    preset_rice: "🌾 ధాన్ నమీ జోఖిమ్",
    preset_chilli: "🌶️ మిర్చ విశేషజ్ఞ సమీక్షా",

    lbl_crop: "లక్ష్య ఫసల్ ప్ర కార్",
    opt_select_crop: "-- ఫసల్ కా చయన్ కరేం --",
    opt_crop_tomato: "టమాటర్ (Tomato)",
    opt_crop_potato: "ఆలూ (Potato)",
    opt_crop_rice: "చావల్ / ధాన్ (Rice)",
    opt_crop_wheat: "గేహూం (Wheat)",
    opt_crop_maize: "మక్కా (Maize)",
    opt_crop_cotton: "కపాస్ (Cotton)",
    opt_crop_soybean: "సోయాబీన్ (Soybean)",
    opt_crop_apple: "సేబ్ (Apple)",
    opt_crop_custom: "అన్య / కస్టమ్ ఫసల్...",
    ph_custom_crop: "ఫసల్ కా నామ్ టైప్ కరేం (జైసే మూంగ్ ఫలీ)...",

    lbl_photo: "రోగగ్రస్త్ పత్తీ కా ఫోటో",
    dz_drag: "డ్రాగ్ ఔర్ డ్రాప్",
    dz_text: "కరేం యా",
    dz_browse: "ఫైలేం చునేం",
    dz_hint: "JPG, PNG, WEBP సమర్థన్ (అధిక్తం 10MB)",
    btn_replace: "📷 ఫోటో బదలేం",
    btn_remove: "✕ హటాయేం",

    lbl_location: "ఖేత్ కి స్థితి ఔర్ నిర్దేశాంక్",
    btn_gps: "జీపీఎస్ స్థాన్ ఖోజేం",
    status_gps_auto: "స్థాన్ లైవ్ మోసమ్ ప్రాప్త్ కర్తా హై",
    lbl_lat: "అక్షాంశ్ (Latitude)",
    ph_lat: "జైసే: 16.5062",
    lbl_lon: "దేశాంతర్ (Longitude)",
    ph_lon: "జైసే: 80.6480",

    lbl_notes: "కిసాన్ కే అవలోకన్",
    ph_farmer_notes: "దెఖే గయే లక్షణ్, సమయ్ ఔర్ మోసమ్ కా వివరణ్ దేం...",

    // Loading Pipeline
    title_pipeline: "ఫీల్డ్ ఇంటెలిజెన్స్ ప్రాసెసింగ్",
    sub_pipeline: "పత్తీ కే ప్యాటర్న్ కా విశ్లేషణ్ కర్ రహా హై...",
    pstep_1: "విజువల్ స్కాన్",
    pstep_2: "లక్షణ విశ్లేషణ్",
    pstep_3: "కిసాన్ కాంటెక్స్ట్",
    pstep_4: "మోసమ్ విలీనీకరణ్",
    pstep_5: "సాక్ష్య తర్క్",
    pstep_6: "ఎక్షన్ విండో",

    pmsg_0: "01 విజువల్ స్కాన్ — పత్తీ కి సతహ్ కా స్కాన్ హో రహా హై...",
    pmsg_1: "02 లక్షణ విశ్లేషణ్ — రోగ్ కే లక్షణోం కి జాంచ్ హో రహీ హై...",
    pmsg_2: "03 కిసాన్ కాంటెక్స్ట్ — కిసాన్ కే వివరణ్ జోడే జా రహే హైం...",
    pmsg_3: "04 మోసమ్ విలీనీకరణ్ — లైవ్ మోసమ్ పఢా జా రహా హై...",
    pmsg_4: "05 సాక్ష్య తర్క్ — మల్టీమోడల్ సాక్ష్య కా విశ్లేషణ్...",
    pmsg_5: "06 ఎక్షన్ విండో — ఫీల్డ్ నిర్ణయ్ తయారు కియా జా రహా హై...",
    pmsg_ready: "ఫీల్డ్ ఇంటెలిజెన్స్ తయారు హై",

    // Dashboard
    badge_dash_cmd: "ఫీల్డ్ కమాండ్ సెంటర్",
    src_live_gps: "🟢 లైవ్ డివైస్ స్థాన్",
    src_demo_loc: "🟣 డెమో పరిదృశ్య స్థాన్",
    title_dash_cmd: "📊 ఎగ్రీపల్స్ కమాండ్ సెంటర్",
    sub_dash_cmd: "రాయల్ టైమ్ కృషి నిర్ణయ్ ఔర్ మోసమ్ వేక్టర్।",
    lbl_mission_directive: "మిషన్ కంట్రోల్ ఎక్షన్ విండో నిర్దేశ్",
    title_act_window: "ఎక్షన్ / ఎక్షన్ విండో",
    directive_act_default: "వర్షా సే పహలే ఫసల్ సురక్షా ఉపాయ్ కరేం।",

    lbl_m_health: "అనుమానిత్ ఫసల్ స్వాస్థ్య",
    sub_optimal_field: "ఉత్తమ్ ఫీల్డ్ స్థితి",
    lbl_m_risk: "రోగ జోఖిమ్ సూచకాంక్",
    risk_moderate: "మధ్యమ్",
    sub_humidity_vector: "అధిక్ నమీ కా ప్రభావ్ సక్రియ హై",
    lbl_m_microclimate: "లైవ్ మౌసమ్",
    lbl_m_next_window: "అగలా ఎక్షన్ విండో",
    val_inspect_canopy: "నిచలీ పత్తియోం కి జాంచ్ కరేం",
    sub_target_window: "లక్ష్య సమయ్: అగలే 12-18 ఘంటే",

    title_smart_alerts: "💡 స్మార్ట్ ఫీల్డ్ అలర్ట్",
    alert_weather_title: "మోసమ్ సూచనా అలర్ట్",
    alert_weather_text: "లైవ్ మోసమ్ కే లియే స్థాన్ ఖోజేం యా చునేం।",
    title_recent_scans: "🕒 హాల్ హీ కే ఫీల్డ్ స్కాన్",
    btn_new_scan: "➕ నయా ఫీల్డ్ స్కాన్",
    no_recent_scans: "కోఈ ఇటీవలి స్కాన్ నహీం। విశ్లేషణ్ కే లియే 'నయా ఫీల్డ్ స్కాన్' క్లిక్ కరేం।",

    // Diagnostic Results Report
    badge_live_gemini: "⚡ లైవ్ Gemini 3.6 Flash",
    badge_coords: "📍 ఫీల్డ్ నిర్దేశాంక్",
    title_report: "కృషి ఫీల్డ్ ఇంటెలిజెన్స్ రిపోర్ట్",
    sub_report: "మల్టీమోడల్ సాక్ష్యోం కే ఆధార్ పర్ తయారు విశ్లేషణ్।",
    btn_print: "🖨️ ప్రింట్ కరేం",
    btn_share: "📤 షేయర్ కరేం",
    btn_new_assessment: "➕ నయా మూల్యాంకన్",
    lbl_directive: "ఫీల్డ్ నిర్ణయ్ నిర్దేశ్",
    title_suspected_issues: "🔍 అనుమానిత్ ఫసల్ సమస్యాయేం",
    title_weather_vector: "🌦️ మోసమ్ వేక్టర్ ఔర్ అంగోం",
    title_evidence_matrix: "🧩 మల్టీమోడల్ సాక్ష్య మేట్రిక్స్",
    ev_visual: "విజువల్ లక్షణ్ (Gemini Vision)",
    ev_context: "కిసాన్ సందర్భ",
    ev_env: "మోసమ్ కారణక్",
    title_actions: "⏳ అనుశంసిత్ ఫీల్డ్ కార్రవాయియాం",
    lbl_target_window: "లక్ష్య సమయ్:",
    title_disclaimers: "⚠️ కృషి సురక్షా డిస్క్లేమర్",
    title_error: "సేవా అపవాద్",
    msg_error: "విశ్లేషణ్ ప్రాసెస్ కర్నే మేం త్రూటి హుఈ।",
    btn_try_again: "పునః ప్రయాస్ కరేం",

    // Other Tabs
    lbl_recent_session: "🕒 ఇటీవలి సెషన్ మూల్యాంకన్:",
    title_history: "📚 ఫీల్డ్ ఇంటెలిజెన్స్ ఇతిహాస్",
    sub_history: "పురానే మూల్యాంకనోం ఔర్ ఎక్షన్ విండో రిపోర్ట్ కా ఇతిహాస్।",
    no_history: "కోఈ ఇతిహాస్ రికార్డ్ నహీం। నయా మూల్యాంకన కరేం।",

    title_weather_page: "🌦️ మైక్రోక్లైమేట్ ఇంటెలిజెన్స్ ఇంజిన్",
    sub_weather_page: "లైవ్ Open-Meteo మోసమ్ నిగరానీ ఔర్ 3 దినోం కా పూర్వానుమాన్।",
    title_active_location: "📍 సక్రియ ఫీల్డ్ స్థాన్",
    loc_not_detected: "స్థాన్ నహీం మిలా — జీపీఎస్ స్థాన్ క్లిక్ కరేం",
    sub_weather_matrix: "మోసమ్ వేక్టర్ ఎక్షన్ విండో నిర్ణయ్ సే స్వచాలిత్ రూప్ సే జుడ్తే హైం।",
    title_current_conditions: "🌡️ వర్తమాన్ మోసమ్ స్థితియాం",
    title_3day_forecast: "📅 3 దినోం కా కృషి పూర్వానుమాన్ టైమ్‌లైన్",
    day_today: "ఆజ్",
    fetching_forecast: "పూర్వానుమాన్ లోడ్ హో రహా హై...",

    title_risk_page: "⚠️ ఫీల్డ్ జోఖిమ్ మ్యాప్ ఔర్ రాడార్",
    sub_risk_page: "వర్తమాన్ మోసమ్ కే ఆధార్ పర్ రోగ్ ఔర్ పర్యావరణీయ జోఖిమ్ కే అనుమాన్।",
    title_risk_radar: "📡 ఫీల్డ్ జోఖిమ్ రాడార్",
    risk_fungal_title: "🍄 పఫూందీ రోగ్ ఖతరా",
    risk_high: "ఉచ్ఛ జోఖిమ్",
    risk_fungal_sub: "అధిక్ నమీ (>75% RH) పఫూందీ కే అంకురణ్ కే లియే అనుకూల్ హై।",
    risk_pest_title: "🐛 కీట్ గతివిధి జోఖిమ్",
    risk_moderate: "మధ్యమ్ జోఖిమ్",
    risk_pest_sub: "గర్మ్ తాపమాన్ కీటోం కి ఆబాదీ కో బఢాతా హై।",
    risk_water_title: "💧 జల్ తనావ్ ఔర్ ధోనాలాగ్",
    risk_low: "కమ్ జోఖిమ్",
    risk_water_sub: "వర్షా పూర్వానుమాన్ రసాయన్ వాష్‌అవుట్ సీమా కే అన్దర్ హై।",

    title_crops_page: "🌱 మేరీ ఫసలేం ప్రబంధక్",
    sub_crops_page: "అపనే ఖేత్ ఔర్ ఫసల్ కే చరణోం కి నిగరానీ కరేం।",
    btn_add_crop: "➕ నయా ఫసల్ ప్లాట్ జోడేం",

    title_assistant_page: "🤖 ఏఐ ఫీల్డ్ సహాయక్",
    sub_assistant_page: "ఫసల్ కే లక్షణోం ఔర్ మోసమ్ కే లియే కిసాన్-అనుకూల్ ఏఐ సహాయక్।",
    orb_active: "ఏఐ ఫీల్డ్ ఇంటెలిజెన్స్ కోర్ సక్రియ హై",
    chat_welcome: "నమస్తే! మైం ఆపకా ఎగ్రీపల్స్ సహాయక్ హూం। కోఈ భీ సవాల్ పూఛేం।",
    chip_diagnose: "🌱 మేరీ ఫసల్ కా నిదాన్ కరేం",
    chip_rain: "🌧 ఆనే వాలీ వర్షా కి జాంచ్ కరేం",
    chip_inspect: "🔎 ముఝే క్యా దేఖనా చాహియే?",
    chip_action_window: "📅 సబ్సే అచ్ఛా ఎక్షన్ విండో ఖోజేం",
    ph_chat_input: "అపనా కృషి యా ఫసల్ కా ప్రశ్న టైప్ కరేం...",
    btn_send: "భేజేం ⚡",

    title_expert_page: "👨‍🌾 కృషి విశేషజ్ఞ సమీక్షా",
    sub_expert_page: "అస్పష్ట లక్షణోం కే లియే విస్తార్ అధికారీ సమీక్షా కే లియే భేజేం।",
    lbl_farmer_name: "కిసాన్ కా నామ్",
    ph_expert_name: "జైసే: రమేష్ కుమార్",
    lbl_expert_loc: "స్థాన్ / గాంవ్",
    ph_expert_loc: "జైసే: హవేలీ గాంవ్",
    lbl_expert_crop: "లక్ష్య ఫసల్",
    ph_expert_crop: "జైసే: టమాటర్",
    lbl_expert_desc: "సమస్య కా వివరణ్",
    ph_expert_desc: "దెఖే గయే లక్షణ్ ఔర్ ఖేత్ కా ఇతిహాస్ లిఖేం...",
    btn_submit_expert: "సమీక్షా కే లియే భేజేం 👨‍🌾",

    title_res_page: "📖 కృషి జ్ఞాన్ కేంద్ర",
    sub_res_page: "జాంచ్ కే నియమ్, రోగ్ రోకథామ్ ఔర్ మోసమ్ సురక్షా।",
    title_prevention_rules: "🍃 రోగ్ రోకథామ్ కే సిద్ధాంత్",
    rule_row_spacing: "హవా ఔర్ ధూప్ కే లియే లైన్ కే బీచ్ అనుకూల్ దూరీ రఖేం।",
    rule_drip_irrigation: "పత్తియోం పర్ నమీ బచేనే కే లియే డ్రిప్ సించాయీ కా ఉపయోగ కరేం।",
    rule_pruning: "కారకోం కో రోకనే కే లియే కటాయీ కే ఔజారోం కో సాఫ్ రఖేం।",
    title_weather_rules: "🌦️ మోసమ్ ఆధారిత చిడకావ్ కే నియమ్",
    rule_rain_washout: "వర్షా సే 6 ఘంటే పహలే చిడకావ్ న కరేం।",
    rule_wind_drift: "హవా కి గతి 15-20 కిమీ/ఘంటా సే అధిక్ హోనే పర్ చిడకావ్ రోకేం।",
    rule_post_rain: "తేజ్ బారిష్ కే 24 ఘంటే బాద్ నిచలీ పత్తియోం కి జాంచ్ కరేం।",

    about_desc: "కిసాన్ కే అవలోకనోం, ఫోటో, స్థాన్ ఔర్ మోసమ్ కో సటీక్ కృషి యోజనా సే జోడనే వాలా ఏఐ ప్లాట్‌ఫామ్।",
    about_footer: "కిసానోం ఔర్ అగ్రానమిస్టోం కే లియే నిర్మిత్ • Powered by Flask, Open-Meteo & Gemini 3.6 Flash",

    title_settings_page: "⚙️ సిస్టమ్ సెంటింగ్స్",
    sub_settings_page: "భాషా, థీమ్ ఔర్ ప్రాథమికతాయేం।",
    lbl_default_lang: "డిఫోల్ట్ ఇంటర్ఫేస్ భాషా",
    lbl_theme_mode: "థీమ్ మోడ్",
    btn_toggle_theme: "థీమ్ బదలేం 🌙",

    demo_badge: "🚀 2-మినిట్ జడ్జ్ డెమో",
    demo_step1_title: "స్టెప్ 1: డెమో నమూనా చునేం",
    demo_step1_desc: "విశ్లేషణ్ కే లియే నమూనా పరిదృశ్య చునేం।",
    btn_run_scenario: "రన్ కరేం ⚡",
    btn_next_step: "అగలా స్టెప్ →",
    footer_sub: "కిసానోం ఔర్ అగ్రానమిస్టోం కే లియే నిర్మిత్"
  }
};

function setLanguage(lang) {
  const currentLang = I18N[lang] ? lang : "en";
  localStorage.setItem("agripulse_lang", currentLang);

  const dict = I18N[currentLang] || I18N.en;

  // 1. Sync Select Elements
  const l1 = document.getElementById("langSelect");
  const l2 = document.getElementById("settingsLangSelect");
  if (l1) l1.value = currentLang;
  if (l2) l2.value = currentLang;

  // 2. Translate textContent / innerHTML
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (dict[key] !== undefined) {
      el.innerHTML = dict[key];
    }
  });

  // 3. Translate Input / Textarea Placeholders
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (dict[key] !== undefined) {
      el.setAttribute("placeholder", dict[key]);
    }
  });

  // 4. Update Dynamic Views
  updateAllLocationViews();
  renderDashboardMetrics();
  renderMyCropsGrid();
  renderFullHistoryPage();
}

function scrollToElementWithHeaderOffset(el) {
  if (!el) return;
  const header = document.querySelector(".app-header");
  const headerHeight = header ? header.offsetHeight : 70;
  const targetOffset = headerHeight + 28;
  const elementY = el.getBoundingClientRect().top + window.pageYOffset;
  window.scrollTo({
    top: Math.max(0, elementY - targetOffset),
    behavior: "smooth"
  });
}

function switchTab(tabId) {
  const tabs = document.querySelectorAll(".tab-content");
  const navLinks = document.querySelectorAll(".nav-link");

  tabs.forEach(t => t.classList.remove("active"));
  navLinks.forEach(n => n.classList.remove("active"));

  const targetTab = document.getElementById(`tab-${tabId}`);
  const targetNav = document.querySelector(`.nav-link[data-tab="${tabId}"]`);

  if (targetTab) targetTab.classList.add("active");
  if (targetNav) targetNav.classList.add("active");

  const nav = document.querySelector(".app-nav");
  if (nav) nav.classList.remove("mobile-nav-open");

  if (tabId === "history") renderFullHistoryPage();
  if (tabId === "crops") renderMyCropsGrid();
  if (tabId === "dashboard") renderDashboardMetrics();

  updateAllLocationViews();
}

document.addEventListener("DOMContentLoaded", function () {
  ActiveLocationState.init();
  InputForm.init();
  checkSystemHealth();
  initThemeToggle();
  initLanguageSelector();
  initNavigation();
  initMyCrops();
  initAssistant();
  initGuidedDemo();
  initExpertHelp();
  renderDashboardMetrics();
  updateAllLocationViews();

  // Restore saved language preference on load
  const savedLang = localStorage.getItem("agripulse_lang") || "en";
  setLanguage(savedLang);

  const form = document.getElementById("assessmentForm");
  const dismissErrorBtn = document.getElementById("dismissErrorBtn");
  const newAssessmentBtn = document.getElementById("newAssessmentBtn");

  if (form) form.addEventListener("submit", handleAssessmentSubmit);

  if (dismissErrorBtn) {
    dismissErrorBtn.addEventListener("click", function () {
      document.getElementById("errorCard").classList.add("hidden");
      switchTab("assessment");
      scrollToElementWithHeaderOffset(document.getElementById("formSection"));
    });
  }

  if (newAssessmentBtn) {
    newAssessmentBtn.addEventListener("click", function () {
      document.getElementById("resultsSection").classList.add("hidden");
      InputForm.clearImage();
      document.getElementById("farmerNotes").value = "";
      switchTab("assessment");
      scrollToElementWithHeaderOffset(document.getElementById("formSection"));
    });
  }
});

function checkSystemHealth() {
  const badge = document.getElementById("statusBadge");
  const aiBadge = document.getElementById("aiModeBadge");
  const aiBadgeText = document.getElementById("aiBadgeText");

  fetch("/api/health")
    .then(res => res.json())
    .then(data => {
      badge.className = "status-badge status-online";
      badge.querySelector(".badge-text").textContent = "System Online";

      if (data.mock_mode) {
        aiBadge.className = "ai-mode-badge status-mock";
        aiBadgeText.textContent = "Demo Fallback Active";
      } else {
        aiBadge.className = "ai-mode-badge";
        aiBadgeText.textContent = "Live Gemini 3.6 Flash";
      }
    })
    .catch(err => {
      badge.className = "status-badge status-error";
      badge.querySelector(".badge-text").textContent = "Backend Offline";
      if (aiBadgeText) aiBadgeText.textContent = "Connection Failure";
    });
}

function initNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");
  const mobileToggle = document.getElementById("mobileNavToggle");
  const nav = document.querySelector(".app-nav");

  navLinks.forEach(link => {
    link.addEventListener("click", function () {
      const tab = this.getAttribute("data-tab");
      switchTab(tab);
    });
  });

  if (mobileToggle && nav) {
    mobileToggle.addEventListener("click", function () {
      nav.classList.toggle("mobile-nav-open");
    });
  }
}

function initThemeToggle() {
  const toggleBtn = document.getElementById("themeToggle");
  const settingsBtn = document.getElementById("settingsThemeBtn");
  const html = document.documentElement;

  const savedTheme = localStorage.getItem("agripulse_theme") || "dark";
  html.setAttribute("data-theme", savedTheme);
  toggleBtn.querySelector(".icon").textContent = savedTheme === "dark" ? "🌙" : "☀️";

  function toggleTheme() {
    const current = html.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem("agripulse_theme", next);
    toggleBtn.querySelector(".icon").textContent = next === "dark" ? "🌙" : "☀️";
  }

  toggleBtn.addEventListener("click", toggleTheme);
  if (settingsBtn) settingsBtn.addEventListener("click", toggleTheme);
}

function initLanguageSelector() {
  const selects = [document.getElementById("langSelect"), document.getElementById("settingsLangSelect")];

  selects.forEach(select => {
    if (!select) return;
    select.addEventListener("change", function () {
      setLanguage(this.value);
    });
  });
}

function updateAllLocationViews() {
  const state = ActiveLocationState.getState();
  const weather = state.weather || {};
  const isDemo = state.source === "demo";
  const lang = localStorage.getItem("agripulse_lang") || "en";
  const dict = I18N[lang] || I18N.en;

  const badgeText = isDemo ? dict.src_demo_loc : dict.src_live_gps;
  const badgeClass = isDemo ? "engine-badge status-mock" : "engine-badge";

  // 1. Update Source Badges
  const weatherBadge = document.getElementById("weatherLocationSourceBadge");
  const dashBadge = document.getElementById("dashLocationSourceBadge");
  if (weatherBadge) { weatherBadge.textContent = badgeText; weatherBadge.className = badgeClass; }
  if (dashBadge) { dashBadge.textContent = badgeText; dashBadge.className = badgeClass; }

  // 2. Weather Tab (#tab-weather)
  const weatherCoords = document.getElementById("weatherPageCoords");
  const weatherMetrics = document.getElementById("weatherPageMetrics");
  const weatherWind = document.getElementById("weatherPageWind");
  const forecastGrid = document.getElementById("weatherForecastGrid");

  if (weatherCoords) {
    weatherCoords.textContent = state.display_name 
      ? `📍 ${state.display_name} (${state.latitude}°N, ${state.longitude}°E)`
      : dict.loc_not_detected;
  }

  if (weatherMetrics) {
    weatherMetrics.textContent = weather.temperature_c !== undefined 
      ? `${weather.temperature_c}°C | ${weather.humidity_pct}% RH`
      : `--°C | --% RH`;
  }

  if (weatherWind) {
    weatherWind.textContent = weather.wind_speed_kmh !== undefined 
      ? `Wind: ${weather.wind_speed_kmh} km/h | 48h Rain: ${weather.rain_forecast_48h_mm} mm`
      : `Wind: -- km/h | 48h Rain: -- mm`;
  }

  if (forecastGrid && weather.daily && weather.daily.time) {
    forecastGrid.innerHTML = "";
    weather.daily.time.slice(0, 3).forEach((t, idx) => {
      const maxT = weather.daily.temperature_2m_max[idx];
      const rain = weather.daily.rain_sum[idx];
      const prob = weather.daily.precipitation_probability_max ? weather.daily.precipitation_probability_max[idx] : 0;
      const dateName = idx === 0 ? dict.day_today : (idx === 1 ? "Tomorrow" : t);

      const card = document.createElement("div");
      card.className = "forecast-day-card";
      card.innerHTML = `
        <span class="day-name">${dateName}</span>
        <span class="day-temp">${maxT}°C</span>
        <span class="day-rain">🌧️ ${rain} mm (${prob}%)</span>
        <span class="day-risk ${rain > 5 ? 'text-amber' : 'text-emerald'}">${rain > 5 ? 'Rain Hazard' : 'Optimal Window'}</span>
      `;
      forecastGrid.appendChild(card);
    });
  }

  // 3. Dashboard (#tab-dashboard)
  const dashTemp = document.getElementById("dashWeatherTemp");
  const dashHum = document.getElementById("dashWeatherHumidity");
  const dashSubtitle = document.getElementById("dashLocationSubtitle");

  if (dashTemp) dashTemp.textContent = weather.temperature_c !== undefined ? `${weather.temperature_c}°C` : `--°C`;
  if (dashHum) dashHum.textContent = weather.humidity_pct !== undefined ? `${weather.humidity_pct}% RH | Rain: ${weather.rain_forecast_48h_mm}mm (48h)` : `--% RH`;
  if (dashSubtitle && state.display_name) dashSubtitle.textContent = `Active Microclimate: ${state.display_name}`;

  // 4. Crop Risk Tab (#tab-risk)
  const fungalText = document.getElementById("riskFungalText");
  const fungalBadge = document.getElementById("riskFungalBadge");
  const waterText = document.getElementById("riskWaterText");
  const waterBadge = document.getElementById("riskWaterBadge");

  if (fungalText && weather.humidity_pct !== undefined) {
    if (weather.humidity_pct > 75) {
      fungalText.textContent = `High relative humidity (${weather.humidity_pct}% RH) recorded at ${state.city || 'location'} creates optimal spore germination conditions for leaf spot pathogens.`;
      if (fungalBadge) { fungalBadge.textContent = dict.risk_high; fungalBadge.className = "badge-strength badge-high"; }
    } else {
      fungalText.textContent = `Relative humidity (${weather.humidity_pct}% RH) at ${state.city || 'location'} is within safe threshold limits.`;
      if (fungalBadge) { fungalBadge.textContent = dict.risk_low; fungalBadge.className = "badge-strength badge-low"; }
    }
  }

  if (waterText && weather.rain_forecast_48h_mm !== undefined) {
    if (weather.rain_forecast_48h_mm > 10) {
      waterText.textContent = `Heavy rainfall (${weather.rain_forecast_48h_mm} mm expected in 48h) poses a chemical washout risk. Delay foliar application.`;
      if (waterBadge) { waterBadge.textContent = dict.risk_high; waterBadge.className = "badge-strength badge-high"; }
    } else {
      waterText.textContent = `Rainfall forecast (${weather.rain_forecast_48h_mm} mm) is below chemical washout thresholds at ${state.city || 'field'}.`;
      if (waterBadge) { waterBadge.textContent = dict.risk_low; waterBadge.className = "badge-strength badge-low"; }
    }
  }
}

function renderDashboardMetrics() {
  const list = document.getElementById("dashRecentScansList");
  if (!list) return;

  try {
    const history = JSON.parse(localStorage.getItem("agripulse_scans") || "[]");
    if (!history || history.length === 0) {
      const lang = localStorage.getItem("agripulse_lang") || "en";
      const dict = I18N[lang] || I18N.en;
      list.innerHTML = `<p class="issue-summary">${dict.no_recent_scans}</p>`;
      return;
    }

    list.innerHTML = "";
    history.slice(0, 4).forEach(item => {
      const card = document.createElement("div");
      card.className = "info-card card-ai";
      card.style.cursor = "pointer";
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <strong style="font-size:0.95rem;">${escapeHtml(item.crop)}</strong>
          <span class="badge-strength badge-medium">${escapeHtml(item.state)}</span>
        </div>
        <div style="font-size:0.8rem; color:var(--color-text-secondary);">${escapeHtml(item.date)} • ${escapeHtml(item.location)}</div>
      `;
      card.addEventListener("click", function () {
        switchTab("assessment");
        DiagnosticView.renderResults(item.data);
      });
      list.appendChild(card);
    });
  } catch (e) {
    list.innerHTML = `<p class="issue-summary">Click "New Field Scan" to execute visual AI analysis.</p>`;
  }
}

function initMyCrops() {
  const addBtn = document.getElementById("addCropBtn");
  if (addBtn) {
    addBtn.addEventListener("click", function () {
      const name = prompt("Enter new Crop Plot name (e.g. Cotton Field A):");
      if (name && name.trim()) {
        addCropPlot(name.trim());
      }
    });
  }
}

function addCropPlot(name) {
  let crops = JSON.parse(localStorage.getItem("agripulse_crops") || "[]");
  crops.push({
    name: name,
    stage: "Vegetative Stage",
    health: "80 / 100",
    risk: "Low",
    lastScan: "Today"
  });
  localStorage.setItem("agripulse_crops", JSON.stringify(crops));
  renderMyCropsGrid();
}

function renderMyCropsGrid() {
  const grid = document.getElementById("myCropsGrid");
  if (!grid) return;

  let crops = JSON.parse(localStorage.getItem("agripulse_crops") || "[]");
  if (!crops || crops.length === 0) {
    crops = [
      { name: "Tomato Plot 1", stage: "Flowering & Fruiting", health: "72 / 100", risk: "Moderate", lastScan: "Today" },
      { name: "Rice Paddy West", stage: "Tillering Stage", health: "88 / 100", risk: "Low", lastScan: "Yesterday" }
    ];
    localStorage.setItem("agripulse_crops", JSON.stringify(crops));
  }

  grid.innerHTML = "";
  crops.forEach(c => {
    const card = document.createElement("div");
    card.className = "crop-card card-field";
    card.innerHTML = `
      <h3 class="card-title">🌾 ${escapeHtml(c.name)}</h3>
      <div style="font-size:0.85rem; color:var(--color-text-secondary); margin-bottom:8px;">Growth Stage: <strong>${escapeHtml(c.stage)}</strong></div>
      <div style="font-size:0.85rem; color:var(--color-text-secondary); margin-bottom:8px;">Health Index: <strong style="color:var(--color-accent);">${escapeHtml(c.health)}</strong></div>
      <div style="font-size:0.85rem; color:var(--color-text-secondary); margin-bottom:12px;">Disease Risk: <span class="badge-strength badge-medium">${escapeHtml(c.risk)}</span></div>
      <button class="btn btn-secondary btn-sm" onclick="switchTab('assessment')">Scan Crop 📷</button>
    `;
    grid.appendChild(card);
  });
}

function renderFullHistoryPage() {
  const container = document.getElementById("historyFullList");
  if (!container) return;

  try {
    const history = JSON.parse(localStorage.getItem("agripulse_scans") || "[]");
    if (!history || history.length === 0) {
      const lang = localStorage.getItem("agripulse_lang") || "en";
      const dict = I18N[lang] || I18N.en;
      container.innerHTML = `<p class="issue-summary">${dict.no_history}</p>`;
      return;
    }

    container.innerHTML = "";
    history.forEach(item => {
      const node = document.createElement("div");
      node.className = "timeline-node";

      const card = document.createElement("div");
      card.className = "info-card card-info";
      card.style.cursor = "pointer";
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 class="card-title" style="margin-bottom:0;">🌾 ${escapeHtml(item.crop)} Field Scan</h3>
          <span class="badge-strength badge-high">${escapeHtml(item.state)}</span>
        </div>
        <div style="font-size:0.85rem; color:var(--color-text-secondary); margin-top:8px;">
          📍 Location: <strong>${escapeHtml(item.location)}</strong> • Date: ${escapeHtml(item.date)}
        </div>
        <div style="font-size:0.85rem; margin-top:6px;">Directive: ${escapeHtml(item.directive || 'Field evaluation completed.')}</div>
        <button class="btn btn-secondary btn-sm" style="margin-top:10px;">View Complete Report 📜</button>
      `;
      card.addEventListener("click", function () {
        switchTab("assessment");
        DiagnosticView.renderResults(item.data);
      });
      node.appendChild(card);
      container.appendChild(node);
    });
  } catch (e) {
    container.innerHTML = `<p class="issue-summary">Run a field assessment to record history.</p>`;
  }
}

function initAssistant() {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const chips = document.querySelectorAll(".chat-chip");

  if (form && input) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const q = input.value.trim();
      if (q) {
        addChatMessage(q, "user");
        input.value = "";
        setTimeout(() => respondAssistant(q), 400);
      }
    });
  }

  chips.forEach(c => {
    c.addEventListener("click", function () {
      const q = this.getAttribute("data-q");
      addChatMessage(q, "user");
      setTimeout(() => respondAssistant(q), 400);
    });
  });
}

function addChatMessage(msg, sender) {
  const container = document.getElementById("chatMessages");
  if (!container) return;

  const div = document.createElement("div");
  div.className = `chat-msg ${sender}`;
  div.innerHTML = `
    <span class="msg-avatar">${sender === 'bot' ? '🤖' : '👨‍🌾'}</span>
    <div class="msg-bubble">${escapeHtml(msg)}</div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function respondAssistant(query) {
  const q = query.toLowerCase();
  let reply = "I recommend running a fresh field assessment with a leaf photo to get a weather-aware Action Window directive.";

  if (q.includes("yellow") || q.includes("color") || q.includes("diagnose")) {
    reply = "Yellowing leaves (chlorosis) often signal nitrogen deficiency, fungal leaf spots (like Early Blight), or waterlogging. Inspect lower leaves first for spot patterns.";
  } else if (q.includes("rain") || q.includes("spray") || q.includes("upcoming")) {
    reply = "Never spray foliar treatments within 6 hours of expected rain to avoid chemical washout. Check the live weather risk vector before application.";
  } else if (q.includes("inspect") || q.includes("when")) {
    reply = "The best field inspection window is early morning after dew dries. Check under-side leaf margins for early spore growth or sucking pests.";
  } else if (q.includes("action window")) {
    reply = "AgriPulse fuses leaf visual patterns + crop type + Open-Meteo live rainfall to calculate whether you should ACT (now), WAIT (rain coming), or request EXPERT REVIEW.";
  }

  addChatMessage(reply, "bot");
}

function initExpertHelp() {
  const form = document.getElementById("expertForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      alert("✅ Expert Review Request Prepared!\n\nYour field observations and location coordinates have been formatted. Connect with your local Krishi Vigyan Kendra extension officer for physical verification.");
      form.reset();
    });
  }
}

function initGuidedDemo() {
  const startBtn = document.getElementById("startDemoBtn");
  const overlay = document.getElementById("guidedDemoOverlay");
  const closeBtn = document.getElementById("closeDemoBtn");
  const runBtn = document.getElementById("demoRunScenarioBtn");
  const nextBtn = document.getElementById("demoNextStepBtn");

  if (!startBtn || !overlay) return;

  startBtn.addEventListener("click", function () { overlay.classList.remove("hidden"); });
  closeBtn.addEventListener("click", function () { overlay.classList.add("hidden"); });

  runBtn.addEventListener("click", function () {
    overlay.classList.add("hidden");
    switchTab("assessment");
    const presetBtn = document.querySelector('.preset-pill[data-preset="tomato"]');
    if (presetBtn) presetBtn.click();
    setTimeout(() => { document.getElementById("submitBtn").click(); }, 300);
  });

  nextBtn.addEventListener("click", function () {
    const title = document.getElementById("demoStepTitle");
    const desc = document.getElementById("demoStepDesc");
    title.textContent = "Step 2: Multimodal AI & Weather Check";
    desc.textContent = "Gemini 3.6 Flash analyzes leaf pathology while Open-Meteo queries temperature, relative humidity, and 48h rain forecast.";
  });
}

function saveScanToHistory(data) {
  try {
    let history = JSON.parse(localStorage.getItem("agripulse_scans") || "[]");
    const entry = {
      id: Date.now(),
      crop: data.crop_type,
      location: data.location ? data.location.display_name || "Field Coordinates" : "Field Coordinates",
      date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      state: data.triage_state,
      directive: data.action_window ? data.action_window.directive : '',
      data: data
    };
    history.unshift(entry);
    if (history.length > 10) history = history.slice(0, 10);
    localStorage.setItem("agripulse_scans", JSON.stringify(history));
    renderDashboardMetrics();
  } catch (e) {
    console.warn("History save warning:", e);
  }
}

function animatePipelineSteps(onComplete) {
  const steps = document.querySelectorAll(".pipeline-step");
  const heroSteps = document.querySelectorAll(".counter-step");
  const statusText = document.getElementById("pipelineStatusText");
  const laserBeam = document.getElementById("imageScannerBeam");
  const lang = localStorage.getItem("agripulse_lang") || "en";
  const dict = I18N[lang] || I18N.en;

  const PIPELINE_MESSAGES = [
    dict.pmsg_0 || "01 VISUAL SCAN — Scanning leaf surface patterns...",
    dict.pmsg_1 || "02 SYMPTOM ANALYSIS — Examining lesion characteristics...",
    dict.pmsg_2 || "03 FARMER CONTEXT — Fusing field observations...",
    dict.pmsg_3 || "04 WEATHER FUSION — Reading Open-Meteo microclimate...",
    dict.pmsg_4 || "05 EVIDENCE REASONING — Synthesizing multi-modal matrix...",
    dict.pmsg_5 || "06 ACTION WINDOW — Calculating field decision directive...",
    dict.pmsg_ready || "FIELD INTELLIGENCE READY"
  ];

  let currentStep = 0;

  if (laserBeam) laserBeam.classList.remove("hidden");

  steps.forEach(s => s.classList.remove("step-active"));
  if (steps[0]) steps[0].classList.add("step-active");
  if (statusText) statusText.textContent = PIPELINE_MESSAGES[0];

  if (heroSteps && heroSteps.length > 0) {
    heroSteps.forEach(hs => { hs.classList.remove("step-active", "step-done"); });
    if (heroSteps[0]) heroSteps[0].classList.add("step-active");
  }

  const interval = setInterval(() => {
    currentStep++;
    if (currentStep < steps.length) {
      steps.forEach((s, idx) => {
        if (idx === currentStep) s.classList.add("step-active");
        else s.classList.remove("step-active");
      });

      if (heroSteps && heroSteps.length > 0) {
        const heroIdx = Math.min(currentStep, heroSteps.length - 1);
        heroSteps.forEach((hs, idx) => {
          if (idx < heroIdx) {
            hs.classList.add("step-done");
            hs.classList.remove("step-active");
          } else if (idx === heroIdx) {
            hs.classList.add("step-active");
            hs.classList.remove("step-done");
          } else {
            hs.classList.remove("step-active", "step-done");
          }
        });
      }

      if (statusText && PIPELINE_MESSAGES[currentStep]) {
        statusText.textContent = PIPELINE_MESSAGES[currentStep];
      }
    } else {
      if (statusText) statusText.textContent = PIPELINE_MESSAGES[6];
      if (laserBeam) laserBeam.classList.add("hidden");
      if (heroSteps) heroSteps.forEach(hs => hs.classList.add("step-done"));
      clearInterval(interval);
    }
  }, 450);

  return interval;
}

function handleAssessmentSubmit(e) {
  e.preventDefault();

  const crop = InputForm.getSelectedCrop();
  const file = InputForm.getSelectedFile();
  const lat = document.getElementById("latitudeInput").value.trim();
  const lon = document.getElementById("longitudeInput").value.trim();
  const notes = document.getElementById("farmerNotes").value.trim();
  const submitBtn = document.getElementById("submitBtn");

  const pipelineSection = document.getElementById("analysisPipeline");
  const resultsSection = document.getElementById("resultsSection");
  const errorCard = document.getElementById("errorCard");

  if (!crop) {
    DiagnosticView.showError("Crop Type Required", "Please select or type the target crop being analyzed.");
    return;
  }

  if (!file) {
    DiagnosticView.showError("Leaf Photo Required", "Please upload or drop a diseased leaf/crop photo.");
    return;
  }

  if (!lat || !lon) {
    DiagnosticView.showError("Field Location Required", "Latitude and Longitude coordinates are required for live microclimate weather integration.");
    return;
  }

  ActiveLocationState.updateLocation(lat, lon, "manual");

  const formData = new FormData();
  formData.append("image", file);
  formData.append("crop_type", crop);
  formData.append("latitude", lat);
  formData.append("longitude", lon);
  formData.append("farmer_notes", notes);

  resultsSection.classList.add("hidden");
  errorCard.classList.add("hidden");
  pipelineSection.classList.remove("hidden");
  scrollToElementWithHeaderOffset(pipelineSection);

  submitBtn.disabled = true;
  submitBtn.querySelector(".btn-text").textContent = "Synthesizing Field Intelligence...";
  submitBtn.querySelector(".btn-icon").textContent = "⏳";

  const pipelineInterval = animatePipelineSteps();

  fetch("/api/analyze", {
    method: "POST",
    body: formData
  })
    .then(async response => {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `API request failed with status ${response.status}`);
      }
      return data;
    })
    .then(data => {
      clearInterval(pipelineInterval);
      const laserBeam = document.getElementById("imageScannerBeam");
      if (laserBeam) laserBeam.classList.add("hidden");
      saveScanToHistory(data);
      DiagnosticView.renderResults(data);
    })
    .catch(error => {
      clearInterval(pipelineInterval);
      const laserBeam = document.getElementById("imageScannerBeam");
      if (laserBeam) laserBeam.classList.add("hidden");
      console.error("Analysis request error:", error);
      DiagnosticView.showError(
        "Field Analysis Exception",
        error.message || "Network timeout or server communication failure. Please try again.",
        "🔌"
      );
    })
    .finally(() => {
      submitBtn.disabled = false;
      const lang = localStorage.getItem("agripulse_lang") || "en";
      const dict = I18N[lang] || I18N.en;
      submitBtn.querySelector(".btn-text").textContent = dict.btn_submit || "Generate Field Intelligence";
      submitBtn.querySelector(".btn-icon").textContent = "⚡";
    });
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
