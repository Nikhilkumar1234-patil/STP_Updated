import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import XaiModal from './components/XaiModal';
import DashboardView from './views/DashboardView';
import SensorsView from './views/SensorsView';
import AnomaliesView from './views/AnomaliesView';
import DatasetView from './views/DatasetView';
import MlHubView from './views/MlHubView';
import PlantsView from './views/PlantsView';
import ReportsView from './views/ReportsView';
import { fetchDashboardSummary, fetchPlants, resolveAnomaly, fetchAnomalyDetail } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedPlant, setSelectedPlant] = useState('STP-BLR-01');
  const [plants, setPlants] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [sumData, plantData] = await Promise.all([
        fetchDashboardSummary(),
        fetchPlants()
      ]);
      setSummary(sumData);
      setPlants(plantData);
      if (plantData.length > 0 && !selectedPlant) {
        setSelectedPlant(plantData[0].plant_id);
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Auto-refresh summary telemetry every 15 seconds
    const interval = setInterval(() => {
      fetchDashboardSummary().then(setSummary).catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectAnomaly = async (alert) => {
    try {
      const fullDetail = await fetchAnomalyDetail(alert.anomaly_id);
      setSelectedAnomaly(fullDetail);
    } catch (err) {
      setSelectedAnomaly(alert);
    }
  };

  const handleResolveAnomaly = async (anomalyId) => {
    try {
      await resolveAnomaly(anomalyId);
      setSelectedAnomaly(prev => prev ? { ...prev, status: 'RESOLVED' } : null);
      loadData();
    } catch (err) {
      console.error('Error resolving anomaly:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      {/* Top Industrial Navbar */}
      <Navbar 
        selectedPlant={selectedPlant}
        setSelectedPlant={setSelectedPlant}
        plants={plants}
        onRefresh={loadData}
      />

      <div className="flex flex-1">
        {/* Left Navigation Sidebar */}
        <Sidebar 
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          activeAlertCount={summary?.metrics?.active_alerts || 0}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <DashboardView 
              summary={summary}
              onSelectAnomaly={handleSelectAnomaly}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'sensors' && (
            <SensorsView 
              selectedPlant={selectedPlant}
              plants={plants}
            />
          )}

          {activeTab === 'anomalies' && (
            <AnomaliesView 
              plants={plants}
              onSelectAnomaly={handleSelectAnomaly}
            />
          )}

          {activeTab === 'dataset' && (
            <DatasetView />
          )}

          {activeTab === 'ml' && (
            <MlHubView 
              selectedPlant={selectedPlant}
              plants={plants}
              onSelectAnomaly={handleSelectAnomaly}
            />
          )}

          {activeTab === 'plants' && (
            <PlantsView 
              plants={plants}
              selectedPlant={selectedPlant}
              setSelectedPlant={setSelectedPlant}
              onRefresh={loadData}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView 
              summary={summary}
            />
          )}
        </main>
      </div>

      {/* Explainable AI Modal */}
      {selectedAnomaly && (
        <XaiModal 
          anomaly={selectedAnomaly}
          onClose={() => setSelectedAnomaly(null)}
          onResolve={handleResolveAnomaly}
        />
      )}
    </div>
  );
}
