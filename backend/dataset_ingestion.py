"""Convert the Bangalore STP workbook's wide layout into plant-level readings."""

import io
import re
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd


WORKBOOK_FEATURES = {
    "cod": "COD",
    "bod": "BOD",
    "ph": "pH",
    "tss": "TSS",
    "ammonicalnitrogen": "NH3_N",
    "totalnitrogen": "Total_Nitrogen",
}

MISSING_SENSOR_FEATURES = (
    "Dissolved_Oxygen",
    "Temperature",
    "Turbidity",
    "Flow_Rate",
)


def _normalize_header(value: object) -> str:
    return re.sub(r"\s+", " ", str(value)).strip()


def parse_bangalore_workbook(content: bytes) -> pd.DataFrame:
    """Return one normalized sensor row per date and STP in the workbook."""
    try:
        sheets = pd.read_excel(io.BytesIO(content), sheet_name=None)
    except Exception as exc:
        raise ValueError(f"Could not read Excel workbook: {exc}") from exc

    source_df = None
    metric_columns: Dict[str, Dict[str, str]] = {}
    metric_pattern = re.compile(
        r"^(?P<plant>.+?)\s+STP\s*_\s*avg\s*_\s*(?P<metric>[A-Za-z_]+)$",
        re.IGNORECASE,
    )

    for candidate in sheets.values():
        candidate_columns: Dict[str, Dict[str, str]] = {}
        for column in candidate.columns:
            match = metric_pattern.match(_normalize_header(column))
            if not match:
                continue
            plant_name = match.group("plant").strip()
            metric_key = re.sub(r"[^a-z]", "", match.group("metric").lower())
            canonical_name = WORKBOOK_FEATURES.get(metric_key)
            if canonical_name:
                candidate_columns.setdefault(plant_name, {})[canonical_name] = column

        if candidate_columns and "Date" in candidate.columns:
            source_df = candidate
            metric_columns = candidate_columns
            break

    if source_df is None:
        raise ValueError(
            "No non-empty worksheet with a Date column and STP water-quality measurements was found."
        )

    required_metrics = set(WORKBOOK_FEATURES.values())
    valid_plants: List[Tuple[str, Dict[str, str]]] = [
        (plant_name, columns)
        for plant_name, columns in metric_columns.items()
        if required_metrics.issubset(columns)
    ]
    if not valid_plants:
        raise ValueError(
            "The workbook must provide COD, BOD, pH, TSS, ammonical nitrogen, "
            "and total nitrogen for at least one STP."
        )

    dates = pd.to_datetime(source_df["Date"], errors="coerce")
    if dates.isna().any():
        raise ValueError("The workbook Date column contains blank or invalid dates.")

    records = []
    for plant_index, (plant_name, columns) in enumerate(valid_plants, start=1):
        plant_df = pd.DataFrame(
            {
                feature: source_df[column]
                for feature, column in columns.items()
            }
        )
        for feature in MISSING_SENSOR_FEATURES:
            plant_df[feature] = np.nan

        plant_df["record_id"] = [
            f"REC-{row_index * len(valid_plants) + plant_index:06d}"
            for row_index in range(len(source_df))
        ]
        plant_df["timestamp"] = dates.dt.strftime("%Y-%m-%d 00:00:00")
        plant_df["plant_id"] = f"BLR-{plant_index:02d}"
        plant_df["plant_name"] = plant_name
        plant_df["location"] = "Bengaluru, Karnataka"
        records.append(plant_df)

    return pd.concat(records, ignore_index=True)
