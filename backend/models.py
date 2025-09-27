from sqlalchemy import Column, Integer, String, Float, JSON, DateTime
from datetime import datetime
from backend.db import Base   # <- fixed import

class Crop(Base):
    __tablename__ = "crops"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    optimal_temp_c_min = Column(Float)
    optimal_temp_c_max = Column(Float)
    temp_tolerance_c = Column(Float)
    light_hours_opt = Column(Float)
    light_hours_tol = Column(Float)
    pressure_kpa_opt = Column(Float)
    pressure_kpa_tol = Column(Float)
    co2_ppm_opt = Column(Float)
    co2_ppm_tol = Column(Float)
    soil_ph_opt = Column(Float)
    soil_ph_tol = Column(Float)
    water_mm_day_opt = Column(Float)
    water_mm_day_tol = Column(Float)

class Planet(Base):
    __tablename__ = "planets"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    base_temp_c_day = Column(Float)
    base_temp_c_night = Column(Float)
    day_length_hours = Column(Float)
    gravity_g = Column(Float)
    pressure_kpa = Column(Float)
    co2_ppm = Column(Float)
    o2_ppm = Column(Float)
    radiation_uSv_per_h = Column(Float)
    soil_ph = Column(Float)

class Experiment(Base):
    __tablename__ = "experiments"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    crop_id = Column(Integer)
    planet_id = Column(Integer)
    params = Column(JSON)
    results = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
