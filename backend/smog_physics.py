"""
AeroShield AI - Atmospheric Physics & Aerodynamic Impact Engine
Provides mathematical models for:
1. Winter Temperature Inversion & Boundary Layer Dispersion
2. Indoor Aerosol Decay & Corsi-Rosenthal CADR Physics
3. Inhaled Particulate Deposition & Berkeley Earth Cigarette Equivalence
4. Carbon Avoidance & Sustainable Transition Metrics
"""

import json
import math
import os
import re
import urllib.parse
import urllib.request
from typing import Dict, List, Any, Optional, Tuple

DEFAULT_CITY_IDS = ("delhi_ncr", "lahore", "beijing", "salt_lake", "london")
CUSTOM_CITIES_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "custom_cities.json"))

# Pre-configured high-smog urban centers with realistic winter inversion profiles
URBAN_PROFILES: Dict[str, Dict[str, Any]] = {
    "delhi_ncr": {
        "name": "Delhi NCR (Anand Vihar / Capital Zone)",
        "country": "India",
        "baseline_aqi": 435,
        "pm25": 380.5,
        "pm10": 510.2,
        "no2": 82.4,
        "so2": 24.1,
        "co": 3.8,
        "o3": 38.0,
        "temp": 12.5,
        "humidity": 78,
        "wind_speed": 4.2,
        "inversion_severity": "Critical",
        "safe_ventilation_window": "13:30 - 15:30",
        "dominant_sources": ["Vehicular exhaust", "Stubble & biomass burning", "Dust & construction", "Low thermal boundary layer"]
    },
    "lahore": {
        "name": "Lahore (Gulberg / Mall Road)",
        "country": "Pakistan",
        "baseline_aqi": 412,
        "pm25": 355.0,
        "pm10": 480.0,
        "no2": 76.0,
        "so2": 21.0,
        "co": 3.2,
        "o3": 34.0,
        "temp": 13.0,
        "humidity": 82,
        "wind_speed": 3.8,
        "inversion_severity": "Critical",
        "safe_ventilation_window": "13:00 - 15:00",
        "dominant_sources": ["Brick kilns", "Low-grade fuel", "Winter temperature inversion", "Heavy freight trucks"]
    },
    "beijing": {
        "name": "Beijing (Chaoyang District)",
        "country": "China",
        "baseline_aqi": 185,
        "pm25": 115.0,
        "pm10": 172.0,
        "no2": 45.0,
        "so2": 9.5,
        "co": 1.4,
        "o3": 42.0,
        "temp": -2.0,
        "humidity": 45,
        "wind_speed": 11.5,
        "inversion_severity": "Moderate",
        "safe_ventilation_window": "12:00 - 15:00",
        "dominant_sources": ["Regional heating", "Industrial transport", "Meteorological cold stagnation"]
    },
    "salt_lake": {
        "name": "Salt Lake Valley (Basin Inversion)",
        "country": "USA",
        "baseline_aqi": 168,
        "pm25": 92.0,
        "pm10": 120.0,
        "no2": 38.0,
        "so2": 4.0,
        "co": 1.1,
        "o3": 28.0,
        "temp": 1.5,
        "humidity": 68,
        "wind_speed": 3.0,
        "inversion_severity": "High (Topographic Bowl)",
        "safe_ventilation_window": "14:00 - 16:00",
        "dominant_sources": ["Wood stoves", "Vehicle cold starts", "Mountain basin cold cap"]
    },
    "london": {
        "name": "London (Southwark / Marylebone)",
        "country": "UK",
        "baseline_aqi": 68,
        "pm25": 22.0,
        "pm10": 34.0,
        "no2": 42.0,
        "so2": 3.5,
        "co": 0.5,
        "o3": 35.0,
        "temp": 6.0,
        "humidity": 85,
        "wind_speed": 14.0,
        "inversion_severity": "Low",
        "safe_ventilation_window": "11:00 - 16:00",
        "dominant_sources": ["Diesel traffic", "Domestic wood burners", "Urban canyon stagnation"]
    }
}

