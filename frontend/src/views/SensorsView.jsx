import React, { useState, useEffect } from 'react';
import { 
  Gauge, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  ChevronRight, 
  TrendingDown, 
  TrendingUp, 
  SlidersHorizontal,
  Info
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine, 
  ReferenceArea 
} from 'recharts';
import { fetchRealtimeSensors, fetchSensorHistory } from '../services/api';

export default function SensorsView({ selectedPlant, plants }) {
  const [realtimeData, setRealtimeData] = useState(null);
  const [selectedParam, setSelectedParam] = useState('Dissolved_Oxygen');
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Fetch realtime sensor cards
  useEffect(() => {
    let isMounted = true;
    async function loadRealtime() {
      setLoading(true);
      try {
        const data = await fetchRealtimeSensors(selectedPlant);
        if (isMounted) setRealtimeData(data);
      } catch (err) {
        console.error('Failed to load realtime sensors:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadRealtime();
    return () => { isMounted = false; };
  }, [selectedPlant]);

  // Fetch historical data for selected parameter
  useEffect(() => {
    let isMounted = true;
    async function loadHistory() {
      setHistoryLoading(true);
      try {
        const hist = await fetchSensorHistory(selectedParam, selectedPlant, 100);
        if (isMounted) setHistoryData(hist);
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        if (isMounted) setHistoryLoading(false);
      }
    }
    loadHistory();
    return () => { isMounted = false; };
  }, [selectedParam, selectedPlant]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ABNORMAL':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse';
      case 'WARNING':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      default:
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    }
  };

  const currentPlantObj = plants?.find(p => p.plant_id === selectedPlant) || {
    plant_name: 'Selected Plant',
    technology: 'Biological Treatment'
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header Info Banner */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
              Wastewater Sensor Parameters Telemetry
            </h1>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
              {selectedPlant}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Plant-specific calibrated thresholds for {currentPlantObj.plant_name} ({currentPlantObj.technology}).
          </p>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="flex items-center space-x-1.5 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Telemetry Sync:</span>
            <span className="font-mono text-cyan-300 font-semibold">{realtimeData?.timestamp || 'Active'}</span>
          </div>
        </div>
      </div>

      {/* 1. 10 Sensor Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {realtimeData?.sensors.map((sensor) => {
          const isSelected = selectedParam === sensor.param;
          return (
            <div
              key={sensor.param}
              onClick={() => setSelectedParam(sensor.param)}
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between shadow-lg ${
                isSelected
                  ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    {sensor.param.replace('_', ' ')}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(sensor.status)}`}>
                    {sensor.status}
                  </span>
                </div>

                <h3 className="text-xs font-bold text-slate-200 truncate" title={sensor.sensor_name}>
                  {sensor.sensor_name}
                </h3>

                <div className="my-2 flex items-baseline space-x-1.5">
                  <span className={`text-2xl font-mono font-extrabold tracking-tight ${
                    sensor.status === 'ABNORMAL' ? 'text-rose-400' : 'text-white'
                  }`}>
                    {sensor.current_reading}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">{sensor.unit}</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-slate-400 flex justify-between pt-2 border-t border-slate-800/80">
                  <span>Operating Range:</span>
                  <span className="font-mono text-emerald-400 font-semibold">
                    [{sensor.min_val} - {sensor.max_val} {sensor.unit}]
                  </span>
                </div>

                {/* Mini Sparkline Visualization */}
                {sensor.sparkline && sensor.sparkline.length > 0 && (
                  <div className="h-8 w-full mt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={sensor.sparkline.map((val, idx) => ({ val, idx }))}>
                        <Line
                          type="monotone"
                          dataKey="val"
                          stroke={sensor.status === 'ABNORMAL' ? '#ef4444' : '#38bdf8'}
                          strokeWidth={1.5}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Historical Deep-Dive Chart for Selected Parameter */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        
        {/* Deep-Dive Header with Parameter Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 bg-blue-600/20 text-blue-400 rounded-lg">
                <Gauge className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-white tracking-wide">
                Historical Telemetry & Operating Envelope
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Active parameter: <span className="text-cyan-300 font-bold">{historyData?.sensor_name || selectedParam}</span>.
              Safe threshold band highlighted with anomaly markers.
            </p>
          </div>

          {/* Parameter Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {realtimeData?.sensors.map((s) => (
              <button
                key={s.param}
                onClick={() => setSelectedParam(s.param)}
                className={`text-xs px-2.5 py-1 rounded-lg font-medium transition ${
                  selectedParam === s.param
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {s.param === 'Dissolved_Oxygen' ? 'DO' : s.param === 'Temperature' ? 'Temp' : s.param}
              </button>
            ))}
          </div>
        </div>

        {/* Statistical Summary Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-400 block">Configured Safe Minimum:</span>
            <span className="font-mono font-bold text-emerald-400">
              {historyData?.min_threshold} {historyData?.unit}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Configured Safe Maximum:</span>
            <span className="font-mono font-bold text-emerald-400">
              {historyData?.max_threshold} {historyData?.unit}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Historical Points Tracked:</span>
            <span className="font-mono font-bold text-cyan-300">
              {historyData?.data?.length || 0} Observations
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Anomalies Detected in Window:</span>
            <span className="font-mono font-bold text-rose-400">
              {historyData?.data?.filter(d => d.is_anomaly).length || 0} Events
            </span>
          </div>
        </div>

        {/* Interactive Chart */}
        <div className="h-80 w-full pt-2">
          {historyLoading ? (
            <div className="flex items-center justify-center h-full text-slate-400 text-xs">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-400 mr-2"></div>
              <span>Rendering Historical Telemetry Curve...</span>
            </div>
          ) : historyData?.data && historyData.data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData.data} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <defs>
                  <linearGradient id="paramColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="timestamp" 
                  stroke="#64748b" 
                  tick={{ fontSize: 10 }}
                  tickFormatter={(val) => val.split(' ')[1] || val}
                />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                  formatter={(value, name) => [`${value} ${historyData.unit}`, name === 'value' ? historyData.sensor_name : name]}
                />
                
                {/* Reference Lines for Minimum and Maximum Operating Thresholds */}
                <ReferenceLine 
                  y={historyData.min_threshold} 
                  stroke="#10b981" 
                  strokeDasharray="4 4" 
                  label={{ value: `Min: ${historyData.min_threshold}`, fill: '#10b981', fontSize: 10, position: 'insideBottomLeft' }} 
                />
                <ReferenceLine 
                  y={historyData.max_threshold} 
                  stroke="#ef4444" 
                  strokeDasharray="4 4" 
                  label={{ value: `Max: ${historyData.max_threshold}`, fill: '#ef4444', fontSize: 10, position: 'insideTopLeft' }} 
                />

                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#38bdf8" 
                  strokeWidth={2} 
                  fillOpacity={1} 
                  fill="url(#paramColor)" 
                  name="Observed Reading"
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (payload.is_anomaly) {
                      return (
                        <circle
                          key={`dot-${payload.timestamp}`}
                          cx={cx}
                          cy={cy}
                          r={5}
                          fill="#ef4444"
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      );
                    }
                    return null;
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400 text-xs">
              No historical data available.
            </div>
          )}
        </div>

        {/* Legend Notes */}
        <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
              <span>Sensor Telemetry Trace</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span>Isolation Forest Anomaly Dot</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-4 h-0.5 bg-emerald-400"></span>
              <span>Lower Baseline</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-4 h-0.5 bg-rose-400"></span>
              <span>Upper Threshold</span>
            </span>
          </div>

          <span className="italic">
            Operating thresholds are configured independently for {selectedPlant}.
          </span>
        </div>

      </div>

    </div>
  );
}
