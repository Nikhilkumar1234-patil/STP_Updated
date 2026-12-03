"""
Explainable AI (XAI) & Intelligent Recommendation Engine for STP Monitoring
Translates Isolation Forest anomaly predictions and sensor threshold deviations
into domain-specific wastewater engineering explanations and prioritized operator actions.
"""

from typing import Dict, List, Tuple, Any

# Sensor display labels & engineering units
SENSOR_METADATA = {
    "pH": {"name": "pH Level", "unit": "pH", "desc": "Hydrogen-ion activity in biological basin"},
    "Dissolved_Oxygen": {"name": "Dissolved Oxygen (DO)", "unit": "mg/L", "desc": "Aeration basin dissolved oxygen"},
    "Temperature": {"name": "Process Temperature", "unit": "°C", "desc": "Wastewater basin temperature"},
    "TSS": {"name": "Total Suspended Solids (TSS)", "unit": "mg/L", "desc": "Effluent suspended solids concentration"},
    "Turbidity": {"name": "Turbidity", "unit": "NTU", "desc": "Effluent water optical clarity"},
    "Flow_Rate": {"name": "Hydraulic Flow Rate", "unit": "m³/h", "desc": "Intake/discharge volumetric flow rate"},
    "COD": {"name": "Chemical Oxygen Demand (COD)", "unit": "mg/L", "desc": "Total organic and oxidizable pollutants"},
    "BOD": {"name": "Biochemical Oxygen Demand (BOD)", "unit": "mg/L", "desc": "Biodegradable organic matter load"},
    "NH3_N": {"name": "Ammonia Nitrogen (NH3-N)", "unit": "mg/L", "desc": "Un-ionized and ionized ammonia"},
    "Total_Nitrogen": {"name": "Total Nitrogen (TN)", "unit": "mg/L", "desc": "Total organic, nitrate and ammonia nitrogen"},
}

def analyze_anomaly(
    reading_dict: Dict[str, float],
    plant_thresholds: Dict[str, Dict[str, Any]],
    anomaly_score: float,
    z_scores: Dict[str, float] = None
) -> Dict[str, Any]:
    """
    Performs feature deviation analysis and rule-based XAI deduction.
    Identifies the primary abnormal parameter, contributing secondary parameters,
    computes severity level, derives possible causes and prioritized recommendations.
    """
    z_scores = z_scores or {}
    deviations = []
    
    for param, val in reading_dict.items():
        if param in plant_thresholds and isinstance(val, (int, float)):
            thresh = plant_thresholds[param]
            min_val = thresh.get("min", float("-inf"))
            max_val = thresh.get("max", float("inf"))
            unit = thresh.get("unit", SENSOR_METADATA.get(param, {}).get("unit", ""))
            
            is_low = val < min_val
            is_high = val > max_val
            
            if is_low or is_high:
                # Calculate deviation magnitude
                if is_low:
                    diff = min_val - val
                    pct = (diff / max(abs(min_val), 0.001)) * 100.0
                    direction = "BELOW_MIN"
                else:
                    diff = val - max_val
                    pct = (diff / max(abs(max_val), 0.001)) * 100.0
                    direction = "ABOVE_MAX"
                
                z = abs(z_scores.get(param, 0.0))
                # Combined importance score: z-score + percentage breach
                importance = z * 2.0 + (pct / 20.0)
                
                deviations.append({
                    "parameter": param,
                    "sensor_name": SENSOR_METADATA.get(param, {}).get("name", param),
                    "value": round(float(val), 2),
                    "min": min_val,
                    "max": max_val,
                    "unit": unit,
                    "direction": direction,
                    "diff": round(diff, 2),
                    "pct_deviation": round(pct, 1),
                    "z_score": round(z, 2),
                    "importance": round(importance, 2)
                })
    
    # Sort deviations by importance (most severe first)
    deviations.sort(key=lambda x: x["importance"], reverse=True)
    
    if not deviations:
        # Statistical outlier detected by Isolation Forest without single hard threshold breach
        # Find highest z-score feature
        sorted_z = sorted(z_scores.items(), key=lambda x: abs(x[1]), reverse=True)
        primary_param = sorted_z[0][0] if sorted_z else "Dissolved_Oxygen"
        val = reading_dict.get(primary_param, 0.0)
        thresh = plant_thresholds.get(primary_param, {"min": 0, "max": 10, "unit": ""})
        
        primary_dev = {
            "parameter": primary_param,
            "sensor_name": SENSOR_METADATA.get(primary_param, {}).get("name", primary_param),
            "value": round(float(val), 2),
            "min": thresh.get("min", 0),
            "max": thresh.get("max", 0),
            "unit": thresh.get("unit", ""),
            "direction": "STATISTICAL_CORRELATION_OUTLIER",
            "diff": 0.0,
            "pct_deviation": 0.0,
            "z_score": round(abs(z_scores.get(primary_param, 0.0)), 2),
            "importance": 1.0
        }
        contributing = []
    else:
        primary_dev = deviations[0]
        contributing = deviations[1:]

    # Determine Severity Level based on Anomaly Score and Breach Extent
    severity = calculate_severity(anomaly_score, primary_dev, len(deviations))
    
    # Generate XAI Explanation & Causes & Actions
    explanation, possible_causes, recommendations = generate_rules_explanation(
        primary_dev, contributing, reading_dict
    )
    
    return {
        "primary_parameter": primary_dev["parameter"],
        "sensor_name": primary_dev["sensor_name"],
        "observed_value": primary_dev["value"],
        "expected_min": primary_dev["min"],
        "expected_max": primary_dev["max"],
        "unit": primary_dev["unit"],
        "severity": severity,
        "anomaly_score": round(float(anomaly_score), 4),
        "rule_explanation": explanation,
        "contributing_factors": contributing,
        "possible_causes": possible_causes,
        "recommendations": recommendations,
        "disclaimer": "NOTE: Anomaly detection flags statistical and process deviations. Possible causes require on-site operator verification."
    }

