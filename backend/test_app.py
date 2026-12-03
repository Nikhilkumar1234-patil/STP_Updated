"""
Automated End-to-End System Integration Test
Validates all FastAPI REST endpoints, ML model inference, XAI logic, and Static UI hosting.
"""

import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(__file__))

from fastapi.testclient import TestClient
from main import app

def run_tests():
    client = TestClient(app)
    
    print("=" * 60)
    print("Running STP Anomaly Monitoring End-to-End Tests")
    print("=" * 60)
    
    # 1. Health
    r = client.get("/api/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    print("[PASS] 1. GET /api/health:", r.json()["status"])
    
    # 2. Dashboard Summary
    r = client.get("/api/dashboard/summary")
    assert r.status_code == 200, f"Dashboard summary failed: {r.text}"
    summary = r.json()
    metrics = summary["metrics"]
    print(f"[PASS] 2. GET /api/dashboard/summary: {metrics['total_plants']} plants, {metrics['total_readings']} readings, {metrics['abnormal_readings']} anomalies ({metrics['anomaly_detection_rate']}%)")
    assert metrics["total_readings"] == 1083, f"Expected 1083 readings, got {metrics['total_readings']}"
    assert len(summary["distribution"]) == 2
    assert len(summary["sensor_breakdown"]) > 0
    assert len(summary["plant_comparison"]) >= 4
    
    # 3. Realtime sensors
    r = client.get("/api/sensors/realtime?plant_id=STP-BLR-01")
    assert r.status_code == 200
    sensors_data = r.json()
    print(f"[PASS] 3. GET /api/sensors/realtime: Loaded {len(sensors_data['sensors'])} sensor cards for {sensors_data['plant_id']}")
    assert len(sensors_data["sensors"]) == 10, "Expected exactly 10 monitored parameters"
    
    # 4. Sensor History
    r = client.get("/api/sensors/history?param=Dissolved_Oxygen&plant_id=STP-BLR-01&limit=50")
    assert r.status_code == 200
    hist = r.json()
    print(f"[PASS] 4. GET /api/sensors/history: Loaded {len(hist['data'])} points for {hist['parameter']} (Safe zone: [{hist['min_threshold']} - {hist['max_threshold']} {hist['unit']}])")
    
    # 5. Anomalies list & detail
    r = client.get("/api/anomalies?limit=10")
    assert r.status_code == 200
    anom_list = r.json()
    print(f"[PASS] 5. GET /api/anomalies: Total matching: {anom_list['total']}, Returned: {len(anom_list['anomalies'])}")
    assert len(anom_list["anomalies"]) > 0
    sample_id = anom_list["anomalies"][0]["anomaly_id"]
    
    # 6. Single Anomaly XAI Detail
    r = client.get(f"/api/anomalies/{sample_id}")
    assert r.status_code == 200
    anom_detail = r.json()
    print(f"[PASS] 6. GET /api/anomalies/{sample_id}: Primary: {anom_detail['sensor_name']} ({anom_detail['severity']})")
    assert "rule_explanation" in anom_detail
    assert len(anom_detail["possible_causes"]) > 0
    assert len(anom_detail["recommendations"]) > 0
    print("       XAI Rule:", anom_detail["rule_explanation"][:85], "...")
    
    # 7. Plants & Thresholds
    r = client.get("/api/plants")
    assert r.status_code == 200
    plants = r.json()
    print(f"[PASS] 7. GET /api/plants: Found {len(plants)} Karnataka STP facilities")
    
    r = client.get("/api/plants/STP-BLR-01/thresholds")
    assert r.status_code == 200
    thresh = r.json()["thresholds"]
    print(f"[PASS]    Plant thresholds for STP-BLR-01: {len(thresh)} configurable parameters")
    assert "Dissolved_Oxygen" in thresh
    
    # 8. ML Model Info
    r = client.get("/api/ml/model-info")
    assert r.status_code == 200
    model_info = r.json()
    print(f"[PASS] 8. GET /api/ml/model-info: Trained on {model_info['training_samples']} samples with {model_info['n_estimators']} trees")
    
    # 9. Real-time Single Reading Inference
    test_reading = {
        "plant_id": "STP-BLR-01",
        "pH": 4.1, # Severe acid shock
        "Dissolved_Oxygen": 0.5, # Low DO
        "Temperature": 26.0,
        "TSS": 22.0,
        "Turbidity": 5.0,
        "Flow_Rate": 7500.0,
        "COD": 180.0,
        "BOD": 45.0,
        "NH3_N": 8.5,
        "Total_Nitrogen": 16.0
    }
    r = client.post("/api/ml/predict-single", json=test_reading)
    assert r.status_code == 200
    pred = r.json()
    print(f"[PASS] 9. POST /api/ml/predict-single: Classification={pred['prediction']['classification']}, Score={pred['prediction']['anomaly_score']}, Severity={pred['xai_explanation']['severity']}")
    assert pred["prediction"]["classification"] == "ABNORMAL"
    assert pred["xai_explanation"]["severity"] == "CRITICAL"
    
    # 10. Live Simulation Tick
    r = client.post("/api/simulation/tick?plant_id=STP-BLR-01&force_anomaly=false")
    assert r.status_code == 200
    tick = r.json()
    print(f"[PASS] 10. POST /api/simulation/tick: Generated live telemetry tick, is_anomaly={tick['is_anomaly']}")
    
    # 11. Dataset Preview & Download
    r = client.get("/api/dataset/preview")
    assert r.status_code == 200
    preview = r.json()
    print(f"[PASS] 11. GET /api/dataset/preview: {preview['total_observations']} observations, {preview['total_columns']} columns")
    
    r = client.get("/api/dataset/sample/download")
    assert r.status_code == 200
    assert len(r.content) > 1000
    print(f"[PASS]     GET /api/dataset/sample/download: File size {len(r.content)} bytes")
    
    # 12. Report Download
    r = client.get("/api/reports/download?format=csv")
    assert r.status_code == 200
    assert "attachment; filename=stp_anomaly_report.csv" in r.headers["content-disposition"]
    print(f"[PASS] 12. GET /api/reports/download: CSV report generated with {len(r.content)} bytes")
    
    # 13. Static Frontend Root Serving
    r = client.get("/")
    assert r.status_code == 200
    assert "<!doctype html>" in r.text.lower()
    print(f"[PASS] 13. GET /: Hosted production React index.html served cleanly!")
    
    print("=" * 60)
    print("ALL 13 INTEGRATION TESTS PASSED SUCCESSFULLY!")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
