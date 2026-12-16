"""
FastAPI Backend Application for Sewage Treatment Plant (STP) Intelligent Monitoring
Provides comprehensive REST APIs for real-time telemetry, Isolation Forest ML inference,
Explainable AI (XAI) diagnostics, plant threshold management, and CSV/XLSX dataset processing.
"""

import os
import json
import sqlite3
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from fastapi import FastAPI, HTTPException, UploadFile, File, Query, Body, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
import io

from database import (
    get_connection,
    init_db,
    get_all_plants,
    get_plant_thresholds,
    update_plant_thresholds,
    DEFAULT_PLANTS,
    DEFAULT_THRESHOLDS
)
from ml_engine import detector, FEATURE_COLUMNS
from xai_engine import analyze_anomaly, SENSOR_METADATA
from dataset_ingestion import parse_bangalore_workbook

app = FastAPI(
    title="STP AI Anomaly Detection & Intelligent Monitoring API",
    version="2.0.0",
    description="Industrial AI/ML monitoring system for Sewage Treatment Plants in Karnataka"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Schemas ---
class PlantCreate(BaseModel):
    plant_id: str
    plant_name: str
    location: str
    capacity_mld: float
    technology: str
    contact_person: Optional[str] = "Plant Operator"

class ThresholdUpdate(BaseModel):
    thresholds: Dict[str, Dict[str, Any]]

class RetrainRequest(BaseModel):
    contamination: float = 0.08
    random_state: int = 42
    n_estimators: int = 150

class SinglePredictRequest(BaseModel):
    plant_id: str = "STP-BLR-01"
    pH: float = 7.2
    Dissolved_Oxygen: float = 2.8
    Temperature: float = 26.0
    TSS: float = 18.0
    Turbidity: float = 4.5
    Flow_Rate: float = 7500.0
    COD: float = 65.0
    BOD: float = 15.0
    NH3_N: float = 2.5
    Total_Nitrogen: float = 8.0

class ResolveAnomalyRequest(BaseModel):
    notes: Optional[str] = "Checked and resolved on-site by operator"

# --- Startup Event ---
@app.on_event("startup")
def startup_event():
    init_db()

# --- Health Check ---
@app.get("/api/health")
def health():
    return {
        "status": "HEALTHY",
        "timestamp": datetime.now().isoformat(),
        "model_loaded": detector.model is not None,
        "database": "SQLite (Online)"
    }

# --- 1. Main Dashboard Summary ---
@app.get("/api/dashboard/summary")
def get_dashboard_summary():
    conn = get_connection()
    cur = conn.cursor()
    
    # 1. High level metrics
    cur.execute("SELECT COUNT(*) FROM plants;")
    total_plants = cur.fetchone()[0]
    
    cur.execute("SELECT COUNT(*) FROM sensor_readings;")
    total_readings = cur.fetchone()[0]
    
    cur.execute("SELECT COUNT(*) FROM sensor_readings WHERE is_anomaly = 0;")
    normal_readings = cur.fetchone()[0]
    
    cur.execute("SELECT COUNT(*) FROM sensor_readings WHERE is_anomaly = 1;")
    abnormal_readings = cur.fetchone()[0]
    
    cur.execute("SELECT COUNT(*) FROM anomalies WHERE status = 'ACTIVE';")
    active_alerts = cur.fetchone()[0]
    
    rate = round((abnormal_readings / total_readings * 100.0), 2) if total_readings > 0 else 0.0
    
    # 2. Normal vs Abnormal distribution
    distribution = [
        {"name": "Normal Operations", "value": normal_readings, "color": "#10b981"},
        {"name": "Abnormal Deviations", "value": abnormal_readings, "color": "#ef4444"}
    ]
    
    # 3. Severity breakdown
    cur.execute("SELECT severity, COUNT(*) FROM anomalies GROUP BY severity;")
    sev_rows = cur.fetchall()
    severity_breakdown = {r[0]: r[1] for r in sev_rows}
    
    # 4. Sensor-wise anomaly count
    cur.execute("""
    SELECT abnormal_parameter, COUNT(*) as count 
    FROM anomalies 
    GROUP BY abnormal_parameter 
    ORDER BY count DESC;
    """)
    sensor_rows = cur.fetchall()
    sensor_breakdown = [
        {"sensor": SENSOR_METADATA.get(r[0], {}).get("name", r[0]), "parameter": r[0], "count": r[1]}
        for r in sensor_rows
    ]
    
    # 5. Plant-wise anomaly comparison
    cur.execute("""
    SELECT p.plant_id, p.plant_name, p.location, p.technology, p.capacity_mld,
           COUNT(r.id) as total_readings,
           SUM(CASE WHEN r.is_anomaly = 1 THEN 1 ELSE 0 END) as anomalies
    FROM plants p
    LEFT JOIN sensor_readings r ON p.plant_id = r.plant_id
    GROUP BY p.plant_id;
    """)
    plant_rows = cur.fetchall()
    plant_comparison = []
    for r in plant_rows:
        t_r = r["total_readings"] or 0
        a_r = r["anomalies"] or 0
        anom_rate = round((a_r / t_r * 100.0), 2) if t_r > 0 else 0.0
        plant_comparison.append({
            "plant_id": r["plant_id"],
            "plant_name": r["plant_name"],
            "location": r["location"],
            "technology": r["technology"],
            "capacity_mld": r["capacity_mld"],
            "total_readings": t_r,
            "anomalies": a_r,
            "anomaly_rate": anom_rate
        })
        
    # 6. Anomaly trends over time (daily aggregated)
    cur.execute("""
    SELECT SUBSTR(timestamp, 1, 10) as date_val,
           COUNT(*) as total_obs,
           SUM(CASE WHEN is_anomaly = 1 THEN 1 ELSE 0 END) as abnormal_count
    FROM sensor_readings
    GROUP BY date_val
    ORDER BY date_val ASC;
    """)
    trend_rows = cur.fetchall()
    trends = [
        {
            "date": r["date_val"],
            "total": r["total_obs"],
            "anomalies": r["abnormal_count"] or 0,
            "rate": round(((r["abnormal_count"] or 0) / r["total_obs"] * 100.0), 1)
        }
        for r in trend_rows
    ]
    
    # 7. Recent anomaly alerts (last 8)
    cur.execute("""
    SELECT anomaly_id, plant_id, plant_name, location, timestamp,
           sensor_name, abnormal_parameter, observed_value, expected_min, expected_max,
           unit, anomaly_score, severity, rule_explanation, status
    FROM anomalies
    ORDER BY timestamp DESC
    LIMIT 8;
    """)
    recent_alerts = [dict(r) for r in cur.fetchall()]
    
    conn.close()
    
    return {
        "metrics": {
            "total_plants": total_plants,
            "total_readings": total_readings,
            "normal_readings": normal_readings,
            "abnormal_readings": abnormal_readings,
            "active_alerts": active_alerts,
            "anomaly_detection_rate": rate
        },
        "distribution": distribution,
        "severity_breakdown": severity_breakdown,
        "sensor_breakdown": sensor_breakdown,
        "plant_comparison": plant_comparison,
        "trends": trends,
        "recent_alerts": recent_alerts
    }

# --- 2. Sensor Monitoring Real-time & History ---
@app.get("/api/sensors/realtime")
def get_sensors_realtime(plant_id: str = "STP-BLR-01"):
    conn = get_connection()
    cur = conn.cursor()
    
    # Get latest reading for the plant
    cur.execute("""
    SELECT * FROM sensor_readings 
    WHERE plant_id = ? 
    ORDER BY timestamp DESC 
    LIMIT 1;
    """, (plant_id,))
    latest = cur.fetchone()
    
    if not latest:
        # Fallback to any reading
        cur.execute("SELECT * FROM sensor_readings ORDER BY timestamp DESC LIMIT 1;")
        latest = cur.fetchone()
        
    thresholds = get_plant_thresholds(plant_id)
    
    # Fetch last 20 readings for sparklines
    cur.execute("""
    SELECT timestamp, pH, Dissolved_Oxygen, Temperature, TSS, Turbidity,
           Flow_Rate, COD, BOD, NH3_N, Total_Nitrogen, is_anomaly
    FROM sensor_readings
    WHERE plant_id = ?
    ORDER BY timestamp DESC
    LIMIT 20;
    """, (plant_id,))
    recent_readings = [dict(r) for r in cur.fetchall()]
    recent_readings.reverse()
    
    conn.close()
    
    sensor_cards = []
    latest_dict = dict(latest) if latest else {}
    
    for param in FEATURE_COLUMNS:
        meta = SENSOR_METADATA.get(param, {"name": param, "unit": ""})
        thresh = thresholds.get(param, {"min": 0, "max": 100, "unit": meta["unit"]})
        val = latest_dict.get(param, 0.0)
        
        # Determine status
        min_v = thresh["min"]
        max_v = thresh["max"]
        
        if val < min_v or val > max_v:
            status = "ABNORMAL"
        elif (val < min_v * 1.08) or (val > max_v * 0.92):
            status = "WARNING"
        else:
            status = "NORMAL"
            
        # Sparkline values
        sparkline = [float(r.get(param, 0.0)) for r in recent_readings]
        
        sensor_cards.append({
            "param": param,
            "sensor_name": meta["name"],
            "current_reading": round(float(val), 2),
            "unit": thresh.get("unit", meta["unit"]),
            "min_val": min_v,
            "max_val": max_v,
            "status": status,
            "last_updated": latest_dict.get("timestamp", "N/A"),
            "sparkline": sparkline
        })
        
    return {
        "plant_id": plant_id,
        "sensors": sensor_cards,
        "overall_status": latest_dict.get("severity", "NORMAL"),
        "timestamp": latest_dict.get("timestamp", "N/A")
    }

@app.get("/api/sensors/history")
def get_sensor_history(
    param: str = Query("Dissolved_Oxygen", description="Sensor parameter"),
    plant_id: str = Query("STP-BLR-01", description="Plant ID"),
    limit: int = Query(100, description="Number of points")
):
    if param not in FEATURE_COLUMNS:
        raise HTTPException(status_code=400, detail=f"Invalid parameter: {param}")
        
    conn = get_connection()
    cur = conn.cursor()
    
    thresholds = get_plant_thresholds(plant_id)
    thresh = thresholds.get(param, {"min": 0, "max": 100, "unit": ""})
    
    query = f"""
    SELECT timestamp, {param} as value, is_anomaly, anomaly_score, severity
    FROM sensor_readings
    WHERE plant_id = ?
    ORDER BY timestamp DESC
    LIMIT ?;
    """
    cur.execute(query, (plant_id, limit))
    rows = cur.fetchall()
    conn.close()
    
    data = []
    for r in rows:
        data.append({
            "timestamp": r["timestamp"],
            "value": round(float(r["value"]), 2),
            "min_threshold": thresh["min"],
            "max_threshold": thresh["max"],
            "is_anomaly": bool(r["is_anomaly"]),
            "anomaly_score": round(float(r["anomaly_score"]), 3),
            "severity": r["severity"]
        })
    data.reverse()
    
    return {
        "plant_id": plant_id,
        "parameter": param,
        "sensor_name": SENSOR_METADATA.get(param, {}).get("name", param),
        "unit": thresh.get("unit", ""),
        "min_threshold": thresh["min"],
        "max_threshold": thresh["max"],
        "data": data
    }

# --- 3. Anomalies Management & XAI Diagnostics ---
@app.get("/api/anomalies")
def get_anomalies(
    plant_id: Optional[str] = None,
    sensor: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
):
    conn = get_connection()
    cur = conn.cursor()
    
    filters = []
    params = []
    
    if plant_id:
        filters.append("plant_id = ?")
        params.append(plant_id)
    if sensor:
        filters.append("abnormal_parameter = ?")
        params.append(sensor)
    if severity:
        filters.append("severity = ?")
        params.append(severity)
    if status:
        filters.append("status = ?")
        params.append(status)
        
    where_clause = "WHERE " + " AND ".join(filters) if filters else ""
    
    # Count total matching
    count_sql = f"SELECT COUNT(*) FROM anomalies {where_clause};"
    cur.execute(count_sql, params)
    total_count = cur.fetchone()[0]
    
    # Query items
    sql = f"""
    SELECT anomaly_id, reading_id, plant_id, plant_name, location, timestamp,
           sensor_name, abnormal_parameter, observed_value, expected_min, expected_max,
           unit, anomaly_score, severity, rule_explanation, contributing_factors,
           possible_causes, recommendations, status, created_at
    FROM anomalies
    {where_clause}
    ORDER BY timestamp DESC
    LIMIT ? OFFSET ?;
    """
    cur.execute(sql, params + [limit, offset])
    rows = cur.fetchall()
    conn.close()
    
    results = []
    for r in rows:
        d = dict(r)
        d["contributing_factors"] = json.loads(d["contributing_factors"]) if d["contributing_factors"] else []
        d["possible_causes"] = json.loads(d["possible_causes"]) if d["possible_causes"] else []
        d["recommendations"] = json.loads(d["recommendations"]) if d["recommendations"] else []
        results.append(d)
        
    return {
        "total": total_count,
        "limit": limit,
        "offset": offset,
        "anomalies": results
    }

@app.get("/api/anomalies/{anomaly_id}")
def get_anomaly_detail(anomaly_id: str):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM anomalies WHERE anomaly_id = ?;", (anomaly_id,))
    row = cur.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(status_code=404, detail="Anomaly alert not found")
        
    d = dict(row)
    d["contributing_factors"] = json.loads(d["contributing_factors"]) if d["contributing_factors"] else []
    d["possible_causes"] = json.loads(d["possible_causes"]) if d["possible_causes"] else []
    d["recommendations"] = json.loads(d["recommendations"]) if d["recommendations"] else []
    return d

@app.post("/api/anomalies/{anomaly_id}/resolve")
def resolve_anomaly(anomaly_id: str, body: ResolveAnomalyRequest):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
    UPDATE anomalies 
    SET status = 'RESOLVED' 
    WHERE anomaly_id = ?;
    """, (anomaly_id,))
    if cur.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Anomaly not found")
    conn.commit()
    conn.close()
    return {"status": "SUCCESS", "anomaly_id": anomaly_id, "message": "Anomaly marked as RESOLVED"}

# --- 4. STP Plant Management & Configurable Thresholds ---
@app.get("/api/plants")
def list_plants():
    plants = get_all_plants()
    conn = get_connection()
    cur = conn.cursor()
    
    enhanced = []
    for p in plants:
        pid = p["plant_id"]
        cur.execute("SELECT COUNT(*) FROM anomalies WHERE plant_id = ? AND status = 'ACTIVE';", (pid,))
        active_cnt = cur.fetchone()[0]
        cur.execute("SELECT COUNT(*) FROM sensor_readings WHERE plant_id = ?;", (pid,))
        readings_cnt = cur.fetchone()[0]
        
        enhanced.append({
            **p,
            "active_alerts": active_cnt,
            "total_readings": readings_cnt
        })
    conn.close()
    return enhanced

@app.post("/api/plants")
def create_plant(plant: PlantCreate):
    conn = get_connection()
    cur = conn.cursor()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    try:
        cur.execute("""
        INSERT INTO plants (plant_id, plant_name, location, capacity_mld, technology, status, contact_person, created_at)
        VALUES (?, ?, ?, ?, ?, 'OPERATIONAL', ?, ?)
        """, (plant.plant_id, plant.plant_name, plant.location, plant.capacity_mld, plant.technology, plant.contact_person, now_str))
        
        # Seed default thresholds
        base_thresh = DEFAULT_THRESHOLDS.get("STP-BLR-01", {})
        for param, t in base_thresh.items():
            cur.execute("""
            INSERT OR REPLACE INTO plant_thresholds (plant_id, sensor_param, min_val, max_val, unit, description, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (plant.plant_id, param, t["min"], t["max"], t["unit"], t["desc"], now_str))
            
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=400, detail="Plant ID already exists")
    conn.close()
    return {"status": "SUCCESS", "plant_id": plant.plant_id}