def calculate_severity(anomaly_score: float, primary_dev: Dict, num_deviations: int) -> str:
    param = primary_dev.get("parameter", "")
    val = primary_dev.get("value", 0.0)
    
    # Critical overrides for acute plant failure risks:
    if param == "pH" and (val < 5.0 or val > 9.5):
        return "CRITICAL"
    if param == "Dissolved_Oxygen" and val < 0.6:
        return "CRITICAL"
    if param == "TSS" and val > 75.0:
        return "CRITICAL"
    if param == "Turbidity" and val > 30.0:
        return "CRITICAL"
    if num_deviations >= 3 and anomaly_score >= 0.65:
        return "CRITICAL"
        
    # High severity
    if anomaly_score >= 0.70 or num_deviations >= 2:
        return "HIGH"
    if primary_dev.get("pct_deviation", 0) > 40.0:
        return "HIGH"
        
    # Medium severity
    if anomaly_score >= 0.55 or primary_dev.get("pct_deviation", 0) > 15.0:
        return "MEDIUM"
        
    # Low severity
    return "LOW"

def generate_rules_explanation(
    primary_dev: Dict,
    contributing: List[Dict],
    all_readings: Dict[str, float]
) -> Tuple[str, List[str], List[Dict[str, str]]]:
    param = primary_dev["parameter"]
    val = primary_dev["value"]
    p_min = primary_dev["min"]
    p_max = primary_dev["max"]
    unit = primary_dev["unit"]
    direction = primary_dev["direction"]
    pct = primary_dev.get("pct_deviation", 0)
    
    causes = []
    recommendations = []
    
    if direction == "STATISTICAL_CORRELATION_OUTLIER":
        explanation = (
            f"Isolation Forest identified a multi-variate statistical anomaly. "
            f"While individual parameters lie close to boundary thresholds, their inter-sensor correlation matrix "
            f"deviates significantly from standard biological wastewater dynamics (z-score: {primary_dev.get('z_score', 0)})."
        )
        causes = [
            "Early stage biological imbalance before physical threshold limits are breached.",
            "Subtle sensor calibration drift across multiple interconnected monitoring probes.",
            "Transient flow turbulence affecting localized sensor chamber readings."
        ]
        recommendations = [
            {"priority": "Medium", "action": "Inspect physical sensor probes for bio-fouling or sediment build-up."},
            {"priority": "Low", "action": "Cross-check laboratory benchtop titrations against online telemetry."}
        ]
        return explanation, causes, recommendations

    # Specific parameter rule deductions
    if param == "Dissolved_Oxygen":
        if direction == "BELOW_MIN":
            explanation = (
                f"Dissolved Oxygen ({val} {unit}) has dropped {pct}% below the required aeration baseline "
                f"[{p_min} - {p_max} {unit}]. This poses a direct risk of biological sludge suffocation and denitrification disruption."
            )
            causes = [
                "Aeration blower mechanical trip, VFD fault, or intake air filter blockage.",
                "Coarse/fine bubble diffusers choked with biological solids or damaged membrane.",
                "Sudden incoming organic shock load (influent BOD surge) causing rapid oxygen depletion.",
                "DO sensor optical cap fouling, electrolyte exhaustion, or calibration offset."
            ]
            recommendations = [
                {"priority": "Immediate", "action": "Engage standby aeration blower and verify basin dissolved oxygen rise within 15 minutes."},
                {"priority": "High", "action": "Inspect DO sensor probe membrane; clean with demineralized water and recalibrate if necessary."},
                {"priority": "Medium", "action": "Throttle influent pump feed rate temporarily to lower organic oxygen demand."}
            ]
        else:
            explanation = (
                f"Dissolved Oxygen ({val} {unit}) is {pct}% higher than maximum aeration ceiling [{p_min} - {p_max} {unit}], "
                f"resulting in excessive energy consumption and potential pin-point floc shear."
            )
            causes = [
                "Blower VFD speed controller stuck at full frequency.",
                "Low incoming organic load (under-loaded aeration basin) reducing oxygen consumption.",
                "DO probe dry-out or false high reading due to entrained air bubbles on sensor head."
            ]
            recommendations = [
                {"priority": "High", "action": "Adjust blower VFD speed or modulate air delivery dampers down to reduce over-aeration."},
                {"priority": "Medium", "action": "Verify sensor immersion depth and clean probe tip from air bubbles."}
            ]

    elif param == "pH":
        if direction == "BELOW_MIN":
            explanation = (
                f"pH level of {val} {unit} has breached the lower threshold [{p_min} - {p_max} {unit}] by {pct}%. "
                f"Acidic conditions severely inhibit nitrifying bacteria and can corrode downstream concrete infrastructure."
            )
            causes = [
                "Uncontrolled acidic industrial discharge ingress into municipal collection network.",
                "Chemical dosing system failure (overdosing of acidic coagulant like alum or FeCl3).",
                "pH glass electrode reference junction contamination or zero-potential drift."
            ]
            recommendations = [
                {"priority": "Immediate", "action": "Inspect chemical coagulant dosing pump; stop or reduce dosing if overfeeding."},
                {"priority": "Immediate", "action": "Initiate caustic soda (NaOH) or hydrated lime dosing to neutralize basin pH to 7.2."},
                {"priority": "High", "action": "Take grab sample and verify with calibrated laboratory handheld pH meter."}
            ]
        else:
            explanation = (
                f"pH level of {val} {unit} is {pct}% above allowable discharge limit [{p_min} - {p_max} {unit}]. "
                f"Alkaline spikes disrupt microbial enzymatic activity and cause unionized ammonia toxicity."
            )
            causes = [
                "Industrial alkaline effluent (textile, laundry, or chemical cleaning discharge).",
                "Overdosing of alkaline chemicals (lime or caustic soda) during neutralization.",
                "Excessive algal bloom photosynthetic carbon dioxide consumption in open polishing lagoons."
            ]
            recommendations = [
                {"priority": "Immediate", "action": "Inspect lime/caustic dosing lines and close modulating valves if running."},
                {"priority": "High", "action": "Divert treated effluent to equalization / holding basin to prevent non-compliant environmental discharge."},
                {"priority": "High", "action": "Clean glass pH electrode with mild 0.1M HCl solution and re-calibrate with standard buffers."}
            ]

    elif param in ("TSS", "Turbidity"):
        explanation = (
            f"{primary_dev['sensor_name']} is recording {val} {unit}, exceeding threshold [{p_min} - {p_max} {unit}] "
            f"by {pct}%. This indicates solids carryover and filtration impairment in the tertiary treatment stage."
        )
        causes = [
            "Secondary clarifier sludge blanket rising due to denitrification (filamentous bulking or septic sludge).",
            "Return Activated Sludge (RAS) pump stoppage or insufficient recycling ratio.",
            "Dual media or rapid sand filter bed breakthrough requiring urgent backwash cycle.",
            "Turbidity optical sensor glass stained by microbial biofilm or suspended silt."
        ]
        recommendations = [
            {"priority": "Immediate", "action": "Inspect clarifier sludge blanket depth and verify RAS pump operating current."},
            {"priority": "High", "action": "Initiate backwash cycle on multi-grade sand and activated carbon filters."},
            {"priority": "Medium", "action": "Wipe optical turbidity sensor lens and check auto-cleaning wiper mechanism."}
        ]

    elif param == "Flow_Rate":
        explanation = (
            f"Hydraulic flow rate ({val} {unit}) is {pct}% outside designed operational envelope "
            f"[{p_min} - {p_max} {unit}], impacting biological retention time and hydraulic basin loading."
        )
        causes = [
            "Heavy storm water ingress / illicit rainwater drainage connection to municipal sewer lines.",
            "Lift station multiple booster pumps running simultaneously without level modulation.",
            "Electromagnetic flow meter transducer signal interference or empty pipe condition."
        ]
        recommendations = [
            {"priority": "Immediate", "action": "Divert peak surge flow into storm equalization balance tank."},
            {"priority": "High", "action": "Modulate variable speed raw sewage lift pumps to maintain steady design flow."},
            {"priority": "Medium", "action": "Check flow meter grounding rings and transducer converter signal status."}
        ]

    elif param in ("COD", "BOD"):
        explanation = (
            f"{primary_dev['sensor_name']} of {val} {unit} is {pct}% above discharge baseline "
            f"[{p_min} - {p_max} {unit}], indicating incomplete biological oxidation or organic shock load."
        )
        causes = [
            "Commercial or industrial organic dumping (dairy, slaughterhouse, or food processing batch discharge).",
            "Insufficient biomass inventory (low MLSS concentration in aeration basin).",
            "Inadequate hydraulic retention time (HRT) or dissolved oxygen starvation."
        ]
        recommendations = [
            {"priority": "Immediate", "action": "Extend aeration retention cycle time and boost aeration blower output."},
            {"priority": "High", "action": "Measure Mixed Liquor Suspended Solids (MLSS) and recalculate Sludge Retention Time (SRT)."},
            {"priority": "Medium", "action": "Trace upstream sewer trunk lines for intermittent commercial dumping."}
        ]

    elif param in ("NH3_N", "Total_Nitrogen"):
        explanation = (
            f"{primary_dev['sensor_name']} of {val} {unit} exceeds regulatory limit [{p_min} - {p_max} {unit}] "
            f"by {pct}%. This indicates breakdown or inhibition of the biological nitrification/denitrification cycle."
        )
        causes = [
            "Dissolved oxygen starvation in aerobic nitrification zone inhibiting Nitrosomonas and Nitrobacter.",
            "Low basin pH (< 6.8) or insufficient alkalinity required for ammonia conversion.",
            "Short-circuiting in anoxic selector zone preventing complete nitrate reduction.",
            "Toxic heavy metal or biocide ingress temporarily inhibiting nitrifying biomass."
        ]
        recommendations = [
            {"priority": "Immediate", "action": "Ensure aeration tank DO remains strictly above 2.5 mg/L to support nitrifiers."},
            {"priority": "High", "action": "Test alkalinity (bicarbonate) level; dose sodium carbonate/lime if alkalinity < 100 mg/L."},
            {"priority": "Medium", "action": "Verify internal nitrate recycling (IR) pump flow rate between aerobic and anoxic tanks."}
        ]

    else:
        # General parameter fallback
        explanation = (
            f"Sensor {primary_dev['sensor_name']} reading of {val} {unit} deviates from safe baseline "
            f"[{p_min} - {p_max} {unit}] by {pct}%."
        )
        causes = [
            "Process thermal or seasonal environmental variation.",
            "Sensor electronics drift or calibration interval expired.",
            "Transient hydraulic disturbance."
        ]
        recommendations = [
            {"priority": "Medium", "action": "Verify sensor output against independent handheld measurement."},
            {"priority": "Low", "action": "Review supervisory log for ambient environmental fluctuations."}
        ]

    # Incorporate contributing secondary deviations into explanation
    if contributing:
        secondary_names = [f"{c['sensor_name']} ({c['value']} {c['unit']})" for c in contributing[:2]]
        explanation += f" Concurrently, abnormal deviations were recorded in: {', '.join(secondary_names)}."

    return explanation, causes, recommendations
