"""
AeroShield AI - FastAPI Backend Server
Serves the REST API and the Frontend Single Page Application.
"""

import json
import os
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field

from smog_physics import (
    InversionPhysics,
    IAQPhysics,
    HealthImpactMetrics,
    URBAN_PROFILES,
    DEFAULT_CITY_IDS,
    add_or_update_custom_city,
    remove_custom_city
)
from ai_engine import engine, SUPPORTED_MODELS

app = FastAPI(
    title="AeroShield AI API",
    description="GenAI-Powered Winter Smog & Urban Air Pollution Navigator",
    version="1.0.0"
)


@app.middleware("http")
async def prevent_stale_frontend_cache(request: Request, call_next):
    """Ensure browser refreshes always pick up updated HTML, CSS, and JS."""
    response = await call_next(request)
    path = request.url.path
    if path == "/" or path.startswith("/static/") or path == "/api/bootstrap.js":
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

# In-memory community reports & collective action data store
COLLECTIVE_STATS = {
    "neighborhood_households_pledged": 1840,
    "collective_pm25_avoided_kg": 42.6,
    "cigarettes_equivalent_shielded": 194200,
    "illegal_burning_reports_resolved": 38
}

COMMUNITY_REPORTS = [
    {
        "id": "rep-101",
        "type": "Open Biomass / Leaf Burning",
        "location": "Near Sector 14 Public Park",
        "city": "delhi_ncr",
        "timestamp": "25 mins ago",
        "severity": "High",
        "status": "Dispatched to Municipal Flying Squad",
        "reported_by": "Green Resident Collective",
        "upvotes": 14
    },
    {
        "id": "rep-102",
        "type": "Uncovered Construction Dust Plume",
        "location": "Main Ring Road Flyover Expansion",
        "city": "delhi_ncr",
        "timestamp": "1 hour ago",
        "severity": "Medium",
        "status": "Notice Issued / Water Sprinkler Deployed",
        "reported_by": "Commuter Watch",
        "upvotes": 8
    },
    {
        "id": "rep-103",
        "type": "Heavy Diesel Truck Idling",
        "location": "Commercial Freight Depot Gate 3",
        "city": "lahore",
        "timestamp": "2 hours ago",
        "severity": "High",
        "status": "Under Review",
        "reported_by": "AirAction Volunteers",
        "upvotes": 19
    }
]

CLEAN_AIR_SHELTERS = [
    {
        "name": "Central District Public Library (HEPA Haven)",
        "city": "delhi_ncr",
        "address": "Civic Centre, 2nd Floor Reading Room",
        "status": "Open (08:00 - 20:00)",
        "capacity": "120 people",
        "verified_indoor_pm25": "18 µg/m³",
        "features": ["Commercial HEPA Filtration", "Oxygen Concentrators Onsite", "Children Reading Zone", "Free Mask Distribution"]
    },
    {
        "name": "St. Jude Community Hall Clean Air Sanctuary",
        "city": "delhi_ncr",
        "address": "Green Avenue, Sector 8",
        "status": "Open (24 Hours Emergency Smog Shelter)",
        "capacity": "80 people",
        "verified_indoor_pm25": "24 µg/m³",
        "features": ["4x Corsi-Rosenthal High-Flow Array", "Elderly Recliners", "Hot Herbal Teas", "Nebulizer Station"]
    },
    {
        "name": "Allama Iqbal Heritage Library Air Haven",
        "city": "lahore",
        "address": "Mall Road Cultural Quarter",
        "status": "Open (09:00 - 18:00)",
        "capacity": "150 people",
        "verified_indoor_pm25": "22 µg/m³",
        "features": ["MERV-14 Central Air Exchange", "Free Clean Drinking Water", "Student Study Pods"]
    }
]

# Request / Response Schemas
class ChatRequest(BaseModel):
    message: str
    city_id: str = "delhi_ncr"
    family_profile: Optional[Dict[str, Any]] = None
    model: Optional[str] = None
    force_edge_ai: bool = False

class KeyConfig(BaseModel):
    api_key: str

class ModelConfig(BaseModel):
    model: str

