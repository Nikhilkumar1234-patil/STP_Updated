# AI-Based Anomaly Detection and Intelligent Monitoring of Sewage Treatment Plants (STPs)

An industrial-grade, full-stack predictive monitoring and Explainable AI (XAI) supervisory platform designed for municipal Sewage Treatment Plants across Karnataka (Bengaluru, Mysuru, Mangaluru).

---

## 1. System Architecture

- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide React Icons, Recharts (responsive IoT telemetry and analytics visualizations).
- **Backend**: Python 3.15, FastAPI, RESTful API architecture.
- **Machine Learning Engine**: Scikit-learn `IsolationForest`, `RobustScaler`, Joblib artifact persistence.
- **Explainable AI (XAI)**: Multivariate feature deviation analysis, dynamic z-score attribution, and domain-specific wastewater engineering heuristic rules.
- **Database**: SQLite (`stp_monitor.db`) managing plant registry, plant-specific configurable threshold envelopes, historical telemetry, and active anomaly alerts.

---

## 2. Monitored Sensor Parameters & Operating Standards

The system monitors 10 core biological, chemical, and physical parameters per Karnataka State Pollution Control Board (KSPCB) and Central Pollution Control Board (CPCB) standards:

1. **pH Level** (Standard: 6.5 – 8.5)
2. **Dissolved Oxygen - DO** (Standard: 2.0 – 4.5 mg/L)
3. **Process Temperature** (Standard: 20.0 – 32.0 °C)
4. **Total Suspended Solids - TSS** (Standard: 5.0 – 30.0 mg/L)
5. **Turbidity** (Standard: 1.0 – 10.0 NTU)
6. **Hydraulic Flow Rate** (Standard: Plant specific nominal intake m³/h)
7. **Chemical Oxygen Demand - COD** (Standard: 20.0 – 100.0 mg/L)
8. **Biochemical Oxygen Demand - BOD** (Standard: 5.0 – 25.0 mg/L)
9. **Ammonia Nitrogen - NH3-N** (Standard: 0.5 – 5.0 mg/L)
10. **Total Nitrogen - TN** (Standard: 2.0 – 15.0 mg/L)

> **Important**: Operating ranges are configurable on a per-plant basis. Sequential Batch Reactors (SBR) have tighter discharge standards compared to Extended Aeration or ASP lagoons.

---

## 3. Demonstration STP Locations in Karnataka

1. **STP-BLR-01: V-Valley STP, Bengaluru (South)**
   - *Capacity*: 180.0 MLD
   - *Technology*: Activated Sludge Process (ASP) + Multi-Grade Sand Filtration
2. **STP-BLR-02: Hebbal STP, Bengaluru (North)**
   - *Capacity*: 100.0 MLD
   - *Technology*: Sequential Batch Reactor (SBR) + Ozonation
3. **STP-MYS-01: Vidyaranyapuram STP, Mysuru**
   - *Capacity*: 67.6 MLD
   - *Technology*: Extended Aeration + Secondary Clarifiers
4. **STP-MNG-01: Kavoor STP, Mangaluru**
   - *Capacity*: 43.5 MLD
   - *Technology*: Sequential Batch Reactor (SBR) + UV Disinfection

---

## 4. Machine Learning & Explainable AI (XAI) Workflow

1. **Data Cleaning & Imputation**: Automated missing value detection and median imputation across the 10 numerical sensor features.
2. **Feature Normalization**: `RobustScaler` scales features using median and Interquartile Range (IQR), preventing extreme outlier skew.
3. **Isolation Forest Model**: 150 Isolation Trees isolating multi-dimensional feature subspaces with configurable contamination (default: 8.2%).
4. **Continuous Anomaly Scoring**: Sigmoid-transformed decision function producing continuous anomaly scores in `[0.0, 1.0]`.
5. **Severity Classification**:
   - `CRITICAL`: Multi-sensor failure or acute process hazard (e.g. pH < 5.0, DO < 0.6 mg/L, TSS > 75 mg/L).
   - `HIGH`: Major threshold breach or score > 0.70.
   - `MEDIUM`: Moderate single-parameter breach or score > 0.55.
   - `LOW`: Mild statistical deviation.
6. **XAI & Recommendation Engine**:
   - Pinpoints primary deviating parameter and percentage breach.
   - Computes statistical z-scores and secondary contributing factors.
   - Deduces probable mechanical or biological causes (e.g., aeration blower trip, clarifier bulking, toxic acidic shock).
   - Generates prioritized actions (`Immediate`, `High`, `Medium`, `Low`) with an explicit operator verification disclaimer.

---

## 5. Dataset Management & Literature Survey Simulation

The system includes a pre-generated simulated research dataset of **1,083 observations**:
- Saved at: `backend/data/sample_stp_sensor_data_1083.csv`
- Includes normal operations (~91.8%) and simulated fault scenarios (~8.2%).
- Fully downloadable in CSV format from the Dataset Management view.
- Supports uploading custom sensor CSV files and the Bangalore STP `.xlsx` workbook for automated ingestion and inference. The workbook expands to one reading per STP per date (1,382 dates across nine STPs). Its six measured water-quality parameters are used; DO, process temperature, turbidity, and flow are unavailable in the workbook and are imputed by the ML pipeline (median where possible, zero when an entire feature is absent), not presented as source measurements.
- The persisted Isolation Forest model is trained on the workbook's 12,438 normalized plant-day readings and is loaded automatically when the backend starts.

*Notice: All sample data is synthetically simulated for research validation and does not represent confidential raw recordings.*

---

## 6. How to Run the Application

### Option A: One-Click Startup (Windows)
Double-click `run_app.bat` or run in terminal:
```powershell
python run_app.py
```
Open your browser at: **`http://localhost:8000`**

### Option B: Development Mode (Vite Hot-Reload)
Start Backend:
```powershell
cd backend
python -m uvicorn main:app --reload --port 8000
```
Start Frontend:
```powershell
cd frontend
npm run dev
```
Open Vite at: **`http://localhost:5173`**

---

## 7. REST API Endpoints Overview

- `GET /api/health` - System and database status
- `GET /api/dashboard/summary` - Aggregate metrics, charts distribution, and recent alert stream
- `GET /api/sensors/realtime?plant_id={id}` - Current readings, units, operating ranges, and sparklines
- `GET /api/sensors/history?param={param}&plant_id={id}` - Chronological parameter telemetry with threshold bands
- `GET /api/anomalies` - Filterable anomaly list (by plant, sensor, severity, status)
- `GET /api/anomalies/{id}` - Full XAI diagnostic breakdown
- `POST /api/anomalies/{id}/resolve` - Mark alert as resolved
- `GET /api/plants` - List Karnataka STP facilities
- `GET /api/plants/{id}/thresholds` - Retrieve plant operating envelope
- `PUT /api/plants/{id}/thresholds` - Update plant thresholds
- `GET /api/dataset/preview` - Preview 50 records and summary statistics
- `POST /api/dataset/upload` - Upload and process external sensor CSV
- `GET /api/dataset/sample/download` - Download 1,083-record literature dataset
- `GET /api/ml/model-info` - Isolation Forest metadata and hyperparameters
- `POST /api/ml/train` - Trigger model retraining
- `POST /api/ml/predict-single` - Live single-reading diagnostic sandbox
- `POST /api/simulation/tick` - Simulate incoming telemetry packet
- `GET /api/reports/download` - Export anomaly audit log in CSV or JSON
