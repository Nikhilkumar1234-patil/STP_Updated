import io
import os
import sys
import unittest

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(__file__))
from dataset_ingestion import parse_bangalore_workbook


class BangaloreWorkbookIngestionTests(unittest.TestCase):
    def test_expands_daily_stp_measurements_and_preserves_unavailable_sensors(self):
        source = pd.DataFrame(
            {
                "Date": ["2024-01-01", "2024-01-02"],
                "Plant One STP_avg_COD": [12.0, 14.0],
                "Plant One STP_avg_BOD": [3.0, 4.0],
                "Plant One STP_avg_pH": [7.0, 7.2],
                "Plant One STP_avg_TSS": [5.0, 6.0],
                "Plant One STP_avg_Ammonical_Nitrogen": [1.0, 1.1],
                "Plant One STP_ avg_Total_Nitrogen": [2.0, 2.1],
                "Plant Two STP_avg_COD": [22.0, 24.0],
                "Plant Two STP_avg_BOD": [5.0, 6.0],
                "Plant Two STP_avg_Ph": [7.5, 7.6],
                "Plant Two STP_avg_TSS": [8.0, 9.0],
                "Plant Two STP_avg_Ammonical_Nitrogen": [2.0, 2.1],
                "Plant Two STP_avg_Total_Nitrogen": [4.0, 4.1],
            }
        )
        workbook = io.BytesIO()
        with pd.ExcelWriter(workbook, engine="openpyxl") as writer:
            source.to_excel(writer, sheet_name="Data", index=False)
            pd.DataFrame().to_excel(writer, sheet_name="Empty", index=False)

        result = parse_bangalore_workbook(workbook.getvalue())

        self.assertEqual(len(result), 4)
        self.assertEqual(result["plant_name"].unique().tolist(), ["Plant One", "Plant Two"])
        self.assertEqual(result.loc[0, "COD"], 12.0)
        self.assertEqual(result.loc[2, "pH"], 7.5)
        self.assertEqual(result["timestamp"].iloc[0], "2024-01-01 00:00:00")
        for feature in ("Dissolved_Oxygen", "Temperature", "Turbidity", "Flow_Rate"):
            self.assertTrue(result[feature].isna().all())
        self.assertFalse(np.isnan(result["Total_Nitrogen"]).any())


if __name__ == "__main__":
    unittest.main()
