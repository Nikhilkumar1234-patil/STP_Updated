import React, { useState, useEffect } from 'react';
import { Activity, ShieldAlert, Radio, RefreshCw, Zap, Bell, CheckCircle2 } from 'lucide-react';
import { triggerSimulationTick } from '../services/api';

export default function Navbar({ selectedPlant, setSelectedPlant, plants, onRefresh }) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [simMessage, setSimMessage] = useState(null);
  const [time, setTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSimulate = async (forceAnomaly = false) => {
    setIsSimulating(true);
    try {
      const res = await triggerSimulationTick(selectedPlant, forceAnomaly);
      setSimMessage({
        type: res.is_anomaly ? 'danger' : 'success',
        text: res.is_anomaly 
          ? `⚠️ Anomaly Injected: ${res.xai?.sensor_name || 'Telemetry'} (${res.severity})`
          : `✓ Normal Telemetry Stream Recorded (${res.plant_id})`
      });
      if (onRefresh) onRefresh();
    } catch (err) {
      setSimMessage({ type: 'danger', text: 'Simulation trigger error' });
    } finally {
      setIsSimulating(false);
      setTimeout(() => setSimMessage(null), 4000);
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-6 py-3.5 sticky top-0 z-30 shadow-lg">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Brand & System Status */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center shadow-md shadow-blue-500/20">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-lg tracking-tight text-white">AQUA-SENSE AI</span>
              <span className="text-xs bg-blue-500/20 text-blue-400 font-semibold px-2 py-0.5 rounded-full border border-blue-500/30">
                STP INTELLIGENCE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Industrial Wastewater Anomaly Detection & Monitoring • Karnataka Grid
            </p>
          </div>
        </div>

        {/* Live Simulation & Notifications Notification */}
        {simMessage && (
          <div className={`text-xs px-3 py-1.5 rounded-lg border font-medium flex items-center space-x-1.5 transition-all ${
            simMessage.type === 'danger'
              ? 'bg-rose-500/10 border-rose-500/40 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
          }`}>
            <span>{simMessage.text}</span>
          </div>
        )}

        {/* Action Controls & Plant Selector */}
        <div className="flex items-center space-x-3">
          {/* Active Plant Selector */}
          <div className="flex items-center space-x-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
            <span className="text-xs text-slate-400 font-medium">Plant:</span>
            <select
              value={selectedPlant}
              onChange={(e) => setSelectedPlant(e.target.value)}
              className="bg-transparent text-xs font-semibold text-cyan-300 focus:outline-none cursor-pointer"
            >
              {plants && plants.length > 0 ? (
                plants.map((p) => (
                  <option key={p.plant_id} value={p.plant_id} className="bg-slate-900 text-slate-200">
                    {p.plant_name} ({p.location.split(',')[0]})
                  </option>
                ))
              ) : (
                <option value="STP-BLR-01" className="bg-slate-900 text-slate-200">V-Valley STP (Bengaluru)</option>
              )}
            </select>
          </div>

          {/* Quick Simulation Buttons */}
          <button
            onClick={() => handleSimulate(false)}
            disabled={isSimulating}
            className="flex items-center space-x-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 transition font-medium"
            title="Inject a normal simulated reading to update telemetry"
          >
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            <span>Simulate Stream</span>
          </button>

          <button
            onClick={() => handleSimulate(true)}
            disabled={isSimulating}
            className="flex items-center space-x-1.5 text-xs bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 px-3 py-1.5 rounded-lg border border-rose-500/40 transition font-medium"
            title="Inject a simulated abnormal process fault to test Isolation Forest & XAI"
          >
            <Zap className="w-3.5 h-3.5 text-rose-400" />
            <span>Inject Anomaly</span>
          </button>

          {/* Refresh button */}
          <button
            onClick={onRefresh}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
            title="Refresh telemetry and metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Clock */}
          <div className="hidden lg:flex items-center space-x-1.5 text-xs text-slate-400 bg-slate-800/40 px-2.5 py-1.5 rounded-lg border border-slate-700/50">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-mono text-slate-300">{time} IST</span>
          </div>
        </div>
      </div>
    </header>
  );
}