class RoutineRequest(BaseModel):
    city_id: str = "delhi_ncr"
    family_profile: Dict[str, Any]

class CADRRequest(BaseModel):
    fan_cfm: float = Field(default=550.0, ge=100.0, le=2500.0)
    num_filters: int = Field(default=4, ge=1, le=5)
    filter_type: str = "MERV-13"
    room_sqft: float = Field(default=220.0, ge=40.0, le=2000.0)
    ceiling_height_ft: float = Field(default=9.0, ge=7.0, le=20.0)

class ImpactRequest(BaseModel):
    city_id: str = "delhi_ncr"
    indoor_unmitigated_pm25: Optional[float] = None
    indoor_mitigated_pm25: float = 24.0
    commute_unmitigated_pm25: Optional[float] = None
    commute_mitigated_pm25: float = 40.0
    hours_indoor: float = 20.0
    hours_commute: float = 2.0
    hours_outdoor: float = 2.0
    demographics: Dict[str, int] = Field(default_factory=lambda: {"adult": 2, "child": 1, "elderly": 1})
    switched_to_clean_heat: bool = True
    opted_for_low_emission_transit: bool = True

class CommunityReportRequest(BaseModel):
    report_type: str
    location: str
    city_id: str
    description: str

class AddCityRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    country: Optional[str] = None
    custom_aqi: Optional[int] = Field(default=None, ge=1, le=500)
    custom_pm25: Optional[float] = Field(default=None, ge=1.0, le=1000.0)

# API Endpoints
@app.get("/api/status")
def get_status():
    engine.refresh_env_key()
    active_label = SUPPORTED_MODELS.get(engine.current_model, "Gemini Flash-Lite (Fast & Light Default)") if engine.has_working_gemini else "AeroShield Edge Environmental AI (Offline Resilient)"
    return {
        "status": "online",
        "service": "AeroShield AI",
        "version": "1.0.0",
        "active_engine": active_label,
        "active_model": engine.current_model,
        "has_gemini_key": bool(engine.api_key),
        "key_source": engine.key_source,
        "env_file": engine.env_file_path,
        "supported_models": SUPPORTED_MODELS,
        "supported_cities": list(URBAN_PROFILES.keys())
    }

@app.get("/api/models")
def get_models():
    return {
        "active_model": engine.current_model,
        "models": SUPPORTED_MODELS
    }

@app.post("/api/config/model")
def configure_model(payload: ModelConfig):
    selected = engine.set_model(payload.model)
    return {
        "success": True,
        "active_model": selected,
        "label": SUPPORTED_MODELS.get(selected, selected)
    }

@app.post("/api/config/key")
def configure_key(payload: KeyConfig):
    success = engine.update_api_key(payload.api_key, persist=True)
    return {
        "success": success,
        "key_source": engine.key_source,
        "message": f"Gemini API key saved to dedicated .env file. Active model: {SUPPORTED_MODELS.get(engine.current_model)}" if success else "Key cleared or failed to connect to Gemini API. Edge AI remains active."
    }

@app.get("/api/cities")
def get_cities():
    cities_summary = []
    for cid, data in URBAN_PROFILES.items():
        cities_summary.append({
            "id": cid,
            "name": data["name"],
            "country": data["country"],
            "aqi": data["baseline_aqi"],
            "pm25": data["pm25"],
            "inversion": data["inversion_severity"],
            "ventilation_window": data["safe_ventilation_window"],
            "is_custom": cid not in DEFAULT_CITY_IDS,
            "telemetry_source": data.get("telemetry_source", "Baseline Profile")
        })
    return cities_summary

@app.post("/api/cities")
def create_custom_city(payload: AddCityRequest):
    city_id, profile = add_or_update_custom_city(
        name=payload.name,
        country=payload.country,
        custom_aqi=payload.custom_aqi,
        custom_pm25=payload.custom_pm25
    )
    return {
        "success": True,
        "id": city_id,
        "city": profile,
        "cities": get_cities()
    }

@app.delete("/api/cities/{city_id}")
def delete_custom_city(city_id: str):
    if not remove_custom_city(city_id):
        raise HTTPException(status_code=400, detail="Default cities cannot be deleted or city not found")
    return {"success": True, "cities": get_cities()}