@app.get("/api/plants/{plant_id}/thresholds")
def get_thresholds(plant_id: str):
    thresholds = get_plant_thresholds(plant_id)
    if not thresholds:
        raise HTTPException(status_code=404, detail="Plant not found or thresholds not configured")
    return {"plant_id": plant_id, "thresholds": thresholds}

@app.put("/api/plants/{plant_id}/thresholds")
def update_thresholds(plant_id: str, body: ThresholdUpdate):
    update_plant_thresholds(plant_id, body.thresholds)
    return {"status": "SUCCESS", "plant_id": plant_id, "updated": len(body.thresholds)}

# --- 5. Dataset Management (Upload, Preview, Missing Value Handling, Download) ---
@app.get("/api/dataset/preview")
def get_dataset_preview():
    csv_path = os.path.join(os.path.dirname(__file__), "data", "sample_stp_sensor_data_1083.csv")
    if not os.path.exists(csv_path):
        raise HTTPException(status_code=404, detail="Sample dataset not found on disk")
        
    df = pd.read_csv(csv_path)
    
    # Missing value stats
    missing_dict = df.isnull().sum().to_dict()
    
    # Column metadata
    col_info = []
    for col in df.columns:
        col_info.append({
            "name": col,
            "type": str(df[col].dtype),
            "missing": int(missing_dict.get(col, 0))
        })
        
    preview_rows = df.head(50).to_dict(orient="records")
    
    # Summary stats for numerical columns
    num_cols = [c for c in FEATURE_COLUMNS if c in df.columns]
    desc = df[num_cols].describe().round(2).to_dict()
    
    return {
        "filename": "sample_stp_sensor_data_1083.csv",
        "total_observations": len(df),
        "total_columns": len(df.columns),
        "columns": col_info,
        "missing_values": missing_dict,
        "preview": preview_rows,
        "statistics": desc,
        "sample_disclaimer": "Simulated Research Dataset for Demonstration and Validation - Karnataka STPs"
    }

