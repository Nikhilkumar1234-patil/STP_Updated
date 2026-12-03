"""
SQLite Database Architecture for Sewage Treatment Plant (STP) Intelligent Monitoring
Manages plants, configurable operating thresholds, sensor telemetry, anomalies, and datasets.
"""

import sqlite3
import json
import os
from datetime import datetime
from typing import Dict, List, Optional, Any

DB_PATH = os.path.join(os.path.dirname(__file__), "data", "stp_monitor.db")

DEFAULT_PLANTS = [
    {
        "plant_id": "STP-BLR-01",
        "plant_name": "V-Valley STP",
        "location": "Bengaluru, Karnataka (South)",
        "capacity_mld": 180.0,
        "technology": "Activated Sludge Process (ASP) + Multi-Grade Sand Filter",
        "status": "OPERATIONAL",
        "contact_person": "Er. R. Ramesh (Chief Operator - BWSSB)",
        "nominal_flow": 7500.0,
    },
    {
        "plant_id": "STP-BLR-02",
        "plant_name": "Hebbal STP",
        "location": "Bengaluru, Karnataka (North)",
        "capacity_mld": 100.0,
        "technology": "Sequential Batch Reactor (SBR) + Ozonation",
        "status": "OPERATIONAL",
        "contact_person": "Dr. S. Kulkarni (Process Engineer - BWSSB)",
        "nominal_flow": 4166.0,
    },
    {
        "plant_id": "STP-MYS-01",
        "plant_name": "Vidyaranyapuram STP",
        "location": "Mysuru, Karnataka",
        "capacity_mld": 67.6,
        "technology": "Extended Aeration + Secondary Clarifiers",
        "status": "OPERATIONAL",
        "contact_person": "Er. M. Praveen (Executive Engineer - MCC)",
        "nominal_flow": 2816.0,
    },
    {
        "plant_id": "STP-MNG-01",
        "plant_name": "Kavoor STP",
        "location": "Mangaluru, Karnataka",
        "capacity_mld": 43.5,
        "technology": "Sequential Batch Reactor (SBR) + UV Disinfection",
        "status": "OPERATIONAL",
        "contact_person": "Er. A. Hegde (Plant Superintendent - MUDA)",
        "nominal_flow": 1812.0,
    }
]

