from backend.models import Crop, Planet   # <- fixed import
def seed(db):
    if not db.query(Crop).first():
        crops = [
            Crop(name="Wheat", optimal_temp_c_min=15, optimal_temp_c_max=25, temp_tolerance_c=12,
                 light_hours_opt=14, light_hours_tol=6, pressure_kpa_opt=101, pressure_kpa_tol=60,
                 co2_ppm_opt=1200, co2_ppm_tol=2000, soil_ph_opt=6.5, soil_ph_tol=1.5,
                 water_mm_day_opt=5.0, water_mm_day_tol=4.0),
            Crop(name="Potato", optimal_temp_c_min=12, optimal_temp_c_max=22, temp_tolerance_c=14,
                 light_hours_opt=12, light_hours_tol=6, pressure_kpa_opt=101, pressure_kpa_tol=60,
                 co2_ppm_opt=1000, co2_ppm_tol=2500, soil_ph_opt=6.0, soil_ph_tol=1.0,
                 water_mm_day_opt=6.0, water_mm_day_tol=4.0),
            Crop(name="Tomato", optimal_temp_c_min=18, optimal_temp_c_max=26, temp_tolerance_c=10,
                 light_hours_opt=14, light_hours_tol=6, pressure_kpa_opt=101, pressure_kpa_tol=60,
                 co2_ppm_opt=1000, co2_ppm_tol=2000, soil_ph_opt=6.3, soil_ph_tol=0.8,
                 water_mm_day_opt=5.5, water_mm_day_tol=3.5),
            Crop(name="Lettuce", optimal_temp_c_min=10, optimal_temp_c_max=20, temp_tolerance_c=10,
                 light_hours_opt=14, light_hours_tol=6, pressure_kpa_opt=101, pressure_kpa_tol=60,
                 co2_ppm_opt=800, co2_ppm_tol=1500, soil_ph_opt=6.0, soil_ph_tol=1.0,
                 water_mm_day_opt=4.5, water_mm_day_tol=2.5),
        ]
        db.add_all(crops)
    if not db.query(Planet).first():
        planets = [
            Planet(name="Mars", base_temp_c_day=-5, base_temp_c_night=-65, day_length_hours=24.6,
                   gravity_g=0.38, pressure_kpa=0.6, co2_ppm=950000, o2_ppm=1300,
                   radiation_uSv_per_h=240/8760, soil_ph=8.0),
            Planet(name="Moon", base_temp_c_day=120, base_temp_c_night=-170, day_length_hours=708.7,
                   gravity_g=0.16, pressure_kpa=0.0, co2_ppm=0, o2_ppm=0,
                   radiation_uSv_per_h=110/8760, soil_ph=6.8),
        ]
        db.add_all(planets)
    db.commit()