@app.post("/api/dataset/upload")
async def upload_dataset(file: UploadFile = File(...)):
    filename = file.filename or ""
    extension = os.path.splitext(filename)[1].lower()
    if extension not in {".csv", ".xlsx"}:
        raise HTTPException(status_code=400, detail="Only CSV and XLSX files are supported")

    content = await file.read()
    if extension == ".xlsx":
        try:
            df = parse_bangalore_workbook(content)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
    else:
        try:
            df = pd.read_csv(io.StringIO(content.decode("utf-8-sig")))
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")

        missing_features = [col for col in FEATURE_COLUMNS if col not in df.columns]
        if missing_features:
            raise HTTPException(
                status_code=400,
                detail=f"Uploaded CSV is missing mandatory sensor columns: {', '.join(missing_features)}"
            )
        
    # Data cleaning & missing values imputation
    initial_nulls = int(df[FEATURE_COLUMNS].isnull().sum().sum())
    clean_df, stats = detector.clean_and_prepare_data(df)
    
    # Predict anomalies using trained Isolation Forest
    is_anomaly, anomaly_scores, z_scores_list = detector.predict_batch(clean_df)
    
    # Save uploaded file
    safe_filename = os.path.basename(filename)
    stored_filename = safe_filename if extension == ".csv" else f"{safe_filename}.csv"
    save_path = os.path.join(os.path.dirname(__file__), "data", f"uploaded_{stored_filename}")
    clean_df.to_csv(save_path, index=False)
    
    # Record metadata
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
    INSERT INTO datasets (filename, upload_time, row_count, normal_count, abnormal_count, anomaly_rate, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        filename,
        datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        len(clean_df),
        int(np.sum(~is_anomaly)),
        int(np.sum(is_anomaly)),
        round(float(np.mean(is_anomaly) * 100.0), 2),
        "PROCESSED_PREDICTED",
        f"Uploaded {extension[1:].upper()} with {initial_nulls} missing values imputed"
    ))
    conn.commit()
    conn.close()
    
    preview_df = clean_df.head(25).copy()
    preview_df["prediction_label"] = [
        "ABNORMAL" if flag else "NORMAL" for flag in is_anomaly[:len(preview_df)]
    ]
    preview_df["anomaly_score"] = [
        round(float(score), 4) for score in anomaly_scores[:len(preview_df)]
    ]

    return {
        "status": "SUCCESS",
        "filename": filename,
        "total_records": len(clean_df),
        "missing_values_detected_and_imputed": initial_nulls,
        "anomalies_detected": int(np.sum(is_anomaly)),
        "anomaly_rate": round(float(np.mean(is_anomaly) * 100.0), 2),
        "preview": preview_df.to_dict(orient="records")
    }

