from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class CropOut(BaseModel):
    id: int
    name: str
    optimal_temp_c_min: float
    optimal_temp_c_max: float
    temp_tolerance_c: float
    light_hours_opt: float
    light_hours_tol: float
    pressure_kpa_opt: float
    pressure_kpa_tol: float
    co2_ppm_opt: float
    co2_ppm_tol: float
    soil_ph_opt: float
    soil_ph_tol: float
    water_mm_day_opt: float
    water_mm_day_tol: float
    class Config:
        orm_mode = True

class PlanetOut(BaseModel):
    id: int
    name: str
    base_temp_c_day: float
    base_temp_c_night: float
    day_length_hours: float
    gravity_g: float
    pressure_kpa: float
    co2_ppm: float
    o2_ppm: float
    radiation_uSv_per_h: float
    soil_ph: float
    class Config:
        orm_mode = True

class SimRequest(BaseModel):
    crop_id: int
    planet_id: int
    days: int = 90
    params: Optional[Dict[str, Any]] = None

class SimPoint(BaseModel):
    day: int
    biomass: float
    stress: float
    notes: Optional[str] = None

class SimResponse(BaseModel):
    viability_score: float
    timeseries: List[SimPoint]
    notes: Optional[str] = None

class ExperimentIn(BaseModel):
    name: str
    crop_id: int
    planet_id: int
    params: Dict[str, Any]
    results: Dict[str, Any]

class ExperimentOut(ExperimentIn):
    id: int
    class Config:
        orm_mode = True