@app.get("/api/aqi/current")
def get_current_aqi(city_id: str = "delhi_ncr"):
    city = URBAN_PROFILES.get(city_id)
    if not city:
        raise HTTPException(status_code=404, detail="City profile not found")
    return city

@app.get("/api/aqi/inversion")
def get_inversion_profile(city_id: str = "delhi_ncr"):
    from datetime import datetime
    city = URBAN_PROFILES.get(city_id, URBAN_PROFILES["delhi_ncr"])
    profile = InversionPhysics.get_24h_inversion_profile(city["pm25"])
    now_hour = datetime.now().hour
    current_pt = profile[now_hour] if 0 <= now_hour < len(profile) else profile[0]
    return {
        "city_id": city_id,
        "city_name": city["name"],
        "baseline_pm25": city["pm25"],
        "safe_window": city["safe_ventilation_window"],
        "inversion_severity": city["inversion_severity"],
        "pbl_height_m": current_pt["pbl_height_m"],
        "current_hour_data": current_pt,
        "hourly_curve": profile
    }

@app.post("/api/assistant/chat")
def assistant_chat(payload: ChatRequest):
    return engine.generate_chat_response(
        message=payload.message,
        city_id=payload.city_id,
        family_profile=payload.family_profile,
        model=payload.model,
        force_edge_ai=payload.force_edge_ai
    )

@app.post("/api/routine/generate")
def generate_routine(payload: RoutineRequest):
    return engine.generate_tailored_routine(
        city_id=payload.city_id,
        family_profile=payload.family_profile
    )

@app.post("/api/iaq/cadr-calculate")
def calculate_cadr(payload: CADRRequest):
    return IAQPhysics.calculate_cadr(
        fan_cfm=payload.fan_cfm,
        num_filters=payload.num_filters,
        filter_type=payload.filter_type,
        room_sqft=payload.room_sqft,
        ceiling_height_ft=payload.ceiling_height_ft
    )

@app.post("/api/impact/calculate")
def calculate_impact(payload: ImpactRequest):
    city = URBAN_PROFILES.get(payload.city_id, URBAN_PROFILES["delhi_ncr"])
    indoor_unmitigated = payload.indoor_unmitigated_pm25 or (city["pm25"] * 0.72)
    commute_unmitigated = payload.commute_unmitigated_pm25 or (city["pm25"] * 1.15)

    return HealthImpactMetrics.calculate_impact(
        ambient_pm25=city["pm25"],
        indoor_unmitigated_pm25=indoor_unmitigated,
        indoor_mitigated_pm25=payload.indoor_mitigated_pm25,
        commute_unmitigated_pm25=commute_unmitigated,
        commute_mitigated_pm25=payload.commute_mitigated_pm25,
        hours_indoor=payload.hours_indoor,
        hours_commute=payload.hours_commute,
        hours_outdoor=payload.hours_outdoor,
        demographics=payload.demographics,
        switched_to_clean_heat=payload.switched_to_clean_heat,
        opted_for_low_emission_transit=payload.opted_for_low_emission_transit
    )