@app.get("/api/dataset/sample/download")
def download_sample_dataset():
    csv_path = os.path.join(os.path.dirname(__file__), "data", "sample_stp_sensor_data_1083.csv")
    if not os.path.exists(csv_path):
        raise HTTPException(status_code=404, detail="Dataset file not generated")
    return FileResponse(
        csv_path,
        media_type="text/csv",
        filename="sample_stp_sensor_data_1083.csv"
    )

# --- 6. Machine Learning Model Management ---
@app.get("/api/ml/model-info")
def get_model_info():
    return detector.get_model_info()

@app.post("/api/ml/train")
def retrain_model(req: RetrainRequest):
    csv_path = os.path.join(os.path.dirname(__file__), "data", "sample_stp_sensor_data_1083.csv")
    if not os.path.exists(csv_path):
        raise HTTPException(status_code=404, detail="Training data missing")
        
    df = pd.read_csv(csv_path)
    res = detector.train(
        df,
        contamination=req.contamination,
        random_state=req.random_state,
        n_estimators=req.n_estimators
    )
    return res

@app.post("/api/ml/predict-single")
def predict_single(req: SinglePredictRequest):
    reading_dict = {
        "pH": req.pH,
        "Dissolved_Oxygen": req.Dissolved_Oxygen,
        "Temperature": req.Temperature,
        "TSS": req.TSS,
        "Turbidity": req.Turbidity,
        "Flow_Rate": req.Flow_Rate,
        "COD": req.COD,
        "BOD": req.BOD,
        "NH3_N": req.NH3_N,
        "Total_Nitrogen": req.Total_Nitrogen
    }
    
    pred = detector.predict_single(reading_dict)
    thresholds = get_plant_thresholds(req.plant_id)
    
    xai = analyze_anomaly(
        reading_dict=reading_dict,
        plant_thresholds=thresholds,
        anomaly_score=pred["anomaly_score"],
        z_scores=pred["z_scores"]
    )
    
    return {
        "plant_id": req.plant_id,
        "reading": reading_dict,
        "prediction": pred,
        "xai_explanation": xai
    }

