/**
 * API Service for STP Intelligent Monitoring System
 * Handles communication with the FastAPI backend.
 */

const BASE_URL = '/api';

export async function fetchHealth() {
  const res = await fetch(`${BASE_URL}/health`);
  return res.json();
}

export async function fetchDashboardSummary() {
  const res = await fetch(`${BASE_URL}/dashboard/summary`);
  if (!res.ok) throw new Error('Failed to fetch dashboard summary');
  return res.json();
}

export async function fetchRealtimeSensors(plantId = 'STP-BLR-01') {
  const res = await fetch(`${BASE_URL}/sensors/realtime?plant_id=${plantId}`);
  if (!res.ok) throw new Error('Failed to fetch realtime sensors');
  return res.json();
}

export async function fetchSensorHistory(param = 'Dissolved_Oxygen', plantId = 'STP-BLR-01', limit = 100) {
  const res = await fetch(`${BASE_URL}/sensors/history?param=${param}&plant_id=${plantId}&limit=${limit}`);
  if (!res.ok) throw new Error('Failed to fetch sensor history');
  return res.json();
}

export async function fetchAnomalies({ plantId, sensor, severity, status, limit = 50, offset = 0 } = {}) {
  const params = new URLSearchParams();
  if (plantId) params.append('plant_id', plantId);
  if (sensor) params.append('sensor', sensor);
  if (severity) params.append('severity', severity);
  if (status) params.append('status', status);
  params.append('limit', limit);
  params.append('offset', offset);

  const res = await fetch(`${BASE_URL}/anomalies?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch anomalies');
  return res.json();
}

export async function fetchAnomalyDetail(anomalyId) {
  const res = await fetch(`${BASE_URL}/anomalies/${anomalyId}`);
  if (!res.ok) throw new Error('Failed to fetch anomaly detail');
  return res.json();
}

export async function resolveAnomaly(anomalyId, notes = 'Resolved on-site by operator') {
  const res = await fetch(`${BASE_URL}/anomalies/${anomalyId}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes })
  });
  if (!res.ok) throw new Error('Failed to resolve anomaly');
  return res.json();
}

export async function fetchPlants() {
  const res = await fetch(`${BASE_URL}/plants`);
  if (!res.ok) throw new Error('Failed to fetch plants');
  return res.json();
}

export async function createPlant(plantData) {
  const res = await fetch(`${BASE_URL}/plants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(plantData)
  });
  if (!res.ok) throw new Error('Failed to create plant');
  return res.json();
}

export async function fetchPlantThresholds(plantId) {
  const res = await fetch(`${BASE_URL}/plants/${plantId}/thresholds`);
  if (!res.ok) throw new Error('Failed to fetch plant thresholds');
  return res.json();
}

export async function updatePlantThresholds(plantId, thresholds) {
  const res = await fetch(`${BASE_URL}/plants/${plantId}/thresholds`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ thresholds })
  });
  if (!res.ok) throw new Error('Failed to update thresholds');
  return res.json();
}

export async function fetchDatasetPreview() {
  const res = await fetch(`${BASE_URL}/dataset/preview`);
  if (!res.ok) throw new Error('Failed to fetch dataset preview');
  return res.json();
}

export async function uploadDatasetFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE_URL}/dataset/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Upload failed');
  }
  return res.json();
}

export async function fetchModelInfo() {
  const res = await fetch(`${BASE_URL}/ml/model-info`);
  if (!res.ok) throw new Error('Failed to fetch model info');
  return res.json();
}

export async function retrainModel(params = { contamination: 0.08, random_state: 42, n_estimators: 150 }) {
  const res = await fetch(`${BASE_URL}/ml/train`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  if (!res.ok) throw new Error('Failed to retrain model');
  return res.json();
}

export async function predictSingleReading(reading) {
  const res = await fetch(`${BASE_URL}/ml/predict-single`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reading)
  });
  if (!res.ok) throw new Error('Prediction failed');
  return res.json();
}

export async function triggerSimulationTick(plantId = 'STP-BLR-01', forceAnomaly = false) {
  const res = await fetch(`${BASE_URL}/simulation/tick?plant_id=${plantId}&force_anomaly=${forceAnomaly}`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error('Simulation tick failed');
  return res.json();
}