# Baseline parameter metadata and plant-specific threshold defaults
DEFAULT_THRESHOLDS = {
    "STP-BLR-01": {
        "pH": {"min": 6.5, "max": 8.5, "unit": "pH", "desc": "Standard discharge pH limit"},
        "Dissolved_Oxygen": {"min": 2.0, "max": 4.5, "unit": "mg/L", "desc": "Aeration basin minimum DO"},
        "Temperature": {"min": 20.0, "max": 32.0, "unit": "°C", "desc": "Subtropical ambient range"},
        "TSS": {"min": 5.0, "max": 30.0, "unit": "mg/L", "desc": "Effluent suspended solids limit"},
        "Turbidity": {"min": 1.0, "max": 10.0, "unit": "NTU", "desc": "Tertiary filtration clarity"},
        "Flow_Rate": {"min": 3500.0, "max": 9500.0, "unit": "m³/h", "desc": "Intake hydraulic design capacity"},
        "COD": {"min": 20.0, "max": 100.0, "unit": "mg/L", "desc": "Chemical oxygen demand limit"},
        "BOD": {"min": 5.0, "max": 25.0, "unit": "mg/L", "desc": "Biochemical oxygen demand limit"},
        "NH3_N": {"min": 0.5, "max": 5.0, "unit": "mg/L", "desc": "Ammonia nitrogen discharge norm"},
        "Total_Nitrogen": {"min": 2.0, "max": 15.0, "unit": "mg/L", "desc": "Total Nitrogen standard"},
    },
    "STP-BLR-02": {
        "pH": {"min": 6.8, "max": 8.2, "unit": "pH", "desc": "SBR controlled pH window"},
        "Dissolved_Oxygen": {"min": 2.2, "max": 4.8, "unit": "mg/L", "desc": "SBR aeration phase DO"},
        "Temperature": {"min": 20.0, "max": 32.0, "unit": "°C", "desc": "Subtropical ambient range"},
        "TSS": {"min": 3.0, "max": 20.0, "unit": "mg/L", "desc": "Strict SBR effluent TSS"},
        "Turbidity": {"min": 0.8, "max": 8.0, "unit": "NTU", "desc": "High clarity tertiary limit"},
        "Flow_Rate": {"min": 2000.0, "max": 5500.0, "unit": "m³/h", "desc": "SBR fill rate design"},
        "COD": {"min": 15.0, "max": 80.0, "unit": "mg/L", "desc": "High efficiency COD norm"},
        "BOD": {"min": 3.0, "max": 15.0, "unit": "mg/L", "desc": "High efficiency BOD norm"},
        "NH3_N": {"min": 0.2, "max": 3.5, "unit": "mg/L", "desc": "Strict nitrification norm"},
        "Total_Nitrogen": {"min": 2.0, "max": 10.0, "unit": "mg/L", "desc": "Strict denitrification norm"},
    },
    "STP-MYS-01": {
        "pH": {"min": 6.5, "max": 8.5, "unit": "pH", "desc": "Discharge pH standard"},
        "Dissolved_Oxygen": {"min": 1.8, "max": 4.2, "unit": "mg/L", "desc": "Extended aeration basin DO"},
        "Temperature": {"min": 20.0, "max": 33.0, "unit": "°C", "desc": "Mysuru ambient range"},
        "TSS": {"min": 5.0, "max": 35.0, "unit": "mg/L", "desc": "Secondary clarifier TSS limit"},
        "Turbidity": {"min": 1.5, "max": 12.0, "unit": "NTU", "desc": "Effluent clarity standard"},
        "Flow_Rate": {"min": 1200.0, "max": 3800.0, "unit": "m³/h", "desc": "Inflow pump capacity"},
        "COD": {"min": 25.0, "max": 110.0, "unit": "mg/L", "desc": "CPCB COD discharge standard"},
        "BOD": {"min": 5.0, "max": 30.0, "unit": "mg/L", "desc": "CPCB BOD discharge standard"},
        "NH3_N": {"min": 0.5, "max": 5.0, "unit": "mg/L", "desc": "Ammonia standard"},
        "Total_Nitrogen": {"min": 2.0, "max": 15.0, "unit": "mg/L", "desc": "Total Nitrogen standard"},
    },
    "STP-MNG-01": {
        "pH": {"min": 6.5, "max": 8.5, "unit": "pH", "desc": "Coastal discharge pH standard"},
        "Dissolved_Oxygen": {"min": 2.0, "max": 4.5, "unit": "mg/L", "desc": "SBR aeration phase DO"},
        "Temperature": {"min": 22.0, "max": 34.0, "unit": "°C", "desc": "Coastal warm climate range"},
        "TSS": {"min": 5.0, "max": 25.0, "unit": "mg/L", "desc": "Coastal marine discharge TSS"},
        "Turbidity": {"min": 1.0, "max": 9.0, "unit": "NTU", "desc": "Effluent clarity standard"},
        "Flow_Rate": {"min": 800.0, "max": 2500.0, "unit": "m³/h", "desc": "Kavoor intake capacity"},
        "COD": {"min": 20.0, "max": 90.0, "unit": "mg/L", "desc": "Effluent COD limit"},
        "BOD": {"min": 5.0, "max": 20.0, "unit": "mg/L", "desc": "Effluent BOD limit"},
        "NH3_N": {"min": 0.5, "max": 4.5, "unit": "mg/L", "desc": "Ammonia limit"},
        "Total_Nitrogen": {"min": 2.0, "max": 12.0, "unit": "mg/L", "desc": "Total Nitrogen limit"},
    }
}