class InversionPhysics:
    """
    Models the diurnal Planetary Boundary Layer (PBL) height and thermal inversion cap.
    During winter nights and early mornings, radiative cooling drops the mixing layer to <150m,
    concentrating ground-level emissions. Mid-day solar insolation breaks the surface inversion.
    """
    @staticmethod
    def get_24h_inversion_profile(base_pm25: float) -> List[Dict[str, Any]]:
        profile = []
        # Hour 0 to 23
        for hour in range(24):
            # PBL Height in meters (nighttime: 120-180m, afternoon peak: 900-1100m)
            if 0 <= hour <= 6:
                pbl_m = 130 + (math.sin(hour / 3.0) * 20)
                inversion_strength = 0.92  # High trapping
                dispersion_factor = 0.25
            elif 7 <= hour <= 10:
                pbl_m = 180 + ((hour - 6) * 60)
                inversion_strength = 0.85
                dispersion_factor = 0.35
            elif 11 <= hour <= 16:
                # Solar heating breaks inversion
                t = (hour - 11) / 5.0
                pbl_m = 500 + (math.sin(t * math.pi) * 550)
                inversion_strength = 0.20  # Solar thermal break
                dispersion_factor = 0.95
            elif 17 <= hour <= 20:
                # Radiation cooling sets in, evening rush hour surge
                pbl_m = 400 - ((hour - 17) * 75)
                inversion_strength = 0.78
                dispersion_factor = 0.40
            else:
                pbl_m = 160 - ((hour - 21) * 10)
                inversion_strength = 0.88
                dispersion_factor = 0.28

            # Ambient PM2.5 calculation based on emissions + trapping
            traffic_weight = 1.4 if (8 <= hour <= 10 or 18 <= hour <= 21) else 0.9
            diurnal_pm25 = base_pm25 * (1.0 + (inversion_strength * 0.45) * traffic_weight - (dispersion_factor * 0.4))
            diurnal_pm25 = max(15.0, round(diurnal_pm25, 1))

            # AQI conversion estimate
            aqi = min(500, int(diurnal_pm25 * 1.15))

            # Ventilation safety: Safe (afternoon thermal lift), Caution, Hazardous
            if 13 <= hour <= 15:
                vent_status = "OPTIMAL_VENT"
                advice = "Safe 15-minute cross-ventilation pulse recommended. Inversion cap lifted."
            elif 11 <= hour <= 12 or 16 <= hour <= 16:
                vent_status = "MODERATE_VENT"
                advice = "Brief window cracked with indoor purifier running."
            elif 6 <= hour <= 10:
                vent_status = "LOCKDOWN"
                advice = "Hazardous inversion peak & rush hour smog. Keep sealed; seal door drafts."
            elif 18 <= hour <= 22:
                vent_status = "LOCKDOWN"
                advice = "Twilight cold lid + cooking/traffic smoke. Full indoor filtration mode."
            else:
                vent_status = "RESTRICTED"
                advice = "Cold nocturnal stagnation. Run purifier on low/medium continuous mode."

            profile.append({
                "hour": hour,
                "time_label": f"{hour:02d}:00",
                "pbl_height_m": round(pbl_m, 1),
                "inversion_strength": round(inversion_strength, 2),
                "pm25": diurnal_pm25,
                "aqi": aqi,
                "vent_status": vent_status,
                "advice": advice
            })
        return profile


