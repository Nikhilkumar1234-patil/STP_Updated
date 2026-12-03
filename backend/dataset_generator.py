"""
Sewage Treatment Plant (STP) Synthetic Sensor Dataset Generator
Based on literature survey on wastewater treatment process dynamics and CPCB/KSPCB parameters.
Generates 1,083 observations across Karnataka demonstration STP plants.

NOTICE:
This dataset is purely simulated synthetic data for training, testing, and validation of the AI anomaly detection system.
It does NOT represent physical confidential sensor recordings of Karnataka STPs.
"""

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
import os

PLANTS = [
    {
        "plant_id": "STP-BLR-01",
        "plant_name": "V-Valley STP",
        "location": "Bengaluru, Karnataka",
        "capacity_mld": 180.0,
        "technology": "Activated Sludge Process (ASP) + Tertiary Treatment",
        "nominal_flow": 7500.0, # m3/h
    },
    {
        "plant_id": "STP-BLR-02",
        "plant_name": "Hebbal STP",
        "location": "Bengaluru, Karnataka",
        "capacity_mld": 100.0,
        "technology": "Sequential Batch Reactor (SBR)",
        "nominal_flow": 4166.0, # m3/h
    },
    {
        "plant_id": "STP-MYS-01",
        "plant_name": "Vidyaranyapuram STP",
        "location": "Mysuru, Karnataka",
        "capacity_mld": 67.6,
        "technology": "Aerated Lagoons + Extended Aeration",
        "nominal_flow": 2816.0, # m3/h
    },
    {
        "plant_id": "STP-MNG-01",
        "plant_name": "Kavoor STP",
        "location": "Mangaluru, Karnataka",
        "capacity_mld": 43.5,
        "technology": "Sequential Batch Reactor (SBR) + UV Disinfection",
        "nominal_flow": 1812.0, # m3/h
    }
]

