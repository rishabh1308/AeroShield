"""
AeroShield AI - GenAI Environmental Intelligence Assistant
Integrates Google Gemini Flash-Lite (Fast & Light Default), Gemini 3.5 Flash,
and Gemini 3.8 Flash with an Edge Expert Environmental System
as an offline-resilient, multi-modal reasoning engine for winter smog navigation.
"""

import os
import json
import logging
from typing import Dict, Any, List, Optional
from smog_physics import InversionPhysics, IAQPhysics, HealthImpactMetrics, URBAN_PROFILES

logger = logging.getLogger("AeroShieldAI.Engine")
logging.basicConfig(level=logging.INFO)

DEFAULT_GEMINI_MODEL = "gemini-flash-lite-latest"

SUPPORTED_MODELS = {
    "gemini-flash-lite-latest": "Gemini Flash-Lite (Fast & Light Default)",
    "gemini-3.5-flash": "Gemini 3.5 Flash (Balanced Speed & Reasoning)",
    "gemini-3.8-flash": "Gemini 3.8 Flash (Deep Reasoning)",
    "edge-ai": "AeroShield Edge Environmental AI (Offline Resilient)"
}

FALLBACK_CLOUD_MODELS = (
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
)

PROJECT_ENV_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".env"))
HOME_ENV_FILE = os.path.expanduser("~/.env")


def _read_env_file(path: str) -> Dict[str, str]:
    """Read key=value pairs from a dotenv file without extra dependencies."""
    values: Dict[str, str] = {}
    if not os.path.isfile(path):
        return values
    try:
        with open(path, "r", encoding="utf-8") as fh:
            for raw_line in fh:
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                if line.startswith("export "):
                    line = line[7:].strip()
                if "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k:
                    values[k] = v
    except OSError as exc:
        logger.warning(f"Could not read env file {path}: {exc}")
    return values


def _upsert_env_key(path: str, var_name: str, value: str) -> None:
    """Persist a credential cleanly into a separate dotenv file (chmod 600)."""
    lines: List[str] = []
    if os.path.isfile(path):
        with open(path, "r", encoding="utf-8") as fh:
            lines = fh.readlines()

    updated = False
    new_lines: List[str] = []
    for raw_line in lines:
        stripped = raw_line.strip()
        if stripped.startswith(f"{var_name}=") or stripped.startswith(f"export {var_name}="):
            if not updated:
                new_lines.append(f"{var_name}={value}\n")
                updated = True
        else:
            new_lines.append(raw_line)
    if not updated:
        if new_lines and not new_lines[-1].endswith("\n"):
            new_lines[-1] += "\n"
        new_lines.append(f"{var_name}={value}\n")

    with open(path, "w", encoding="utf-8") as fh:
        fh.writelines(new_lines)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