# --- 7. Live Telemetry Simulation ---
@app.post("/api/simulation/tick")
def simulation_tick(plant_id: str = "STP-BLR-01", force_anomaly: bool = False):
    """Generates the next simulated live telemetry packet and saves to DB."""
    import random
    thresholds = get_plant_thresholds(plant_id)
    
    if force_anomaly:
        scenario = random.choice(["DO_DROP", "pH_ACID", "TSS_SPIKE", "TURB_HIGH"])
        if scenario == "DO_DROP":
            ph, do, temp, tss, turb, flow, cod, bod, nh3, tn = 7.1, 0.45, 27.2, 22.0, 5.2, 7600.0, 95.0, 32.0, 9.8, 16.5
        elif scenario == "pH_ACID":
            ph, do, temp, tss, turb, flow, cod, bod, nh3, tn = 4.2, 2.5, 26.5, 28.0, 6.8, 7400.0, 140.0, 28.0, 4.2, 11.0
        elif scenario == "TSS_SPIKE":
            ph, do, temp, tss, turb, flow, cod, bod, nh3, tn = 7.3, 2.9, 25.8, 88.0, 38.5, 7800.0, 115.0, 22.0, 3.1, 10.5
        else:
            ph, do, temp, tss, turb, flow, cod, bod, nh3, tn = 7.2, 2.7, 26.0, 65.0, 28.0, 7500.0, 90.0, 20.0, 2.8, 9.5
    else:
        ph = round(7.2 + random.uniform(-0.3, 0.3), 2)
        do = round(2.8 + random.uniform(-0.4, 0.4), 2)
        temp = round(26.0 + random.uniform(-1.0, 1.0), 1)
        tss = round(18.0 + random.uniform(-3.5, 3.5), 1)
        turb = round(4.8 + random.uniform(-0.8, 0.8), 2)
        flow = round(7500.0 + random.uniform(-300.0, 300.0), 1)
        cod = round(68.0 + random.uniform(-8.0, 8.0), 1)
        bod = round(16.0 + random.uniform(-2.5, 2.5), 1)
        nh3 = round(2.6 + random.uniform(-0.4, 0.4), 2)
        tn = round(8.5 + random.uniform(-1.0, 1.0), 2)
        
    reading_dict = {
        "pH": ph, "Dissolved_Oxygen": do, "Temperature": temp, "TSS": tss,
        "Turbidity": turb, "Flow_Rate": flow, "COD": cod, "BOD": bod,
        "NH3_N": nh3, "Total_Nitrogen": tn
    }
    
    pred = detector.predict_single(reading_dict)
    score = pred["anomaly_score"]
    anom_flag = 1 if pred["is_anomaly"] else 0
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn = get_connection()
    cur = conn.cursor()
    
    if anom_flag == 1:
        xai = analyze_anomaly(reading_dict, thresholds, score, pred["z_scores"])
        sev = xai["severity"]
        anom_id = f"ANM-{plant_id}-{int(datetime.now().timestamp())}"
        
        cur.execute("""
        INSERT INTO anomalies (
            anomaly_id, reading_id, plant_id, plant_name, location, timestamp,
            sensor_name, abnormal_parameter, observed_value, expected_min, expected_max,
            unit, anomaly_score, severity, rule_explanation, contributing_factors,
            possible_causes, recommendations, status, created_at
        ) VALUES (?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
        """, (
            anom_id, plant_id, "Karnataka STP", "Karnataka", now_str,
            xai["sensor_name"], xai["primary_parameter"], xai["observed_value"],
            xai["expected_min"], xai["expected_max"], xai["unit"], score, sev,
            xai["rule_explanation"], json.dumps(xai["contributing_factors"]),
            json.dumps(xai["possible_causes"]), json.dumps(xai["recommendations"]), now_str
        ))
    else:
        sev = "NORMAL"
        xai = None
        
    cur.execute("""
    INSERT INTO sensor_readings (
        record_id, plant_id, timestamp, pH, Dissolved_Oxygen, Temperature,
        TSS, Turbidity, Flow_Rate, COD, BOD, NH3_N, Total_Nitrogen,
        is_anomaly, anomaly_score, severity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        f"LIVE-{int(datetime.now().timestamp())}", plant_id, now_str,
        ph, do, temp, tss, turb, flow, cod, bod, nh3, tn,
        anom_flag, score, sev
    ))
    
    conn.commit()
    conn.close()
    
    return {
        "status": "TICK_GENERATED",
        "plant_id": plant_id,
        "timestamp": now_str,
        "is_anomaly": bool(anom_flag),
        "severity": sev,
        "anomaly_score": score,
        "reading": reading_dict,
        "xai": xai
    }

# --- 8. Downloadable Anomaly Reports ---
@app.get("/api/reports/download")
def download_anomaly_report(format: str = Query("csv", description="csv or json")):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
    SELECT anomaly_id, plant_id, plant_name, location, timestamp,
           sensor_name, abnormal_parameter, observed_value, expected_min, expected_max,
           unit, anomaly_score, severity, rule_explanation, status, created_at
    FROM anomalies
    ORDER BY timestamp DESC;
    """)
    rows = cur.fetchall()
    conn.close()
    
    data = [dict(r) for r in rows]
    
    if format.lower() == "json":
        return Response(
            content=json.dumps(data, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": "attachment; filename=stp_anomaly_report.json"}
        )
    else:
        df = pd.DataFrame(data)
        csv_buffer = io.StringIO()
        df.to_csv(csv_buffer, index=False)
        return Response(
            content=csv_buffer.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=stp_anomaly_report.csv"}
        )

# --- 9. Static UI Hosting ---
from fastapi.staticfiles import StaticFiles
frontend_dist = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")

