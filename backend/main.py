"""
AeroShield AI - FastAPI Backend Server
Serves the REST API and the Frontend Single Page Application.
"""

import os
from typing import Dict, Any, List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from smog_physics import InversionPhysics, IAQPhysics, HealthImpactMetrics, URBAN_PROFILES
from ai_engine import engine, SUPPORTED_MODELS

app = FastAPI(
    title="AeroShield AI API",
    description="GenAI-Powered Winter Smog & Urban Air Pollution Navigator",
    version="1.0.0"
)

# In-memory community reports & collective action data store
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
    model: Optional[str] = "gemini-2.5-pro"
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

# API Endpoints
@app.get("/api/status")
def get_status():
    active_label = SUPPORTED_MODELS.get(engine.current_model, "Google Gemini 2.5 Pro") if engine.has_working_gemini else "AeroShield Edge Environmental AI (Offline Resilient)"
    return {
        "status": "online",
        "service": "AeroShield AI",
        "version": "1.0.0",
        "active_engine": active_label,
        "active_model": engine.current_model,
        "has_gemini_key": bool(engine.api_key),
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
    success = engine.update_api_key(payload.api_key)
    return {
        "success": success,
        "message": f"Gemini API key updated successfully. Active flagship model: {SUPPORTED_MODELS.get(engine.current_model)}" if success else "Key set, but failed to connect to Gemini API. Edge AI remains active."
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
            "ventilation_window": data["safe_ventilation_window"]
        })
    return cities_summary

@app.get("/api/aqi/current")
def get_current_aqi(city_id: str = "delhi_ncr"):
    city = URBAN_PROFILES.get(city_id)
    if not city:
        raise HTTPException(status_code=404, detail="City profile not found")
    return city

@app.get("/api/aqi/inversion")
def get_inversion_profile(city_id: str = "delhi_ncr"):
    city = URBAN_PROFILES.get(city_id, URBAN_PROFILES["delhi_ncr"])
    profile = InversionPhysics.get_24h_inversion_profile(city["pm25"])
    return {
        "city_id": city_id,
        "city_name": city["name"],
        "baseline_pm25": city["pm25"],
        "safe_window": city["safe_ventilation_window"],
        "inversion_severity": city["inversion_severity"],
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
    return {
        "city_id": city_id,
        "reports": city_reports or COMMUNITY_REPORTS,
        "shelters": city_shelters or CLEAN_AIR_SHELTERS,
        "collective_stats": {
            "neighborhood_households_pledged": 1840,
            "collective_pm25_avoided_kg": 42.6,
            "cigarettes_equivalent_shielded": 194200,
            "illegal_burning_reports_resolved": 38
        }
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