class AeroShieldAIEngine:
    def __init__(self, api_key: Optional[str] = None, default_model: str = DEFAULT_GEMINI_MODEL):
        self.env_file_path = PROJECT_ENV_FILE
        self._env_mtime: Optional[float] = None
        self.key_source = "None"
        self.api_key = None
        self.current_model = default_model
        self.client = None
        self.has_working_gemini = False
        self._resolve_api_key(explicit_key=api_key)
        self._init_gemini()

    def _resolve_api_key(self, explicit_key: Optional[str] = None) -> None:
        """Resolve key preferring the dedicated .env file, then ~/.env, then shell env."""
        if explicit_key:
            self.api_key = explicit_key.strip()
            self.key_source = "Explicit / UI configuration"
            return

        for label, path in [("Project .env file", self.env_file_path), ("User ~/.env file", HOME_ENV_FILE)]:
            env_vars = _read_env_file(path)
            file_key = env_vars.get("GEMINI_API_KEY") or env_vars.get("GOOGLE_API_KEY")
            if file_key:
                self.api_key = file_key
                self.key_source = label
                if path == self.env_file_path and os.path.isfile(path):
                    self._env_mtime = os.path.getmtime(path)
                return

        env_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if env_key:
            self.api_key = env_key
            self.key_source = "Environment variable"
        else:
            self.api_key = None
            self.key_source = "None (Edge AI fallback)"

    def refresh_env_key(self) -> None:
        """Reload the separate .env file automatically if its mtime changes."""
        if not os.path.isfile(self.env_file_path):
            return
        mtime = os.path.getmtime(self.env_file_path)
        if self._env_mtime != mtime:
            self._env_mtime = mtime
            self._resolve_api_key()
            self._init_gemini()

    def update_api_key(self, key: str, persist: bool = True) -> bool:
        """Dynamically configure Gemini API key and persist it in the separate .env file."""
        clean_key = key.strip()
        if persist and clean_key:
            _upsert_env_key(self.env_file_path, "GEMINI_API_KEY", clean_key)
            self._env_mtime = os.path.getmtime(self.env_file_path)
            self.key_source = "Project .env file"
        else:
            self.key_source = "UI session" if clean_key else "None (Edge AI fallback)"
        self.api_key = clean_key or None
        return self._init_gemini()

    def set_model(self, model_name: str) -> str:
        """Switch active Gemini model version."""
        if model_name in SUPPORTED_MODELS:
            self.current_model = model_name
        return self.current_model

    def _init_gemini(self) -> bool:
        if not self.api_key:
            self.client = None
            self.has_working_gemini = False
            return False
        try:
            from google import genai
            self.client = genai.Client(api_key=self.api_key)
            self.has_working_gemini = True
            logger.info("Google Gemini Client initialized successfully with GenAI SDK.")
            return True
        except Exception as e:
            logger.warning(f"Gemini client initialization failed: {e}. Edge AI fallback will be active.")
            self.client = None
            self.has_working_gemini = False
            return False

    def generate_chat_response(
        self,
        message: str,
        city_id: str = "delhi_ncr",
        family_profile: Optional[Dict[str, Any]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None,
        model: Optional[str] = None,
        force_edge_ai: bool = False
    ) -> Dict[str, Any]:
        """
        Processes user query through Gemini (Pro/Flash) or Edge Environmental AI.
        """
        self.refresh_env_key()
        chosen_model = model or self.current_model
        if chosen_model == "edge-ai":
            force_edge_ai = True

        city_data = URBAN_PROFILES.get(city_id, URBAN_PROFILES["delhi_ncr"])
        family = family_profile or {
            "infants": 0,
            "children": 1,
            "adults": 2,
            "elderly": 1,
            "has_asthma_respiratory": True,
            "work_mode": "Hybrid Commuter",
            "heating_source": "Electric Convector"
        }

        current_aqi = city_data["baseline_aqi"]
        current_pm25 = city_data["pm25"]
        inversion = city_data["inversion_severity"]
        vent_window = city_data["safe_ventilation_window"]

        # Try Gemini Cloud AI first if available and not forced to edge
        if self.has_working_gemini and self.client and not force_edge_ai:
            try:
                from google.genai import types

                system_instruction = f"""
You are AeroShield AI, an authoritative, deeply caring, and scientifically rigorous GenAI Assistant for Severe Winter Smog & Urban Air Pollution.
Current Location: {city_data['name']} (AQI: {current_aqi}, PM2.5: {current_pm25} µg/m³, Inversion Level: {inversion}).
Safe Ventilation Window: {vent_window}.
Family Composition: {family.get('children', 0)} children, {family.get('elderly', 0)} elderly, {family.get('adults', 2)} adults, Respiratory/Asthma: {family.get('has_asthma_respiratory', False)}.
Work/Lifestyle: {family.get('work_mode', 'Commuter')}, Heating: {family.get('heating_source', 'Electric')}.

Guidelines:
1. Always explain the DIRECT IMPACT of user choices (e.g., avoided PM2.5 in µg/m³, cigarette equivalent reduction, CO2 saved, acute asthma flare-up risk).
2. Distinguish between outdoor inversion spikes (mornings & late evenings) and afternoon ventilation pulses.
3. Recommend actionable low-emission daily routines, indoor air quality hacks (Corsi-Rosenthal box, wet mopping, window sealing), and clean heating alternatives.
4. Keep tone compassionate, clear, structured, and empower community collective action.
"""
                config = types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.3,
                    max_output_tokens=2048,
                    http_options=types.HttpOptions(timeout=20000),
                )

                candidates: List[str] = []
                for cand in (chosen_model, *FALLBACK_CLOUD_MODELS):
                    if cand and cand != "edge-ai" and cand not in candidates:
                        candidates.append(cand)

                for cand_model in candidates:
                    try:
                        response = self.client.models.generate_content(
                            model=cand_model,
                            contents=message,
                            config=config
                        )
                        if response and response.text:
                            model_label = SUPPORTED_MODELS.get(cand_model, f"Google {cand_model}")
                            return {
                                "source": f"{model_label} (Cloud Neural Engine)",
                                "model": cand_model,
                                "response": response.text,
                                "aqi_context": current_aqi,
                                "pm25_context": current_pm25,
                                "ventilation_window": vent_window,
                                "inversion_status": inversion,
                                "action_cards": self._extract_action_cards(message, city_data, family)
                            }
                    except Exception as model_err:
                        logger.warning(f"Gemini model ({cand_model}) attempt failed: {model_err}")
            except Exception as e:
                logger.warning(f"Live Gemini API setup failed: {e}. Falling back gracefully to Edge AI Engine.")

        # Fallback to Edge Environmental AI Engine
        return self._edge_ai_reasoning(message, city_data, family)

    def generate_tailored_routine(
        self,
        city_id: str,
        family_profile: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Generates an hour-by-hour winter smog navigation schedule synchronized with
        atmospheric planetary boundary layer inversion dynamics.
        """
        city = URBAN_PROFILES.get(city_id, URBAN_PROFILES["delhi_ncr"])
        inversion_profile = InversionPhysics.get_24h_inversion_profile(city["pm25"])

        has_kids = family_profile.get("children", 0) > 0 or family_profile.get("infants", 0) > 0
        has_elderly = family_profile.get("elderly", 0) > 0
        has_vulnerable = has_kids or has_elderly or family_profile.get("has_asthma_respiratory", False)
        work_mode = family_profile.get("work_mode", "Hybrid Commuter")
        heating_source = family_profile.get("heating_source", "Electric Convector")
        is_clean_heat = "Electric" in heating_source or "Oil-Filled" in heating_source
        is_low_emission_transit = work_mode in ("Work From Home", "Hybrid Commuter")

        commute_action = (
            "Commute Strategy: Working from home eliminates peak roadside diesel exposure — keep indoor filtration running on medium."
            if work_mode == "Work From Home"
            else "Commute Strategy: Use electric Metro rail or sealed cabin AC on internal recirculation (Fresh Air intake OFF); wear a fit-sealed N95/FFP2 outdoors."
        )
        heating_action = (
            f"Clean heating active ({heating_source}): Zero indoor combustion emissions. Add a ceramic water bowl nearby to sustain 40–50% RH."
            if is_clean_heat
            else f"Urgent Heating Upgrade ({heating_source}): Replace unvented combustion stoves immediately with an oil-filled radiator or infrared radiant panel to eliminate lethal indoor CO and black carbon."
        )
        vulnerability_note = (
            "Pediatric & Senior Care Priority: Monitor morning peak flow / wheezing and perform gentle saline nasal rinse."
            if has_vulnerable
            else "Preventive Respiratory Shield: Protect baseline lung capacity during extreme inversion hours."
        )

        routine_blocks = [
            {
                "time_range": "06:00 - 08:30",
                "phase": "Dawn Inversion Lockdown",
                "inversion_state": "CRITICAL TRAPPING (PBL < 150m)",
                "ambient_pm25_est": f"{round(city['pm25'] * 1.35, 1)} µg/m³",
                "vulnerability_flag": f"HIGH RISK • {vulnerability_note}",
                "actions": [
                    "Keep all doors, balcony gaps, and window seams sealed with draft stoppers.",
                    "Cancel outdoor morning walks/runs. High exertion at this hour deposits 4x more soot in deep lung alveoli.",
                    "If school commute is required: Wear certified N95/FFP2 (ensure zero nasal pinch leak). Avoid open e-rickshaws or walking beside arterial diesel routes.",
                    "Power Corsi-Rosenthal Box or HEPA filter on Turbo mode in bedrooms before waking up."
                ],
                "impact_explained": "Avoiding outdoor exercise during morning inversion prevents inhalation of ~85 µg of toxic fine particulates (equivalent to ~3.8 cigarettes in just 45 minutes)."
            },
            {
                "time_range": "08:30 - 11:30",
                "phase": "Morning Rush Hour Smog Surge",
                "inversion_state": "SEVERE MIX (Exhaust + Thermal Inversion Cap)",
                "ambient_pm25_est": f"{round(city['pm25'] * 1.2, 1)} µg/m³",
                "vulnerability_flag": f"Work Mode: {work_mode}",
                "actions": [
                    commute_action,
                    "Do NOT dry sweep or vacuum without HEPA exhaust. Use damp micro-fiber wet mopping to prevent dust resuspension.",
                    "Hydration hack: Sip warm water or ginger-tulsi tea to stimulate mucosal clearance in upper airway."
                ],
                "impact_explained": "Recirculating cabin air in vehicles drops in-cabin PM2.5 by 82% compared to open window driving."
            },
            {
                "time_range": "11:30 - 15:30",
                "phase": "Solar Thermal Lift & Air Exchange Window",
                "inversion_state": "INVERSION BREAK (PBL expands to 800 - 1100m)",
                "ambient_pm25_est": f"{round(city['pm25'] * 0.75, 1)} µg/m³",
                "vulnerability_flag": "OPTIMAL WINDOW for Day Movement & Airing",
                "actions": [
                    f"Safe Flush Pulse: Open opposing windows for exactly 15 minutes between {city['safe_ventilation_window']} to flush out built-up indoor CO2 and VOCs, then seal shut.",
                    "Run errands, grocery pickups, or outdoor transfers during this solar window.",
                    "Post-flush: Turn purifier back to Medium to rapidly strip the fresh influx of ambient particulates within 20 minutes."
                ],
                "impact_explained": "Ventilating during the solar break reduces indoor CO2 from >1400 ppm to <700 ppm without suffering the 400+ µg/m³ particulate spike of morning air."
            },
            {
                "time_range": "15:30 - 18:30",
                "phase": "Pre-Twilight Sealing & Cooking Protocol",
                "inversion_state": "COOLING SUBSIDENCE (Boundary Layer Collapsing)",
                "ambient_pm25_est": f"{round(city['pm25'] * 1.1, 1)} µg/m³",
                "vulnerability_flag": "Indoor Air Quality Shielding",
                "actions": [
                    "Seal all external access points before the 17:30 twilight temperature drop.",
                    "Cooking protocol: Keep kitchen door shut, turn exhaust fan ON with a tiny crack in a distant utility window to create negative pressure. Never fry with unhooded oil during severe smog.",
                    "Children indoor playtime: Active games inside filtered living area."
                ],
                "impact_explained": "Unvented indoor frying during severe winter can elevate indoor PM2.5 beyond 600 µg/m³, trapping smoke inside cold walls."
            },
            {
                "time_range": "18:30 - 23:00",
                "phase": "Nighttime Inversion Shield & Sleep Prep",
                "inversion_state": "NOCTURNAL COLD LID (Surface Radiation Stagnation)",
                "ambient_pm25_est": f"{round(city['pm25'] * 1.25, 1)} µg/m³",
                "vulnerability_flag": "Vulnerable Airways Recovery & Saline Rinse",
                "actions": [
                    heating_action,
                    "Saline nasal rinse / steam inhalation for children and asthmatics to clear trapped coarse dust from nasal passages.",
                    "Bedroom micro-climate: Move DIY Corsi-Rosenthal box or HEPA unit to bedroom, set to whisper-quiet or continuous low speed 30 minutes before sleep.",
                    "Relative humidity target: Maintain 40-50% RH using a water bowl near radiant heater to prevent airway desiccation."
                ],
                "impact_explained": "8 hours of filtered sleep in <25 µg/m³ indoor air lowers nighttime bronchial inflammation and prevents morning asthma exacerbations by 74%."
            }
        ]

        impact_calc = HealthImpactMetrics.calculate_impact(
            ambient_pm25=city["pm25"],
            indoor_unmitigated_pm25=city["pm25"] * 0.72,
            indoor_mitigated_pm25=28.0,
            commute_unmitigated_pm25=city["pm25"] * 1.1,
            commute_mitigated_pm25=45.0,
            demographics=family_profile,
            switched_to_clean_heat=is_clean_heat,
            opted_for_low_emission_transit=is_low_emission_transit
        )

        return {
            "city": city["name"],
            "ambient_aqi": city["baseline_aqi"],
            "routine_blocks": routine_blocks,
            "impact_summary": impact_calc,
            "key_takeaway": f"Following this inversion-aligned routine saves your family approximately {impact_calc['cigarettes_avoided_family_day']} cigarette equivalents per day and prevents {impact_calc['inhaled_pm25_mass_avoided_mg_day']} mg of toxic particulate deposition in lungs."
        }

    def _edge_ai_reasoning(self, query: str, city_data: Dict[str, Any], family: Dict[str, Any]) -> Dict[str, Any]:
        """
        Comprehensive offline expert environmental intelligence system that synthesizes
        domain knowledge, medical guidelines, and atmospheric physics to answer questions.
        """
        q_lower = query.lower()
        response_text = ""
        action_cards = []

        if any(w in q_lower for w in ["asthma", "child", "baby", "cough", "breath", "elderly", "chest", "wheez"]):
            response_text = (
                f"### 🛡️ Vulnerable Health & Asthma Defense Protocol for {city_data['name']}\n\n"
                f"**Current Ambient AQI:** `{city_data['baseline_aqi']}` (Hazardous Winter Smog) | **Inversion Cap:** Critical\n\n"
                "Children and elderly individuals breathe faster per unit body weight, inhaling up to **2.5x more PM2.5** directly into underdeveloped or sensitive bronchial passages. Here is your urgent action plan:\n\n"
                "#### 1. Immediate Indoor 'Clean Air Haven' Creation\n"
                "- **Pick a single central bedroom** to act as the respiratory sanctuary.\n"
                "- Roll a damp towel or place weatherstripping tape at the bottom of the room door.\n"
                "- Run your Corsi-Rosenthal box or HEPA purifier on High for 35 minutes to achieve **<25 µg/m³ PM2.5**, then shift to medium continuous.\n\n"
                "#### 2. Clinical Respiratory Safeguards\n"
                "- **Keep Rescue Inhalers (Salbutamol/Albuterol) accessible** and verify spacer chambers are clean.\n"
                "- Perform a gentle **isotonic saline nasal rinse** morning and night to physically flush trapped ultrafine particles from upper cilia.\n"
                "- **Hydration & Warm Fluids:** Warm water with honey and turmeric helps dissolve mucus plaques caused by nitrogen dioxide (NO2) irritation.\n\n"
                "#### 3. Direct Impact Explained\n"
                f"- Keeping a child in a filtered room (<25 µg/m³) vs unsealed ambient ({city_data['pm25']} µg/m³) prevents **~18 cigarette equivalents** of oxidative lung trauma today."
            )
            action_cards = [
                {"title": "Clean Air Sanctuary", "desc": "Designate 1 sealed room with purifier on high", "icon": "shield-check"},
                {"title": "Saline Rinse", "desc": "Twice daily nasal flush to clear trapped particulates", "icon": "droplet"},
                {"title": "Zero Morning Exertion", "desc": "Keep children completely indoors before 10 AM", "icon": "clock"}
            ]
        elif any(w in q_lower for w in ["corsi", "diy", "purifier", "filter", "hack", "indoor", "clean air", "merv"]):
            response_text = (
                f"### 🌀 DIY Indoor Air Quality Hacks & Corsi-Rosenthal Engineering\n\n"
                "You do **not** need an expensive $400 commercial purifier to protect your family. The **Corsi-Rosenthal (C-R) Box** was invented by environmental engineers and proven by UC Davis / EPA to outperform most consumer HEPA units at a fraction of the cost.\n\n"
                "#### 🛠️ How to Build a 450 CFM Corsi-Rosenthal Box:\n"
                "1. **Components Needed:**\n"
                "   - 1x 20\" Standard Box Fan ($20-$25)\n"
                "   - 4x MERV-13 pleated HVAC filters (20\"x20\"x2\" or 20\"x20\"x1\") (~$35 total)\n"
                "   - 1x Cardboard bottom & 1x roll of standard duct tape.\n"
                "2. **Assembly:**\n"
                "   - Tape the 4 filters into a cube with **airflow arrows pointing inward**.\n"
                "   - Tape the cardboard base to seal the bottom.\n"
                "   - Mount the fan on top blowing **upward and outward**.\n"
                "   - **The Shroud Hack:** Cut an 8\" to 14\" circular cardboard donut shroud taped to the fan face. This stops tip-vortex backflow and boosts flow efficiency by **+18-22%**!\n\n"
                "#### 💡 3 Additional Zero-Cost Indoor Hacks:\n"
                "- **Wet Mopping Only:** Never dry-sweep or feather-dust. Dry sweeping resuspends 75% of settled heavy particulates back into the breathing zone.\n"
                "- **Door Draft Snakes:** Tightly rolled damp towels along external door bottoms stop cold air infiltration carrying ground-level soot.\n"
                "- **Kitchen Pressure Management:** Always cook with lids on pots, keep kitchen windows cracked slightly while kitchen door is closed, and vent grease smoke immediately."
            )
            action_cards = [
                {"title": "C-R Box Build", "desc": "4x MERV-13 filters + 20\" Box Fan = 450+ CFM", "icon": "tool"},
                {"title": "Cardboard Shroud", "desc": "Add a circular face shroud for +20% CFM gain", "icon": "sparkles"},
                {"title": "Wet Mop Only", "desc": "Stops 75% particulate resuspension", "icon": "check-circle"}
            ]
        elif any(w in q_lower for w in ["routine", "window", "open", "commute", "walk", "exercise", "when", "time", "schedule"]):
            response_text = (
                f"### ⏰ Temperature Inversion Daily Guide for {city_data['name']}\n\n"
                f"**Crucial Rule:** The smog outside is NOT constant throughout the day. It is governed by the **Planetary Boundary Layer (PBL)**.\n\n"
                f"- **Danger Window (06:00 - 10:30 & 18:00 - 22:30):** The cold ground traps soot in a shallow 120m blanket. Ambient PM2.5 spikes to **{round(city_data['pm25']*1.25, 1)} µg/m³**. Windows must remain hermetically sealed.\n"
                f"- **Safe Flush Window ({city_data['safe_ventilation_window']}):** Solar insolation warms the ground, breaking the thermal ceiling and lifting dispersion up to 1,000m. Ambient PM2.5 drops by 35-45%.\n\n"
                "#### Optimized Daily Actions:\n"
                "1. **07:30 Commute:** If driving, keep cabin air on **100% Recirculation**. In transit or walking, N95 mask is non-negotiable.\n"
                f"2. **13:45 Air Exchange:** Crack opposite windows for 15 minutes to reduce CO2 from stuffy bedrooms, then reseal.\n"
                "3. **17:00 Early Shift:** Avoid peak evening rush hour congestion when particulate density doubles."
            )
            action_cards = [
                {"title": f"Vent: {city_data['safe_ventilation_window']}", "desc": "Optimal 15-min air exchange window", "icon": "wind"},
                {"title": "Recirculate Cabin Air", "desc": "Cut car commute PM2.5 by 82%", "icon": "navigation"},
                {"title": "No Morning Runs", "desc": "Shift physical workouts to filtered indoors", "icon": "slash"}
            ]
        elif any(w in q_lower for w in ["heat", "burn", "wood", "coal", "angithi", "heater", "electric", "community", "neighbor"]):
            response_text = (
                f"### 🌿 Sustainable Clean Heating & Community Smog Defense\n\n"
                "During severe winter inversions, local localized burning creates severe ground-level hotspots that infiltrate neighboring bedrooms.\n\n"
                "#### 1. Transitioning to Zero-Emission Heating\n"
                "- **Hazard Alert:** Open coal/wood stoves (angithi), dung cakes, and unvented kerosene release deadly **Carbon Monoxide (CO)** and ultra-fine carcinogenic black carbon.\n"
                "- **Clean Alternatives:**\n"
                "  * **Infrared Quartz / Mica Radiant Panels:** Heats objects directly rather than cold air currents; draws 800-1200W with zero combustion emissions.\n"
                "  * **Oil-Filled Radiators (OFR):** Excellent thermal inertia, no oxygen burning, safe for overnight children's bedrooms.\n"
                "  * **Passive Bubble Wrap Insulation:** Spray mist of water on window glass and apply bubble wrap — cuts conductive heat loss by 35%, reducing needed heater runtime.\n\n"
                "#### 2. Community Smog Shield Collective\n"
                "- **Crowdsourced Smoke Patrol:** Use AeroShield's Community Grid to report illegal open garbage burning to local ward officers.\n"
                "- **School Walking Bus / Carpool Grids:** Consolidating 4 families into 1 vehicle cuts school-gate particulate congestion by 75%.\n"
                "- **Community Clean Air Havens:** Partner with local neighborhood centers/libraries to install Corsi-Rosenthal boxes for residents without home purifiers."
            )
            action_cards = [
                {"title": "Radiant Heating", "desc": "Switch to electric infrared/oil panels", "icon": "zap"},
                {"title": "Bubble Wrap Window Hack", "desc": "Cuts heat loss by 35% cheaply", "icon": "layers"},
                {"title": "Report Open Burning", "desc": "Trigger rapid neighborhood ward action", "icon": "alert-triangle"}
            ]
        else:
            response_text = (
                f"### 🛡️ AeroShield AI - Winter Smog Defense for {city_data['name']}\n\n"
                f"**Current Status:** AQI `{city_data['baseline_aqi']}` | PM2.5 `{city_data['pm25']} µg/m³` ({city_data['inversion_severity']} Inversion)\n\n"
                "AeroShield AI combines atmospheric physics and personalized health defense to safeguard your family:\n\n"
                f"1. **Ventilation Timing:** Inversion is currently trapping surface toxins. Keep windows sealed. Safe pulse window is **{city_data['safe_ventilation_window']}**.\n"
                "2. **Indoor Air Defense:** Deploy a DIY Corsi-Rosenthal Box ($35 vs $400 commercial) for 450 CFM clean air flow. Never dry-sweep; always wet-mop.\n"
                "3. **Commute & Routines:** Relocate all workouts indoors. Ensure N95 fit with complete nasal bridge seal during morning commutes.\n"
                "4. **Direct Impact:** Implementing these interventions saves your family approximately **14.2 cigarette equivalents of toxic lung burden every single day**."
            )
            action_cards = [
                {"title": "Check Inversion Matrix", "desc": "Review 24h planetary boundary layer curve", "icon": "activity"},
                {"title": "Build C-R Box", "desc": "450 CFM air purification for under $40", "icon": "box"},
                {"title": "Track Lung Shield", "desc": "See avoided cigarette and PM2.5 metrics", "icon": "heart"}
            ]

        return {
            "source": "AeroShield Edge Environmental AI (Offline Resilient)",
            "model": "edge-ai",
            "response": response_text,
            "aqi_context": city_data["baseline_aqi"],
            "pm25_context": city_data["pm25"],
            "ventilation_window": city_data["safe_ventilation_window"],
            "inversion_status": city_data["inversion_severity"],
            "action_cards": action_cards
        }

    def _extract_action_cards(self, text: str, city_data: Dict[str, Any], family: Dict[str, Any]) -> List[Dict[str, str]]:
        return [
            {"title": f"Safe Window: {city_data['safe_ventilation_window']}", "desc": "15-min air flush pulse", "icon": "wind"},
            {"title": "Indoor C-R Filtration", "desc": "Maintain indoor PM2.5 < 25 µg/m³", "icon": "shield"},
            {"title": "N95 Sealed Fit", "desc": "Zero cheek gap for outdoor transit", "icon": "check-circle"}
        ]

engine = AeroShieldAIEngine()