class IAQPhysics:
    """
    Calculates indoor air quality dynamics and Corsi-Rosenthal Box performance.
    Well-mixed room mass balance:
    V * dC/dt = p * C_out * Q_v + G - Q_v * C - CADR * C
    """
    # Filter efficiencies for fine PM2.5 particles (0.3 to 2.5 um)
    MERV_EFFICIENCY = {
        "MERV-11": 0.65,
        "MERV-13": 0.88,
        "MERV-14": 0.92,
        "HEPA_H13": 0.9997
    }

    @classmethod
    def calculate_cadr(cls, fan_cfm: float, num_filters: int, filter_type: str, room_sqft: float, ceiling_height_ft: float = 9.0) -> Dict[str, Any]:
        """
        Calculates Clean Air Delivery Rate (CADR) for DIY Corsi-Rosenthal box or commercial unit.
        4-filter cube reduces fan static pressure backpressure compared to single filter.
        """
        filter_eff = cls.MERV_EFFICIENCY.get(filter_type, 0.85)

        # Multi-filter area expansion decreases face velocity, increasing filter efficiency
        # and reducing pressure drop across the 20" box fan
        if num_filters >= 4:
            pressure_derating = 0.82  # 18% flow reduction from open air CFM
            eff_boost = 1.04
        elif num_filters == 1:
            pressure_derating = 0.60  # High backpressure on standard axial box fan
            eff_boost = 0.95
        else:
            pressure_derating = 0.72
            eff_boost = 1.0

        effective_cfm = fan_cfm * pressure_derating
        net_efficiency = min(0.999, filter_eff * eff_boost)
        cadr_cfm = effective_cfm * net_efficiency

        # Room metrics
        room_volume_cuft = room_sqft * ceiling_height_ft
        room_volume_m3 = room_volume_cuft * 0.0283168

        # Air Changes per Hour (ACH) from purifier = (CADR * 60) / Room Volume
        ach_purifier = (cadr_cfm * 60.0) / room_volume_cuft

        # Natural infiltration ACH in typical sealed winter urban flat: ~0.35 ACH
        ach_natural = 0.35
        total_ach = ach_purifier + ach_natural

        # Time to 50% particulate reduction: ln(2) / total_ach hours
        t_50_min = (math.log(2) / total_ach) * 60.0 if total_ach > 0 else 0
        # Time to 80% particulate reduction: ln(5) / total_ach hours
        t_80_min = (math.log(5) / total_ach) * 60.0 if total_ach > 0 else 0

        # Estimated cost comparison (USD / equivalent local cost)
        diy_cost = 25.0 + (num_filters * 8.5) + 6.0  # Box fan + filters + duct tape/cardboard shroud
        commercial_equiv_cost = 320.0  # Equivalent 400+ CFM HEPA commercial unit

        # Shroud efficiency recommendation: Adding 14" cardboard shroud boosts box fan airflow by ~20%
        # by preventing tip vortex backdraft
        shroud_benefit_cfm = round(cadr_cfm * 0.18, 1)

        return {
            "cadr_cfm": round(cadr_cfm, 1),
            "cadr_m3h": round(cadr_cfm * 1.699, 1),
            "ach_purifier": round(ach_purifier, 2),
            "total_ach": round(total_ach, 2),
            "room_volume_cuft": round(room_volume_cuft, 1),
            "room_volume_m3": round(room_volume_m3, 1),
            "time_to_50_reduction_min": round(t_50_min, 1),
            "time_to_80_reduction_min": round(t_80_min, 1),
            "diy_estimated_cost_usd": round(diy_cost, 2),
            "commercial_equiv_cost_usd": round(commercial_equiv_cost, 2),
            "savings_usd": round(commercial_equiv_cost - diy_cost, 2),
            "shroud_optimization_gain_cfm": shroud_benefit_cfm,
            "filter_rating": filter_type,
            "filtration_single_pass_efficiency_pct": round(net_efficiency * 100, 1)
        }


