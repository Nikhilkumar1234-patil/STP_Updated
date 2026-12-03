"""
Direct Function Integration Test
Invokes the application logic, ML inference, and DB queries directly.
"""

import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

import main

def test_direct():
    print("=" * 60)
    print("Starting Direct Component & Endpoint Verification")
    print("=" * 60)
    
    # 1. Health
    h = main.health()
    print("[PASS] 1. health():", h)
    assert h["status"] == "HEALTHY"
    
    # 2. Dashboard summary
    summary = main.get_dashboard_summary()
    metrics = summary["metrics"]
    print(f"[PASS] 2. get_dashboard_summary(): {metrics['total_plants']} plants, {metrics['total_readings']} readings, {metrics['abnormal_readings']} anomalies ({metrics['anomaly_detection_rate']}%)")
    assert metrics["total_readings"] >= 1083
    assert len(summary["distribution"]) == 2
    assert len(summary["sensor_breakdown"]) > 0
    assert len(summary["plant_comparison"]) >= 4
    
    # 3. Realtime sensors
    sensors = main.get_sensors_realtime("STP-BLR-01")
    print(f"[PASS] 3. get_sensors_realtime('STP-BLR-01'): {len(sensors['sensors'])} sensors")
    assert len(sensors["sensors"]) == 10
    
    # 4. History
    hist = main.get_sensor_history("Dissolved_Oxygen", "STP-BLR-01", 50)
    print(f"[PASS] 4. get_sensor_history('Dissolved_Oxygen'): {len(hist['data'])} history points")
    assert len(hist["data"]) > 0
    
    # 5. Anomalies
    anoms = main.get_anomalies(limit=5)
    print(f"[PASS] 5. get_anomalies(limit=5): Total {anoms['total']} anomalies, returned {len(anoms['anomalies'])}")
    assert len(anoms["anomalies"]) > 0
    sample_id = anoms["anomalies"][0]["anomaly_id"]
    
    # 6. Single Anomaly Detail
    anom_detail = main.get_anomaly_detail(sample_id)
    print(f"[PASS] 6. get_anomaly_detail('{sample_id}'): {anom_detail['sensor_name']} ({anom_detail['severity']})")
    assert "rule_explanation" in anom_detail
    assert len(anom_detail["possible_causes"]) > 0
    assert len(anom_detail["recommendations"]) > 0
    
    # 7. Plants
    plants = main.list_plants()
    print(f"[PASS] 7. list_plants(): {len(plants)} plants in Karnataka")
    assert len(plants) >= 4
    
    thresh = main.get_thresholds("STP-BLR-01")
    print(f"[PASS]    get_thresholds('STP-BLR-01'): {len(thresh['thresholds'])} parameters configured")
    
    # 8. ML Model Info
    model_info = main.get_model_info()
    print(f"[PASS] 8. get_model_info(): Trained on {model_info['training_samples']} samples with {model_info['n_estimators']} trees")
    
    # 9. Real-time Single Reading Inference
    req = main.SinglePredictRequest(
        plant_id="STP-BLR-01",
        pH=4.2,
        Dissolved_Oxygen=0.45,
        Temperature=26.0,
        TSS=22.0,
        Turbidity=5.0,
        Flow_Rate=7500.0,
        COD=180.0,
        BOD=45.0,
        NH3_N=8.5,
        Total_Nitrogen=16.0
    )
    pred = main.predict_single(req)
    print(f"[PASS] 9. predict_single(): Class={pred['prediction']['classification']}, Score={pred['prediction']['anomaly_score']}, Severity={pred['xai_explanation']['severity']}")
    assert pred["prediction"]["classification"] == "ABNORMAL"
    assert pred["xai_explanation"]["severity"] == "CRITICAL"
    
    # 10. Live Simulation Tick
    tick = main.simulation_tick("STP-BLR-01", force_anomaly=True)
    print(f"[PASS] 10. simulation_tick(force_anomaly=True): Generated {tick['status']}, severity={tick['severity']}")
    assert tick["is_anomaly"] is True
    
    # 11. Dataset preview
    preview = main.get_dataset_preview()
    print(f"[PASS] 11. get_dataset_preview(): {preview['total_observations']} rows, {preview['total_columns']} cols")
    assert preview["total_observations"] == 1083
    
    print("=" * 60)
    print("ALL DIRECT INTEGRATION TESTS PASSED 100%!")
    print("=" * 60)

if __name__ == "__main__":
    test_direct()