def get_connection():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cur = conn.cursor()
    
    # 1. Plants table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS plants (
        plant_id TEXT PRIMARY KEY,
        plant_name TEXT NOT NULL,
        location TEXT NOT NULL,
        capacity_mld REAL NOT NULL,
        technology TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'OPERATIONAL',
        contact_person TEXT,
        created_at TEXT NOT NULL
    );
    """)
    
    # 2. Plant Thresholds table (Configurable plant-specific operating ranges!)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS plant_thresholds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plant_id TEXT NOT NULL,
        sensor_param TEXT NOT NULL,
        min_val REAL NOT NULL,
        max_val REAL NOT NULL,
        unit TEXT NOT NULL,
        description TEXT,
        updated_at TEXT NOT NULL,
        UNIQUE(plant_id, sensor_param)
    );
    """)
    
    # 3. Sensor Readings Telemetry table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS sensor_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_id TEXT,
        plant_id TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        pH REAL,
        Dissolved_Oxygen REAL,
        Temperature REAL,
        TSS REAL,
        Turbidity REAL,
        Flow_Rate REAL,
        COD REAL,
        BOD REAL,
        NH3_N REAL,
        Total_Nitrogen REAL,
        is_anomaly INTEGER DEFAULT 0,
        anomaly_score REAL DEFAULT 0.0,
        severity TEXT DEFAULT 'NORMAL'
    );
    """)
    
    # 4. Anomalies table (Alerts & XAI details)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS anomalies (
        anomaly_id TEXT PRIMARY KEY,
        reading_id INTEGER,
        plant_id TEXT NOT NULL,
        plant_name TEXT,
        location TEXT,
        timestamp TEXT NOT NULL,
        sensor_name TEXT NOT NULL,
        abnormal_parameter TEXT NOT NULL,
        observed_value REAL NOT NULL,
        expected_min REAL NOT NULL,
        expected_max REAL NOT NULL,
        unit TEXT NOT NULL,
        anomaly_score REAL NOT NULL,
        severity TEXT NOT NULL,
        rule_explanation TEXT NOT NULL,
        contributing_factors TEXT,
        possible_causes TEXT,
        recommendations TEXT,
        status TEXT DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL
    );
    """)
    
    # 5. Datasets Metadata table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS datasets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        filename TEXT NOT NULL,
        upload_time TEXT NOT NULL,
        row_count INTEGER NOT NULL,
        normal_count INTEGER NOT NULL,
        abnormal_count INTEGER NOT NULL,
        anomaly_rate REAL NOT NULL,
        status TEXT NOT NULL,
        notes TEXT
    );
    """)
    
    # Create indexes for fast querying
    cur.execute("CREATE INDEX IF NOT EXISTS idx_readings_plant_time ON sensor_readings(plant_id, timestamp);")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_anomalies_plant_sev ON anomalies(plant_id, severity, status);")
    
    # Seed default plants if empty
    cur.execute("SELECT COUNT(*) FROM plants;")
    if cur.fetchone()[0] == 0:
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for p in DEFAULT_PLANTS:
            cur.execute("""
            INSERT INTO plants (plant_id, plant_name, location, capacity_mld, technology, status, contact_person, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (p["plant_id"], p["plant_name"], p["location"], p["capacity_mld"], p["technology"], p["status"], p["contact_person"], now_str))
            
            # Seed thresholds for this plant
            plant_thresh = DEFAULT_THRESHOLDS.get(p["plant_id"], {})
            for param, t in plant_thresh.items():
                cur.execute("""
                INSERT OR REPLACE INTO plant_thresholds (plant_id, sensor_param, min_val, max_val, unit, description, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (p["plant_id"], param, t["min"], t["max"], t["unit"], t["desc"], now_str))
                
    conn.commit()
    conn.close()

def get_all_plants() -> List[Dict]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM plants ORDER BY plant_id;")
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_plant_thresholds(plant_id: str) -> Dict[str, Dict]:
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM plant_thresholds WHERE plant_id = ?;", (plant_id,))
    rows = cur.fetchall()
    conn.close()
    
    res = {}
    for r in rows:
        res[r["sensor_param"]] = {
            "min": r["min_val"],
            "max": r["max_val"],
            "unit": r["unit"],
            "description": r["description"]
        }
    return res

def update_plant_thresholds(plant_id: str, thresholds_dict: Dict[str, Dict]):
    conn = get_connection()
    cur = conn.cursor()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    for param, t in thresholds_dict.items():
        cur.execute("""
        INSERT OR REPLACE INTO plant_thresholds (plant_id, sensor_param, min_val, max_val, unit, description, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (plant_id, param, float(t["min"]), float(t["max"]), t.get("unit", ""), t.get("description", ""), now_str))
    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("[Database] Initialized tables and seeded demonstration Karnataka STP plants and thresholds.")