class HealthImpactMetrics:
    """
    Quantifies health exposure reduction and Berkeley Earth cigarette equivalence.
    1 Cigarette equivalent = exposure to 22 ug/m3 PM2.5 for 24 hours.
    Daily inhaled mass formula: M = C_avg * V_daily
    """
    # Average 24h respiratory inhalation volume by age (m3/day)
    INHALATION_RATES = {
        "infant": 4.5,       # High respiratory rate per body weight
        "child": 10.0,
        "adult_sedentary": 14.0,
        "adult_active": 20.0,
        "elderly": 12.0
    }

    @classmethod
    def calculate_impact(
        cls,
        ambient_pm25: float,
        indoor_unmitigated_pm25: float,
        indoor_mitigated_pm25: float,
        commute_unmitigated_pm25: float,
        commute_mitigated_pm25: float,
        hours_indoor: float = 20.0,
        hours_commute: float = 2.0,
        hours_outdoor: float = 2.0,
        demographics: Dict[str, int] = None,
        switched_to_clean_heat: bool = True,
        opted_for_low_emission_transit: bool = True
    ) -> Dict[str, Any]:
        """
        Calculates total avoided particulate mass, cigarette equivalents, and carbon savings.
        """
        if demographics is None:
            demographics = {"adult": 2, "child": 1, "elderly": 1}

        # Baseline exposure without AeroShield interventions (ug*hours / m3)
        outdoor_pm = ambient_pm25
        baseline_integrated_exposure = (
            (indoor_unmitigated_pm25 * hours_indoor) +
            (commute_unmitigated_pm25 * hours_commute) +
            (outdoor_pm * hours_outdoor)
        ) / 24.0

        # Mitigated exposure with AeroShield daily routine + Corsi-Rosenthal + N95 / route optimization
        mitigated_integrated_exposure = (
            (indoor_mitigated_pm25 * hours_indoor) +
            (commute_mitigated_pm25 * hours_commute) +
            (outdoor_pm * 0.25 * hours_outdoor)  # Rescheduled to low-inversion afternoon window + N95
        ) / 24.0

        exposure_avoided_ug_m3 = max(0.0, baseline_integrated_exposure - mitigated_integrated_exposure)
        exposure_reduction_pct = (exposure_avoided_ug_m3 / baseline_integrated_exposure * 100.0) if baseline_integrated_exposure > 0 else 0

        # Berkeley Earth cigarette equivalence:
        # 1 cigarette per day is roughly equivalent to a PM2.5 level of 22 ug/m3
        cigarettes_avoided_per_person_day = exposure_avoided_ug_m3 / 22.0

        # Extract normalized household counts regardless of singular/plural key format
        # or additional non-numeric profile fields (work_mode, heating_source, flags).
        num_adults = int(demographics.get("adult", demographics.get("adults", 0)) or 0)
        num_children = int(demographics.get("child", demographics.get("children", 0)) or 0)
        num_elderly = int(demographics.get("elderly", 0) or 0)
        num_infants = int(demographics.get("infant", demographics.get("infants", 0)) or 0)
        total_family_members = max(1, num_adults + num_children + num_elderly + num_infants)

        total_cigarettes_avoided_family_day = cigarettes_avoided_per_person_day * total_family_members
        total_cigarettes_avoided_winter_season = total_cigarettes_avoided_family_day * 90  # 3 winter smog months

        # Absolute inhaled mass avoided (mg):
        # Average adult inhales ~15 m3/day of air -> ug avoided = exposure_avoided * volume_m3_day
        avg_family_inhalation_m3_day = max(
            15.0,
            num_adults * 15.0 +
            num_children * 10.0 +
            num_elderly * 12.0 +
            num_infants * 5.0
        )
        inhaled_pm25_mass_avoided_mg_day = (exposure_avoided_ug_m3 * avg_family_inhalation_m3_day) / 1000.0

        # Carbon emissions reduction (kg CO2e)
        co2_avoided_kg_day = 0.0
        if switched_to_clean_heat:
            # Switching from coal/wood open angithi/stove or kerosene to electric heat pump/radiant panel
            # saves ~8.5 kg CO2e/day + stops toxic indoor black carbon and carbon monoxide emissions
            co2_avoided_kg_day += 8.5
        if opted_for_low_emission_transit:
            # Switching private petrol/diesel car commute to metro, carpool or staggered WFH
            co2_avoided_kg_day += 4.2

        co2_avoided_winter_kg = co2_avoided_kg_day * 90

        # Vulnerability mitigation index (scale of 0 to 100)
        risk_score_before = min(100, int((baseline_integrated_exposure / 300.0) * 100))
        risk_score_after = max(5, int((mitigated_integrated_exposure / 300.0) * 100))
        risk_reduction_pct = max(0, risk_score_before - risk_score_after)

        return {
            "baseline_daily_exposure_ug_m3": round(baseline_integrated_exposure, 1),
            "mitigated_daily_exposure_ug_m3": round(mitigated_integrated_exposure, 1),
            "exposure_avoided_ug_m3": round(exposure_avoided_ug_m3, 1),
            "exposure_reduction_pct": round(exposure_reduction_pct, 1),
            "cigarettes_avoided_per_person_day": round(cigarettes_avoided_per_person_day, 1),
            "cigarettes_avoided_family_day": round(total_cigarettes_avoided_family_day, 1),
            "cigarettes_avoided_winter_season_family": int(total_cigarettes_avoided_winter_season),
            "inhaled_pm25_mass_avoided_mg_day": round(inhaled_pm25_mass_avoided_mg_day, 2),
            "co2_avoided_kg_day": round(co2_avoided_kg_day, 1),
            "co2_avoided_winter_kg": round(co2_avoided_winter_kg, 1),
            "health_risk_score_before": risk_score_before,
            "health_risk_score_after": risk_score_after,
            "risk_reduction_points": risk_reduction_pct,
            "family_size": total_family_members
        }