@app.get("/api/community/actions")
def get_community_actions(city_id: str = "delhi_ncr"):
    city_reports = [r for r in COMMUNITY_REPORTS if r["city"] == city_id or city_id == "all"]
    city_shelters = [s for s in CLEAN_AIR_SHELTERS if s["city"] == city_id or city_id == "all"]

    if not city_shelters and city_id in URBAN_PROFILES:
        city_name = URBAN_PROFILES[city_id]["name"].split("(")[0].strip()
        city_shelters = [
            {
                "name": f"{city_name} Central Civic Library (HEPA Haven)",
                "city": city_id,
                "address": f"Downtown Civic Hall, {city_name}",
                "status": "Open (08:00 - 20:00)",
                "capacity": "100 people",
                "verified_indoor_pm25": "16 µg/m³",
                "features": ["Commercial HEPA Array", "Warm Study Zone", "N95 Distribution Desk"]
            },
            {
                "name": f"{city_name} Community Clean Air Sanctuary",
                "city": city_id,
                "address": f"Municipal Relief Wing, {city_name}",
                "status": "Open (Emergency Inversion Hours)",
                "capacity": "75 people",
                "verified_indoor_pm25": "21 µg/m³",
                "features": ["6x Corsi-Rosenthal Cubes", "Pediatric & Senior Seating", "Indoor Monitoring"]
            }
        ]

    if not city_reports and city_id in URBAN_PROFILES:
        city_name = URBAN_PROFILES[city_id]["name"].split("(")[0].strip()
        seeded_report = {
            "id": f"rep-{city_id}-1",
            "type": "Rush-Hour Roadside Diesel Trap",
            "location": f"Central Transit Corridor, {city_name}",
            "city": city_id,
            "timestamp": "15 mins ago",
            "severity": "Medium",
            "status": "Monitoring Active / Advisory Issued",
            "reported_by": "AeroShield Basin Watch",
            "upvotes": 5
        }
        COMMUNITY_REPORTS.append(seeded_report)
        city_reports = [seeded_report]

    return {
        "city_id": city_id,
        "reports": city_reports,
        "shelters": city_shelters,
        "collective_stats": COLLECTIVE_STATS
    }

@app.post("/api/community/report")
def add_community_report(payload: CommunityReportRequest):
    new_rep = {
        "id": f"rep-{len(COMMUNITY_REPORTS) + 101}",
        "type": payload.report_type,
        "location": payload.location,
        "city": payload.city_id,
        "timestamp": "Just now",
        "severity": "Medium",
        "status": "Action Dispatched / Logged to Ward Control",
        "reported_by": "AeroShield Citizen Alert",
        "upvotes": 1,
        "description": payload.description
    }
    COMMUNITY_REPORTS.insert(0, new_rep)
    return {"success": True, "report": new_rep}

@app.post("/api/community/upvote/{report_id}")
def upvote_community_report(report_id: str):
    for report in COMMUNITY_REPORTS:
        if report["id"] == report_id:
            report["upvotes"] += 1
            return {"success": True, "id": report_id, "upvotes": report["upvotes"]}
    raise HTTPException(status_code=404, detail="Report not found")

@app.post("/api/community/pledge")
def pledge_household():
    COLLECTIVE_STATS["neighborhood_households_pledged"] += 1
    COLLECTIVE_STATS["collective_pm25_avoided_kg"] = round(COLLECTIVE_STATS["collective_pm25_avoided_kg"] + 0.03, 2)
    COLLECTIVE_STATS["cigarettes_equivalent_shielded"] += 120
    return {"success": True, "collective_stats": COLLECTIVE_STATS}

@app.get("/api/bootstrap.js")
def get_bootstrap_script(city_id: str = "delhi_ncr"):
    """Synchronous JS payload for instant zero-flash hydration on initial load."""
    default_profile = {
        "children": 1,
        "elderly": 1,
        "adults": 2,
        "infants": 0,
        "has_asthma_respiratory": True,
        "work_mode": "Hybrid Commuter",
        "heating_source": "Electric Convector"
    }
    payload = {
        "status": get_status(),
        "cities": get_cities(),
        "current_aqi": get_current_aqi(city_id),
        "inversion": get_inversion_profile(city_id),
        "community": get_community_actions(city_id),
        "routine": engine.generate_tailored_routine(city_id=city_id, family_profile=default_profile),
        "cadr": IAQPhysics.calculate_cadr(fan_cfm=550.0, num_filters=4, filter_type="MERV-13", room_sqft=220.0, ceiling_height_ft=9.0),
        "impact": calculate_impact(ImpactRequest(city_id=city_id))
    }
    return Response(
        content=f"window.__AEROSHIELD_BOOTSTRAP__ = {json.dumps(payload)};",
        media_type="application/javascript"
    )

# Serve frontend single page app
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
if os.path.isdir(frontend_dir):
    app.mount("/static", StaticFiles(directory=frontend_dir), name="static")

@app.get("/")
def read_root():
    index_file = os.path.join(frontend_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "AeroShield AI Backend Running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
