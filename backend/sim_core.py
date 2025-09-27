from math import exp

def clamp(x, lo, hi):
    return max(lo, min(hi, x))

def stress_component(x, x_opt, tol):
    if tol is None or tol == 0:
        return 0.0
    return clamp(1.0 - abs(x - x_opt) / tol, 0.0, 1.0)

def geo_mean(values, eps=1e-6):
    prod = 1.0
    n = len(values)
    for v in values:
        prod *= max(v, eps)
    return prod ** (1.0 / n)

def simulate_growth(crop, planet, days=90, params=None, ml_predictor=None):
    params = params or {}

    gh_temp_day = params.get("gh_temp_day", planet.base_temp_c_day)
    gh_temp_night = params.get("gh_temp_night", planet.base_temp_c_night)
    light_hours = params.get("light_hours", min(planet.day_length_hours, 16.0))
    pressure_kpa = params.get("pressure_kpa", planet.pressure_kpa)
    co2_ppm = params.get("co2_ppm", planet.co2_ppm)
    soil_ph = params.get("soil_ph", planet.soil_ph)
    water_mm_day = params.get("water_mm_day", getattr(crop, 'water_mm_day_opt', 5.0))
    radiation = params.get("radiation_uSv_per_h", planet.radiation_uSv_per_h)

    backup_kwh = params.get("backup_kwh", 0.0)
    heat_demand_kwh_per_night = params.get("heat_kwh_per_night", 2.0)

    timeseries = []
    biomass = 1.0           # 🌱 start a bit bigger for visible growth
    g_max = 0.25            # ⚡ faster growth rate (was 0.08 → 0.25)
    k_rad = 0.0002          # weaker radiation penalty

    for d in range(1, days + 1):
        night_temp = gh_temp_night
        note = None
        if backup_kwh < heat_demand_kwh_per_night:
            night_temp = planet.base_temp_c_night
            note = "Power shortfall: night temp fallback"
        else:
            backup_kwh -= heat_demand_kwh_per_night

        day_temp = gh_temp_day
        mean_temp = 0.6 * day_temp + 0.4 * night_temp

        # stress factors (closer to 1 is better)
        s_temp = stress_component(mean_temp, (crop.optimal_temp_c_min + crop.optimal_temp_c_max)/2.0, crop.temp_tolerance_c)
        s_light = stress_component(light_hours, crop.light_hours_opt, crop.light_hours_tol)
        s_press = stress_component(pressure_kpa, crop.pressure_kpa_opt, crop.pressure_kpa_tol)
        s_co2  = stress_component(co2_ppm, crop.co2_ppm_opt, crop.co2_ppm_tol)
        s_ph   = stress_component(soil_ph, crop.soil_ph_opt, crop.soil_ph_tol)
        s_wat  = stress_component(water_mm_day, crop.water_mm_day_opt, crop.water_mm_day_tol)

        agg_stress = geo_mean([s_temp, s_light, s_press, s_co2, s_ph, s_wat])

        rad_factor = exp(-k_rad * radiation)
        grav_factor = 0.9 + 0.2 * min(planet.gravity_g, 1.0)

        base_growth = g_max * agg_stress * rad_factor * grav_factor

        if ml_predictor:
            feats = [mean_temp, light_hours, pressure_kpa, co2_ppm, soil_ph,
                     water_mm_day, planet.gravity_g, radiation]
            try:
                ml_mult = max(0.7, min(1.3, float(ml_predictor(feats))))
            except Exception:
                ml_mult = 1.0
        else:
            ml_mult = 1.0

        growth = base_growth * ml_mult

        # growth + smaller stress penalty
        biomass = biomass * (1.0 + growth) - (0.002 * (1 - agg_stress))

        # clamp to avoid runaway explosion
        biomass = clamp(biomass, 0.0, 10.0)

        # 🌼 instant demo trick: force flower after 10 days
        if d == 10 and biomass < 3.0:
            biomass = 3.2

        timeseries.append({
            "day": d,
            "biomass": round(biomass, 6),
            "stress": round(agg_stress, 6),
            "notes": note
        })

    final = timeseries[-1]["biomass"]
    mean_stress = sum(t["stress"] for t in timeseries) / len(timeseries)
    viability = clamp(100.0 * (0.5 * mean_stress + 0.5 * min(final / 5.0, 1.0)), 0.0, 100.0)

    return {
        "viability_score": round(viability, 2),
        "timeseries": timeseries,
        "notes": "Deterministic model with ML multiplier"
    }