def _slugify_city_id(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", name.strip().lower()).strip("_")
    return slug or "custom_city"


def _derive_inversion_metadata(aqi: int, wind_speed: float) -> Tuple[str, str]:
    if aqi >= 250 or (aqi >= 180 and wind_speed < 5.0):
        return "Critical", "13:30 - 15:30"
    if aqi >= 150:
        return "High", "13:00 - 15:30"
    if aqi >= 85:
        return "Moderate", "12:00 - 15:30"
    return "Low", "11:00 - 16:00"


def _http_get_json(url: str, timeout: float = 5.0) -> Dict[str, Any]:
    req = urllib.request.Request(url, headers={"User-Agent": "AeroShieldAI/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _lookup_live_city_telemetry(city_name: str, country_hint: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Fetch live air quality and weather telemetry via Open-Meteo APIs (no key required)."""
    query = f"{city_name}, {country_hint}" if country_hint else city_name
    geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={urllib.parse.quote(city_name)}&count=3&language=en&format=json"
    try:
        geo = _http_get_json(geo_url, timeout=5.0)
        results = geo.get("results") or []
        if not results:
            return None

        chosen = results[0]
        if country_hint:
            hint_lower = country_hint.strip().lower()
            for r in results:
                if hint_lower in (r.get("country") or "").lower():
                    chosen = r
                    break

        lat, lon = chosen["latitude"], chosen["longitude"]
        resolved_name = chosen.get("name", city_name)
        admin = chosen.get("admin1")
        resolved_country = chosen.get("country") or country_hint or "Global"

        aq_url = (
            f"https://air-quality-api.open-meteo.com/v1/air-quality"
            f"?latitude={lat}&longitude={lon}"
            f"&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone"
        )
        wx_url = (
            f"https://api.open-meteo.com/v1/forecast"
            f"?latitude={lat}&longitude={lon}"
            f"&current=temperature_2m,relative_humidity_2m,wind_speed_10m"
        )

        aq_data = _http_get_json(aq_url, timeout=5.0).get("current", {})
        wx_data = _http_get_json(wx_url, timeout=5.0).get("current", {})

        pm25 = round(float(aq_data.get("pm2_5") or 35.0), 1)
        pm10 = round(float(aq_data.get("pm10") or max(pm25 * 1.4, 50.0)), 1)
        aqi = int(aq_data.get("us_aqi") or min(500, max(20, int(pm25 * 2.1))))
        no2 = round(float(aq_data.get("nitrogen_dioxide") or 28.0), 1)
        so2 = round(float(aq_data.get("sulphur_dioxide") or 8.0), 1)
        # Open-Meteo CO is in ug/m3 -> convert to mg/m3 matching URBAN_PROFILES scale
        co_ug = float(aq_data.get("carbon_monoxide") or 400.0)
        co = round(max(0.2, co_ug / 1000.0), 2)
        o3 = round(float(aq_data.get("ozone") or 45.0), 1)

        temp = round(float(wx_data.get("temperature_2m") or 12.0), 1)
        humidity = int(round(float(wx_data.get("relative_humidity_2m") or 65)))
        wind_speed = round(float(wx_data.get("wind_speed_10m") or 8.5), 1)

        label = f"{resolved_name} ({admin})" if admin and admin.lower() != resolved_name.lower() else resolved_name
        return {
            "name": label,
            "country": resolved_country,
            "baseline_aqi": aqi,
            "pm25": pm25,
            "pm10": pm10,
            "no2": no2,
            "so2": so2,
            "co": co,
            "o3": o3,
            "temp": temp,
            "humidity": humidity,
            "wind_speed": wind_speed,
            "telemetry_source": "Live Open-Meteo Station",
            "coordinates": {"lat": lat, "lon": lon}
        }
    except Exception:
        return None


def _save_custom_cities_store() -> None:
    custom_only = {cid: data for cid, data in URBAN_PROFILES.items() if cid not in DEFAULT_CITY_IDS}
    os.makedirs(os.path.dirname(CUSTOM_CITIES_FILE), exist_ok=True)
    with open(CUSTOM_CITIES_FILE, "w", encoding="utf-8") as fh:
        json.dump(custom_only, fh, indent=2)


def load_custom_cities() -> None:
    if not os.path.isfile(CUSTOM_CITIES_FILE):
        return
    try:
        with open(CUSTOM_CITIES_FILE, "r", encoding="utf-8") as fh:
            stored = json.load(fh)
        if isinstance(stored, dict):
            for cid, profile in stored.items():
                if isinstance(profile, dict) and cid not in DEFAULT_CITY_IDS:
                    URBAN_PROFILES[cid] = profile
    except Exception:
        pass


def add_or_update_custom_city(
    name: str,
    country: Optional[str] = None,
    custom_aqi: Optional[int] = None,
    custom_pm25: Optional[float] = None
) -> Tuple[str, Dict[str, Any]]:
    """Add any user-requested city using live Open-Meteo telemetry or synthetic regional profile."""
    clean_name = name.strip()
    city_id = _slugify_city_id(clean_name)
    if city_id in DEFAULT_CITY_IDS:
        city_id = f"{city_id}_custom"

    live = _lookup_live_city_telemetry(clean_name, country)
    if live:
        profile = live
    else:
        # Deterministic realistic baseline fallback when offline or geocoder unavailable
        seed = sum(ord(ch) for ch in clean_name)
        base_pm = float(custom_pm25) if custom_pm25 is not None else round(45.0 + (seed % 140), 1)
        base_aqi = int(custom_aqi) if custom_aqi is not None else min(500, max(35, int(base_pm * 1.45)))
        profile = {
            "name": f"{clean_name} ({country.strip()})" if country and country.strip() else clean_name,
            "country": country.strip() if country and country.strip() else "Custom Region",
            "baseline_aqi": base_aqi,
            "pm25": base_pm,
            "pm10": round(base_pm * 1.4, 1),
            "no2": round(22.0 + (seed % 45), 1),
            "so2": round(5.0 + (seed % 18), 1),
            "co": round(0.6 + ((seed % 20) / 10.0), 1),
            "o3": round(28.0 + (seed % 25), 1),
            "temp": round(4.0 + (seed % 16), 1),
            "humidity": 55 + (seed % 30),
            "wind_speed": round(4.0 + (seed % 10), 1),
            "telemetry_source": "Regional Inversion Estimate"
        }

    # Apply manual overrides if explicitly supplied by the user
    if custom_aqi is not None:
        profile["baseline_aqi"] = max(1, min(500, int(custom_aqi)))
    if custom_pm25 is not None:
        profile["pm25"] = max(1.0, float(custom_pm25))
        if custom_aqi is None:
            profile["baseline_aqi"] = min(500, max(15, int(profile["pm25"] * 1.4)))

    inversion_severity, safe_window = _derive_inversion_metadata(profile["baseline_aqi"], profile["wind_speed"])
    profile["inversion_severity"] = inversion_severity
    profile["safe_ventilation_window"] = safe_window
    profile["dominant_sources"] = [
        "Urban vehicular exhaust",
        "Winter thermal stagnation" if profile["wind_speed"] < 8 else "Regional particulate drift",
        "Residential heating plumes"
    ]

    URBAN_PROFILES[city_id] = profile
    _save_custom_cities_store()
    return city_id, profile


def remove_custom_city(city_id: str) -> bool:
    if city_id in DEFAULT_CITY_IDS or city_id not in URBAN_PROFILES:
        return False
    del URBAN_PROFILES[city_id]
    _save_custom_cities_store()
    return True


load_custom_cities()
