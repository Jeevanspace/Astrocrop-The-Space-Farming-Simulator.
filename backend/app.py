from fastapi import FastAPI, Depends, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import csv, io

# fixed imports to use package-qualified names
from backend.db import Base, engine, get_db
from backend.models import Crop, Planet, Experiment
from backend.schemas import CropOut, PlanetOut, SimRequest, SimResponse, ExperimentIn, ExperimentOut
from backend.sim_core import simulate_growth
from backend.ml_model import rf_singleton
from backend.seed_data import seed

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AstroCrop API", version="0.3")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed DB with initial data
db_gen = get_db()
db = next(db_gen)
try:
    seed(db)
finally:
    try:
        db_gen.close()
    except:
        pass


@app.get("/ping")
def ping():
    return {"msg": "AstroCrop API running"}


@app.get("/crops", response_model=list[CropOut])
def list_crops(db: Session = Depends(get_db)):
    return db.query(Crop).all()


@app.get("/planets", response_model=list[PlanetOut])
def list_planets(db: Session = Depends(get_db)):
    return db.query(Planet).all()


@app.post("/simulate", response_model=SimResponse)
def simulate(req: SimRequest, db: Session = Depends(get_db)):
    crop = db.query(Crop).get(req.crop_id)
    planet = db.query(Planet).get(req.planet_id)
    if not crop or not planet:
        raise HTTPException(404, "Invalid crop or planet")
    result = simulate_growth(
        crop,
        planet,
        days=req.days,
        params=req.params or {},
        ml_predictor=rf_singleton.predict_mult,
    )
    return result


@app.get("/experiments", response_model=list[ExperimentOut])
def list_experiments(db: Session = Depends(get_db)):
    rows = db.query(Experiment).all()
    return [
        ExperimentOut(
            id=r.id,
            name=r.name,
            crop_id=r.crop_id,
            planet_id=r.planet_id,
            params=r.params,
            results=r.results,
        )
        for r in rows
    ]


@app.post("/experiments", response_model=ExperimentOut)
def create_experiment(data: ExperimentIn, db: Session = Depends(get_db)):
    row = Experiment(
        name=data.name,
        crop_id=data.crop_id,
        planet_id=data.planet_id,
        params=data.params,
        results=data.results,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ExperimentOut(
        id=row.id,
        name=row.name,
        crop_id=row.crop_id,
        planet_id=row.planet_id,
        params=row.params,
        results=row.results,
    )


@app.get("/experiments/{exp_id}", response_model=ExperimentOut)
def get_experiment(exp_id: int, db: Session = Depends(get_db)):
    r = db.query(Experiment).get(exp_id)
    if not r:
        raise HTTPException(404, "Not found")
    return ExperimentOut(
        id=r.id,
        name=r.name,
        crop_id=r.crop_id,
        planet_id=r.planet_id,
        params=r.params,
        results=r.results,
    )


@app.delete("/experiments/{exp_id}")
def delete_experiment(exp_id: int, db: Session = Depends(get_db)):
    r = db.query(Experiment).get(exp_id)
    if not r:
        raise HTTPException(404, "Not found")
    db.delete(r)
    db.commit()
    return {"ok": True}


@app.get("/experiments/export/csv")
def export_all_experiments_csv(db: Session = Depends(get_db)):
    rows = db.query(Experiment).all()
    output = io.StringIO()
    writer = csv.writer(output)

    # header
    writer.writerow(
        ["id", "name", "crop_id", "planet_id", "viability_score", "days", "timeseries_json"]
    )

    for r in rows:
        viability = None
        days = None
        if r.results:
            viability = r.results.get("viability_score")
            days = len(r.results.get("timeseries", []))
        writer.writerow(
            [r.id, r.name, r.crop_id, r.planet_id, viability, days, str(r.results)]
        )

    return Response(content=output.getvalue(), media_type="text/csv")
