import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Filter, 
  Search, 
  ExternalLink, 
  CheckCircle2, 
  RotateCcw,
  Building2,
  Calendar,
  Sliders,
  ChevronLeft,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { fetchAnomalies, resolveAnomaly } from '../services/api';

export default function AnomaliesView({ plants, onSelectAnomaly }) {
  const [anomalies, setAnomalies] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedPlant, setSelectedPlant] = useState('');
  const [selectedSensor, setSelectedSensor] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ACTIVE');
  const [page, setPage] = useState(0);
  const limit = 20;

  const loadAnomalies = async () => {
    setLoading(true);
    try {
      const res = await fetchAnomalies({
        plantId: selectedPlant || undefined,
        sensor: selectedSensor || undefined,
        severity: selectedSeverity || undefined,
        status: selectedStatus || undefined,
        limit,
        offset: page * limit
      });
      setAnomalies(res.anomalies);
      setTotal(res.total);
    } catch (err) {
      console.error('Failed to load anomalies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnomalies();
  }, [selectedPlant, selectedSensor, selectedSeverity, selectedStatus, page]);

  const handleResolve = async (anomalyId) => {
    try {
      await resolveAnomaly(anomalyId);
      loadAnomalies();
    } catch (err) {
      console.error('Error resolving anomaly:', err);
    }
  };

  const getSeverityBadge = (sev) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse';
      case 'HIGH':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'MEDIUM':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40';
      default:
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Banner */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
              <ShieldAlert className="w-6 h-6 text-rose-400" />
              <span>Anomaly Identification & XAI Diagnostics</span>
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time multi-sensor anomaly classification from Scikit-learn Isolation Forest engine with rule explanations.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-400">Total Filtered Anomalies:</span>
          <span className="font-mono font-bold text-cyan-300 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
            {total}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-wrap items-center gap-3">
        <div className="flex items-center space-x-2 text-xs text-slate-400 mr-2">
          <Filter className="w-4 h-4 text-cyan-400" />
          <span className="font-semibold uppercase tracking-wider">Filters:</span>
        </div>

        {/* Plant Filter */}
        <select
          value={selectedPlant}
          onChange={(e) => { setSelectedPlant(e.target.value); setPage(0); }}
          className="bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-400"
        >
          <option value="">All Karnataka STPs</option>
          {plants?.map(p => (
            <option key={p.plant_id} value={p.plant_id}>{p.plant_name}</option>
          ))}
        </select>

        {/* Sensor Filter */}
        <select
          value={selectedSensor}
          onChange={(e) => { setSelectedSensor(e.target.value); setPage(0); }}
          className="bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-400"
        >
          <option value="">All Sensor Parameters</option>
          <option value="pH">pH</option>
          <option value="Dissolved_Oxygen">Dissolved Oxygen (DO)</option>
          <option value="Temperature">Temperature</option>
          <option value="TSS">Total Suspended Solids (TSS)</option>
          <option value="Turbidity">Turbidity</option>
          <option value="Flow_Rate">Flow Rate</option>
          <option value="COD">COD</option>
          <option value="BOD">BOD</option>
          <option value="NH3_N">Ammonia Nitrogen (NH3-N)</option>
          <option value="Total_Nitrogen">Total Nitrogen</option>
        </select>

        {/* Severity Filter */}
        <select
          value={selectedSeverity}
          onChange={(e) => { setSelectedSeverity(e.target.value); setPage(0); }}
          className="bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-400"
        >
          <option value="">All Severity Levels</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        {/* Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => { setSelectedStatus(e.target.value); setPage(0); }}
          className="bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-400"
        >
          <option value="ACTIVE">Active Alerts Only</option>
          <option value="RESOLVED">Resolved Alerts</option>
          <option value="">All Statuses</option>
        </select>

        {/* Reset Filters */}
        {(selectedPlant || selectedSensor || selectedSeverity || selectedStatus !== 'ACTIVE') && (
          <button
            onClick={() => {
              setSelectedPlant('');
              setSelectedSensor('');
              setSelectedSeverity('');
              setSelectedStatus('ACTIVE');
              setPage(0);
            }}
            className="flex items-center space-x-1 text-xs text-slate-400 hover:text-white px-2 py-1.5 ml-auto transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Anomalies Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-3.5">Anomaly ID</th>
                <th className="py-3 px-3.5">STP Facility</th>
                <th className="py-3 px-3.5">Sensor Name</th>
                <th className="py-3 px-3.5">Observed Value</th>
                <th className="py-3 px-3.5">Expected Operating Range</th>
                <th className="py-3 px-3.5">Score</th>
                <th className="py-3 px-3.5">Severity</th>
                <th className="py-3 px-3.5">Timestamp</th>
                <th className="py-3 px-3.5 text-center">Status</th>
                <th className="py-3 px-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="10" className="py-12 text-center text-slate-400">
                    <div className="inline-flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-cyan-400"></div>
                      <span>Querying Anomaly Records...</span>
                    </div>
                  </td>
                </tr>
              ) : anomalies.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-12 text-center text-slate-400">
                    No anomalies match the current filter criteria.
                  </td>
                </tr>
              ) : (
                anomalies.map((anom) => (
                  <tr key={anom.anomaly_id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-3.5 font-mono font-semibold text-slate-300">
                      {anom.anomaly_id}
                    </td>
                    <td className="py-3 px-3.5">
                      <span className="font-semibold text-white block">{anom.plant_name}</span>
                      <span className="text-[11px] text-slate-400">{anom.location}</span>
                    </td>
                    <td className="py-3 px-3.5 font-medium text-cyan-300">
                      {anom.sensor_name}
                    </td>
                    <td className="py-3 px-3.5 font-mono font-bold text-rose-400">
                      {anom.observed_value} {anom.unit}
                    </td>
                    <td className="py-3 px-3.5 font-mono text-slate-400">
                      [{anom.expected_min} - {anom.expected_max} {anom.unit}]
                    </td>
                    <td className="py-3 px-3.5 font-mono text-slate-200">
                      {anom.anomaly_score?.toFixed(3)}
                    </td>
                    <td className="py-3 px-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${getSeverityBadge(anom.severity)}`}>
                        {anom.severity}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 font-mono text-slate-400 text-[11px]">
                      {anom.timestamp}
                    </td>
                    <td className="py-3 px-3.5 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        anom.status === 'RESOLVED' 
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                          : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                      }`}>
                        {anom.status}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => onSelectAnomaly(anom)}
                          className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 rounded-lg border border-blue-500/40 font-medium transition inline-flex items-center space-x-1"
                        >
                          <span>Explain XAI</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                        {anom.status !== 'RESOLVED' && (
                          <button
                            onClick={() => handleResolve(anom.anomaly_id)}
                            className="p-1 text-slate-400 hover:text-emerald-400 transition"
                            title="Mark as Resolved"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="bg-slate-950/80 px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div>
              Showing {page * limit + 1} - {Math.min((page + 1) * limit, total)} of {total} records
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-slate-200">
                Page {page + 1} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
