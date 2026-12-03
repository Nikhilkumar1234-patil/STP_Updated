"""
Machine Learning Engine for Sewage Treatment Plant (STP) Anomaly Detection
Implements Scikit-learn Isolation Forest with feature scaling, anomaly scoring,
and feature contribution analysis. Persists artifacts with Joblib.
"""

import os
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
from typing import Dict, List, Tuple, Any, Optional
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import RobustScaler

MODEL_DIR = os.path.join(os.path.dirname(__file__), "model_store")
MODEL_FILE = os.path.join(MODEL_DIR, "isolation_forest_model.joblib")
META_FILE = os.path.join(MODEL_DIR, "model_metadata.joblib")

FEATURE_COLUMNS = [
    "pH",
    "Dissolved_Oxygen",
    "Temperature",
    "TSS",
    "Turbidity",
    "Flow_Rate",
    "COD",
    "BOD",
    "NH3_N",
    "Total_Nitrogen"
]

class STPAnomalyDetector:
    def __init__(self):
        self.model: Optional[IsolationForest] = None
        self.scaler: Optional[RobustScaler] = None
        self.feature_stats: Dict[str, Dict[str, float]] = {}
        self.metadata: Dict[str, Any] = {}
        self._load_or_initialize()

    def _load_or_initialize(self):
        """Loads persisted model from disk if available."""
        if os.path.exists(MODEL_FILE) and os.path.exists(META_FILE):
            try:
                bundle = joblib.load(MODEL_FILE)
                self.model = bundle["model"]
                self.scaler = bundle["scaler"]
                self.metadata = joblib.load(META_FILE)
                self.feature_stats = self.metadata.get("feature_stats", {})
                print(f"[ML Engine] Loaded persisted Isolation Forest model (trained at {self.metadata.get('trained_at')})")
            except Exception as e:
                print(f"[ML Engine] Error loading model: {e}. Will require training.")

    def clean_and_prepare_data(self, df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict[str, int]]:
        """
        Steps 2, 3, 4: Data cleaning, missing value handling (median imputation),
        and numerical feature selection.
        """
        stats = {
            "initial_rows": len(df),
            "missing_values_imputed": 0,
            "columns_present": list(df.columns)
        }
        
        # Ensure copy
        clean_df = df.copy()
        
        # Verify required features
        for col in FEATURE_COLUMNS:
            if col not in clean_df.columns:
                # If missing column, default to zero or flag
                clean_df[col] = np.nan
                
        # Count and impute missing values
        null_counts = clean_df[FEATURE_COLUMNS].isnull().sum().sum()
        stats["missing_values_imputed"] = int(null_counts)
        
        # Median imputation for numerical features
        for col in FEATURE_COLUMNS:
            clean_df[col] = pd.to_numeric(clean_df[col], errors="coerce")
            median_val = clean_df[col].median()
            if pd.isna(median_val):
                median_val = 0.0
            clean_df[col] = clean_df[col].fillna(median_val)
            
        return clean_df, stats

    def train(
        self,
        df: pd.DataFrame,
        contamination: float = 0.08,
        random_state: int = 42,
        n_estimators: int = 150
    ) -> Dict[str, Any]:
        """
        Steps 5, 6, 7, 8, 9:
        - Scale numerical features with RobustScaler
        - Train Scikit-learn Isolation Forest model
        - Compute anomaly scores and classify NORMAL vs ABNORMAL
        - Persist model using Joblib
        """
        clean_df, prep_stats = self.clean_and_prepare_data(df)
        X = clean_df[FEATURE_COLUMNS].values
        
        # Step 5: Normalize/Scale data
        scaler = RobustScaler()
        X_scaled = scaler.fit_transform(X)
        
        # Step 6: Train Isolation Forest
        model = IsolationForest(
            n_estimators=n_estimators,
            contamination=contamination,
            random_state=random_state,
            n_jobs=-1
        )
        model.fit(X_scaled)
        
        # Step 7 & 8: Predict anomalies and calculate scores
        raw_predictions = model.predict(X_scaled) # 1 for inlier, -1 for outlier
        decision_scores = model.decision_function(X_scaled)
        
        # Convert decision scores into 0.0 - 1.0 anomaly score (higher = more anomalous)
        # In sklearn, decision_function is negative for anomalies and positive for normal
        # Sigmoid transform: 1 / (1 + exp(score * 6))
        anomaly_scores = 1.0 / (1.0 + np.exp(decision_scores * 6.0))
        
        # Step 9: Classify observations
        is_abnormal = raw_predictions == -1
        labels = ["ABNORMAL" if flag else "NORMAL" for flag in is_abnormal]
        
        # Compute baseline feature statistics (mean, std) for z-score calculations
        feature_stats = {}
        for col in FEATURE_COLUMNS:
            mean_v = float(clean_df[col].mean())
            std_v = float(clean_df[col].std())
            feature_stats[col] = {
                "mean": round(mean_v, 3),
                "std": round(std_v, 3) if std_v > 0.0001 else 1.0,
                "median": round(float(clean_df[col].median()), 3)
            }
            
        self.model = model
        self.scaler = scaler
        self.feature_stats = feature_stats
        
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        self.metadata = {
            "trained_at": now_str,
            "training_samples": len(clean_df),
            "features": FEATURE_COLUMNS,
            "contamination": contamination,
            "random_state": random_state,
            "n_estimators": n_estimators,
            "total_detected_anomalies": int(np.sum(is_abnormal)),
            "anomaly_rate": round(float(np.mean(is_abnormal) * 100.0), 2),
            "feature_stats": feature_stats
        }
        
        # Persist model and metadata with Joblib
        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump({"model": self.model, "scaler": self.scaler}, MODEL_FILE)
        joblib.dump(self.metadata, META_FILE)
        print(f"[ML Engine] Trained and persisted Isolation Forest model to {MODEL_FILE}")
        
        return {
            "status": "SUCCESS",
            "metadata": self.metadata,
            "prep_stats": prep_stats,
            "anomaly_scores": anomaly_scores.tolist(),
            "labels": labels
        }

    def predict_batch(self, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, List[Dict[str, float]]]:
        """
        Processes a dataframe of sensor readings and returns:
        - is_anomaly (boolean array)
        - anomaly_scores (float array [0.0 - 1.0])
        - z_scores_list (list of dicts mapping each parameter to its z-score)
        """
        if self.model is None or self.scaler is None:
            raise ValueError("Model is not trained yet. Train the model before prediction.")
            
        clean_df, _ = self.clean_and_prepare_data(df)
        X = clean_df[FEATURE_COLUMNS].values
        X_scaled = self.scaler.transform(X)
        
        raw_preds = self.model.predict(X_scaled)
        decision_scores = self.model.decision_function(X_scaled)
        
        anomaly_scores = 1.0 / (1.0 + np.exp(decision_scores * 6.0))
        is_anomaly = raw_preds == -1
        
        # Calculate z-scores for XAI
        z_scores_list = []
        for i in range(len(clean_df)):
            z_dict = {}
            for col in FEATURE_COLUMNS:
                val = clean_df.iloc[i][col]
                stats = self.feature_stats.get(col, {"mean": 0.0, "std": 1.0})
                z = (val - stats["mean"]) / stats["std"]
                z_dict[col] = round(float(z), 3)
            z_scores_list.append(z_dict)
            
        return is_anomaly, anomaly_scores, z_scores_list

    def predict_single(self, reading_dict: Dict[str, float]) -> Dict[str, Any]:
        """Predicts anomaly status and score for a single live or test reading."""
        df = pd.DataFrame([reading_dict])
        is_anomaly, scores, z_scores = self.predict_batch(df)
        return {
            "is_anomaly": bool(is_anomaly[0]),
            "classification": "ABNORMAL" if is_anomaly[0] else "NORMAL",
            "anomaly_score": round(float(scores[0]), 4),
            "z_scores": z_scores[0]
        }

    def get_model_info(self) -> Dict[str, Any]:
        """Returns model parameters and metadata for the UI/API."""
        if self.model is None:
            return {"is_trained": False}
        return {
            "is_trained": True,
            "trained_at": self.metadata.get("trained_at"),
            "training_samples": self.metadata.get("training_samples"),
            "contamination": self.metadata.get("contamination"),
            "random_state": self.metadata.get("random_state"),
            "n_estimators": self.metadata.get("n_estimators"),
            "total_detected_anomalies": self.metadata.get("total_detected_anomalies"),
            "anomaly_rate": self.metadata.get("anomaly_rate"),
            "features": FEATURE_COLUMNS,
            "feature_stats": self.feature_stats
        }

# Global singleton
detector = STPAnomalyDetector()