def generate_stp_dataset(n_samples: int = 1083, seed: int = 42, output_csv: str = None) -> pd.DataFrame:
    np.random.seed(seed)
    
    # 45 days of monitoring history ending around today
    end_time = datetime(2026, 11, 24, 12, 0, 0)
    timestamps = [end_time - timedelta(hours=i * 1.0) for i in range(n_samples)]
    timestamps.reverse()
    
    records = []
    
    # Target approximately 8% anomalies (~87 anomalies out of 1083)
    anomaly_indices = set(np.random.choice(n_samples, size=int(n_samples * 0.082), replace=False))
    
    # Pre-select anomaly scenario types
    scenarios = ["AERATION_FAILURE", "CHEMICAL_SHOCK_ACIDIC", "CHEMICAL_SHOCK_ALKALINE", 
                 "CLARIFIER_SOLIDS_WASHOUT", "HYDRAULIC_SURGE", "ORGANIC_OVERLOAD", "SENSOR_DRIFT_pH"]
    
    for i in range(n_samples):
        plant = PLANTS[i % len(PLANTS)]
        ts = timestamps[i]
        hour = ts.hour
        
        # Diurnal flow & organic cycle (peaks at 8-10 AM and 7-9 PM)
        diurnal_factor = 1.0 + 0.28 * np.sin((hour - 7) / 24 * 2 * np.pi) + 0.12 * np.sin((hour - 18) / 24 * 4 * np.pi)
        
        # Base normal parameters (treated wastewater / aeration basin)
        # 1. pH: 6.8 - 7.8
        ph = 7.2 + 0.3 * np.random.randn()
        
        # 2. DO (mg/L): 2.2 - 3.8
        do = 2.8 + 0.45 * np.random.randn()
        
        # 3. Temperature (deg C): 23.5 - 28.5 (seasonal & diurnal day/night variation)
        temp = 25.5 + 1.8 * np.sin((hour - 13) / 24 * 2 * np.pi) + 0.4 * np.random.randn()
        
        # 4. TSS (mg/L): 12 - 28
        tss = 18.0 + 3.5 * np.random.randn()
        
        # 5. Turbidity (NTU): 3.0 - 7.5
        turbidity = 4.8 + 1.1 * np.random.randn()
        
        # 6. Flow Rate (m3/h): nominal scaled by diurnal factor
        flow = plant["nominal_flow"] * diurnal_factor * (1.0 + 0.05 * np.random.randn())
        
        # 7. COD (mg/L): 45 - 95
        cod = 68.0 * diurnal_factor + 7.5 * np.random.randn()
        
        # 8. BOD (mg/L): 10 - 24
        bod = 16.0 * diurnal_factor + 2.5 * np.random.randn()
        
        # 9. NH3-N (mg/L): 1.5 - 4.2
        nh3_n = 2.6 + 0.5 * np.random.randn()
        
        # 10. Total Nitrogen (mg/L): 6.0 - 13.0
        tn = 8.5 + 1.2 * np.random.randn()
        
        is_anomaly = (i in anomaly_indices)
        scenario_note = "Normal Operational Dynamics"
        
        if is_anomaly:
            scenario = np.random.choice(scenarios)
            if scenario == "AERATION_FAILURE":
                do = max(0.2, 0.6 + 0.25 * np.random.randn()) # Severe DO drop
                nh3_n = nh3_n * 2.8 + 2.0                      # Nitrification stops, ammonia shoots up
                bod = bod * 1.7
                scenario_note = "Blower Aeration Disruption: Hypoxic DO & Ammonia Accumulation"
                
            elif scenario == "CHEMICAL_SHOCK_ACIDIC":
                ph = 4.3 + 0.4 * np.random.randn()            # Acid shock load
                cod = cod * 1.8
                scenario_note = "Acidic Industrial Shock Inflow (pH below 5.0)"
                
            elif scenario == "CHEMICAL_SHOCK_ALKALINE":
                ph = 9.8 + 0.3 * np.random.randn()            # Alkaline caustic shock
                scenario_note = "Alkaline Shock Inflow (pH above 9.5)"
                
            elif scenario == "CLARIFIER_SOLIDS_WASHOUT":
                tss = 85.0 + 18.0 * np.random.randn()         # Severe sludge blanket loss
                turbidity = 34.0 + 8.5 * np.random.randn()
                cod = cod * 1.6
                scenario_note = "Secondary Clarifier Bulking: Severe TSS & Turbidity Escape"
                
            elif scenario == "HYDRAULIC_SURGE":
                flow = plant["nominal_flow"] * 2.6 + 250.0 * np.random.randn() # Storm surge
                tss = tss * 1.9
                turbidity = turbidity * 2.2
                scenario_note = "Stormwater Hydraulic Ingress Surge (Flow > 2.5x)"
                
            elif scenario == "ORGANIC_OVERLOAD":
                cod = 240.0 + 35.0 * np.random.randn()         # Heavy organic shock
                bod = 75.0 + 12.0 * np.random.randn()
                do = max(0.5, do * 0.4)                       # Oxygen depleted by high BOD demand
                scenario_note = "High Organic Shock Load (COD > 200 mg/L, BOD > 60 mg/L)"
                
            elif scenario == "SENSOR_DRIFT_pH":
                ph = 11.4 + 0.1 * np.random.randn()           # Sensor electrode failure
                scenario_note = "Sensor Electrode Fouling / Calibration Drift (pH > 11)"
        
        # Clamp realistic physical bounds
        record = {
            "record_id": f"REC-{i+1:05d}",
            "timestamp": ts.strftime("%Y-%m-%d %H:%M:%S"),
            "plant_id": plant["plant_id"],
            "plant_name": plant["plant_name"],
            "location": plant["location"],
            "technology": plant["technology"],
            "pH": round(float(np.clip(ph, 2.0, 13.0)), 2),
            "Dissolved_Oxygen": round(float(max(0.1, do)), 2),
            "Temperature": round(float(temp), 1),
            "TSS": round(float(max(1.0, tss)), 1),
            "Turbidity": round(float(max(0.2, turbidity)), 2),
            "Flow_Rate": round(float(max(10.0, flow)), 1),
            "COD": round(float(max(5.0, cod)), 1),
            "BOD": round(float(max(2.0, bod)), 1),
            "NH3_N": round(float(max(0.1, nh3_n)), 2),
            "Total_Nitrogen": round(float(max(0.5, tn)), 2),
            "ground_truth_label": "ABNORMAL" if is_anomaly else "NORMAL",
            "simulation_notes": scenario_note,
            "data_source": "SIMULATED_RESEARCH_SYNTHETIC"
        }
        records.append(record)
        
    df = pd.DataFrame(records)
    
    if output_csv:
        os.makedirs(os.path.dirname(os.path.abspath(output_csv)), exist_ok=True)
        df.to_csv(output_csv, index=False)
        print(f"[Dataset Generator] Successfully saved {len(df)} simulated observations to: {output_csv}")
        
    return df

if __name__ == "__main__":
    csv_path = os.path.join(os.path.dirname(__file__), "data", "sample_stp_sensor_data_1083.csv")
    df = generate_stp_dataset(n_samples=1083, output_csv=csv_path)
    print(df.head())
    print("\nSummary of Ground Truth Labels:")
    print(df["ground_truth_label"].value_counts())
