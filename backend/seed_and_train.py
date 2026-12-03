"""
Seed database and train the initial Isolation Forest model
using the 1,083 simulated observations dataset.
"""

import os
import json
import pandas as pd
from datetime import datetime
from database import get_connection, init_db, get_plant_thresholds, DEFAULT_PLANTS
from ml_engine import detector, FEATURE_COLUMNS
from xai_engine import analyze_anomaly, SENSOR_METADATA

def run_seed_and_train():
    print("[Seed & Train] Initializing SQLite database...")
    init_db()
    
    csv_path = os.path.join(os.path.dirname(__file__), "data", "sample_stp_sensor_data_1083.csv")
    if not os.path.exists(csv_path):
        print("[Seed & Train] Generating synthetic dataset first...")
        from dataset_generator import generate_stp_dataset
        generate_stp_dataset(1083, output_csv=csv_path)
        
    df = pd.read_csv(csv_path)
    print(f"[Seed & Train] Loaded {len(df)} records from {csv_path}")
    
    # Train Isolation Forest model
    print("[Seed & Train] Training Isolation Forest model on sensor features...")
    train_res = detector.train(df, contamination=0.082, random_state=42, n_estimators=150)
    print(f"[Seed & Train] Training complete! Detected anomalies: {train_res['metadata']['total_detected_anomalies']} ({train_res['metadata']['anomaly_rate']}%)")
    
    # Run batch prediction and compute z-scores
    is_anomaly, anomaly_scores, z_scores_list = detector.predict_batch(df)
    
    conn = get_connection()
    cur = conn.cursor()
    
    # Clear existing readings & anomalies before fresh ingest
    cur.execute("DELETE FROM sensor_readings;")
    cur.execute("DELETE FROM anomalies;")
    cur.execute("DELETE FROM datasets;")
    
    # Cache plant thresholds
    thresholds_cache = {}
    plant_names_cache = {p["plant_id"]: p for p in DEFAULT_PLANTS}
    for p in DEFAULT_PLANTS:
        thresholds_cache[p["plant_id"]] = get_plant_thresholds(p["plant_id"])
        
    abnormal_count = 0
    normal_count = 0
    anomaly_rows = []
    reading_rows = []
    
    for i in range(len(df)):
        row = df.iloc[i]
        plant_id = str(row["plant_id"])
        plant_info = plant_names_cache.get(plant_id, {"plant_name": plant_id, "location": "Karnataka"})
        ts = str(row["timestamp"])
        rec_id = str(row.get("record_id", f"REC-{i+1:05d}"))
        
        ph = float(row["pH"])
        do = float(row["Dissolved_Oxygen"])
        temp = float(row["Temperature"])
        tss = float(row["TSS"])
        turb = float(row["Turbidity"])
        flow = float(row["Flow_Rate"])
        cod = float(row["COD"])
        bod = float(row["BOD"])
        nh3 = float(row["NH3_N"])
        tn = float(row["Total_Nitrogen"])
        
        anom_flag = int(is_anomaly[i])
        score = float(anomaly_scores[i])
        z_dict = z_scores_list[i]
        
        reading_dict = {
            "pH": ph,
            "Dissolved_Oxygen": do,
            "Temperature": temp,
            "TSS": tss,
            "Turbidity": turb,
            "Flow_Rate": flow,
            "COD": cod,
            "BOD": bod,
            "NH3_N": nh3,
            "Total_Nitrogen": tn
        }
        
        plant_thresh = thresholds_cache.get(plant_id, {})
        
        if anom_flag == 1:
            abnormal_count += 1
            xai = analyze_anomaly(reading_dict, plant_thresh, score, z_dict)
            sev = xai["severity"]
            anom_id = f"ANM-{plant_id}-{i+1:05d}"
            
            anomaly_rows.append((
                anom_id,
                i + 1,
                plant_id,
                plant_info["plant_name"],
                plant_info["location"],
                ts,
                xai["sensor_name"],
                xai["primary_parameter"],
                xai["observed_value"],
                xai["expected_min"],
                xai["expected_max"],
                xai["unit"],
                score,
                sev,
                xai["rule_explanation"],
                json.dumps(xai["contributing_factors"]),
                json.dumps(xai["possible_causes"]),
                json.dumps(xai["recommendations"]),
                "ACTIVE",
                datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            ))
        else:
            normal_count += 1
            sev = "NORMAL"
            
        reading_rows.append((
            rec_id,
            plant_id,
            ts,
            ph,
            do,
            temp,
            tss,
            turb,
            flow,
            cod,
            bod,
            nh3,
            tn,
            anom_flag,
            score,
            sev
        ))
        
    print(f"[Seed & Train] Inserting {len(reading_rows)} sensor readings into database...")
    cur.executemany("""
    INSERT INTO sensor_readings (
        record_id, plant_id, timestamp, pH, Dissolved_Oxygen, Temperature,
        TSS, Turbidity, Flow_Rate, COD, BOD, NH3_N, Total_Nitrogen,
        is_anomaly, anomaly_score, severity
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, reading_rows)
    
    print(f"[Seed & Train] Inserting {len(anomaly_rows)} detected anomalies with XAI explanations...")
    cur.executemany("""
    INSERT INTO anomalies (
        anomaly_id, reading_id, plant_id, plant_name, location, timestamp,
        sensor_name, abnormal_parameter, observed_value, expected_min, expected_max,
        unit, anomaly_score, severity, rule_explanation, contributing_factors,
        possible_causes, recommendations, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, anomaly_rows)
    
    # Record dataset in datasets table
    cur.execute("""
    INSERT INTO datasets (filename, upload_time, row_count, normal_count, abnormal_count, anomaly_rate, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        "sample_stp_sensor_data_1083.csv",
        datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        len(df),
        normal_count,
        abnormal_count,
        round(float(abnormal_count / len(df) * 100.0), 2),
        "ACTIVE_TRAINED",
        "Baseline 1,083-record simulated STP dataset representing Karnataka STPs"
    ))
    
    conn.commit()
    conn.close()
    print("[Seed & Train] Complete! SQLite database is primed with readings, trained ML model, and XAI alerts.")

if __name__ == "__main__":
    run_seed_and_train()
