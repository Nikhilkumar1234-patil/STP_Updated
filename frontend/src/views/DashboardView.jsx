import React from 'react';
import { 
  Building2, 
  Activity, 
  CheckCircle, 
  AlertOctagon, 
  Bell, 
  Percent, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  MapPin,
  Flame,
  Radio
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';

export default function DashboardView({ summary, onSelectAnomaly, onNavigate }) {
  if (!summary) {
    return (
      <div className="flex items-center justify-center h-96 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mr-3"></div>
        <span>Loading Industrial Dashboard Telemetry...</span>
      </div>
    );
  }

  const { metrics, distribution, sensor_breakdown, plant_comparison, trends, recent_alerts } = summary;

  const statCards = [
    {
      title: 'Total STP Plants',
      value: metrics.total_plants,
      subtext: 'Karnataka Grid Demonstration',
      icon: Building2,
      color: 'from-blue-600 to-indigo-600',
      textColor: 'text-blue-400'
    },
    {
      title: 'Sensor Observations',
      value: metrics.total_readings.toLocaleString(),
      subtext: 'Validated Telemetry Records',
      icon: Activity,
      color: 'from-cyan-600 to-blue-600',
      textColor: 'text-cyan-400'
    },
    {
      title: 'Normal Operations',
      value: metrics.normal_readings.toLocaleString(),
      subtext: `${((metrics.normal_readings / metrics.total_readings) * 100).toFixed(1)}% Compliance`,
      icon: CheckCircle,
      color: 'from-emerald-600 to-teal-600',
      textColor: 'text-emerald-400'
    },
    {
      title: 'Abnormal Deviations',
      value: metrics.abnormal_readings.toLocaleString(),
      subtext: 'Isolation Forest Detections',
      icon: AlertOctagon,
      color: 'from-rose-600 to-red-600',
      textColor: 'text-rose-400'
    },
    {
      title: 'Active Alerts',
      value: metrics.active_alerts,
      subtext: 'Actionable In-Process Alerts',
      icon: Bell,
      color: 'from-amber-600 to-orange-600',
      textColor: 'text-amber-400'
    },
    {
      title: 'Anomaly Detection Rate',
      value: `${metrics.anomaly_detection_rate}%`,
      subtext: 'Contamination Baseline 8.2%',
      icon: Percent,
      color: 'from-purple-600 to-pink-600',
      textColor: 'text-purple-400'
    }
  ];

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

  return (
    <div className="space-y-6 pb-12">
      
      {/* Page Title & Status Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <span>STP Telemetry & Anomaly Supervisory Control</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time multi-variate Isolation Forest intelligence across Karnataka municipal sewage treatment plants.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="flex items-center space-x-1.5 text-xs bg-emerald-500/10 text-emerald-300 px-3 py-1.5 rounded-xl border border-emerald-500/30 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>AI Model Engine: Online</span>
          </span>
          <button
            onClick={() => onNavigate('sensors')}
            className="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-3.5 py-1.5 rounded-xl transition flex items-center space-x-1"
          >
            <span>Live Sensors</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 1. Stat Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div 
              key={i}
              className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-4 flex flex-col justify-between hover:border-slate-700 transition shadow-lg"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  {card.title}
                </span>
                <div className={`p-1.5 rounded-lg bg-gradient-to-tr ${card.color} text-white shadow-sm`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div>
                <span className={`text-2xl font-mono font-extrabold ${card.textColor} tracking-tight`}>
                  {card.value}
                </span>
                <p className="text-[11px] text-slate-400 font-medium mt-1 truncate">
                  {card.subtext}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Primary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Normal vs Abnormal Donut Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Operational Compliance Distribution
              </h3>
              <p className="text-xs text-slate-400">Normal vs AI-flagged anomaly observations</p>
            </div>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
              1,083 Total
            </span>
          </div>

          <div className="h-60 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36} 
                  wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center Donut Metric */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-6">
              <span className="text-xl font-mono font-bold text-emerald-400">
                {((metrics.normal_readings / metrics.total_readings) * 100).toFixed(0)}%
              </span>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Normal</span>
            </div>
          </div>
        </div>

        {/* Anomaly Trends Over Time (Area Chart) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Anomaly Detection Trends Over Time
              </h3>
              <p className="text-xs text-slate-400">Chronological distribution of abnormal events across observation timeline</p>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="flex items-center space-x-1 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span>Anomalies</span>
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAnom" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="anomalies" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorAnom)" name="Anomalies" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* 3. Sensor Breakdown & Plant-wise Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Sensor-wise Anomaly Bar Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Sensor-Wise Anomaly Distribution
              </h3>
              <p className="text-xs text-slate-400">Total detected faults grouped by primary parameter</p>
            </div>
            <span className="text-xs text-slate-400">10 Parameters</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={sensor_breakdown} 
                layout="vertical"
                margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
              >
                <XAxis type="number" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis dataKey="parameter" type="category" stroke="#94a3b8" tick={{ fontSize: 10 }} width={70} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 6, 6, 0]} name="Anomalies" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plant-wise Anomaly Comparison */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Plant-Wise Comparison & Anomaly Rate
              </h3>
              <p className="text-xs text-slate-400">Karnataka STP facilities (Bengaluru, Mysuru, Mangaluru)</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={plant_comparison} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                <XAxis dataKey="plant_name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                <Bar dataKey="total_readings" fill="#64748b" radius={[4, 4, 0, 0]} name="Total Readings" />
                <Bar dataKey="anomalies" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Anomalies" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* 4. Plant Operational Status Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-cyan-400" />
            <span>Karnataka STP Operational Status Overview</span>
          </h3>
          <button 
            onClick={() => onNavigate('plants')}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center space-x-1"
          >
            <span>Configure Operating Ranges</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plant_comparison.map((plant) => (
            <div 
              key={plant.plant_id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4 hover:border-slate-700 transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                    {plant.plant_id}
                  </span>
                  <h4 className="font-bold text-white text-sm mt-1">{plant.plant_name}</h4>
                  <span className="text-xs text-slate-400">{plant.location}</span>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                  Active
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 text-xs space-y-1.5 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Capacity:</span>
                  <span className="font-semibold text-slate-200">{plant.capacity_mld} MLD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Technology:</span>
                  <span className="font-semibold text-slate-200 truncate max-w-[130px]">{plant.technology}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Anomaly Rate:</span>
                  <span className="font-mono font-bold text-rose-400">{plant.anomaly_rate}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Recent Anomaly Alerts Stream */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide flex items-center space-x-2">
              <Bell className="w-4 h-4 text-rose-400" />
              <span>Real-Time Anomaly Alert Stream</span>
            </h3>
            <p className="text-xs text-slate-400">Live feed of statistical and process threshold deviations</p>
          </div>
          <button
            onClick={() => onNavigate('anomalies')}
            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1"
          >
            <span>View All Anomalies ({metrics.abnormal_readings})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Alert ID</th>
                <th className="py-2.5 px-3">Plant & Location</th>
                <th className="py-2.5 px-3">Sensor Parameter</th>
                <th className="py-2.5 px-3">Observed Value</th>
                <th className="py-2.5 px-3">Expected Range</th>
                <th className="py-2.5 px-3">Anomaly Score</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3 text-right">Diagnostic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recent_alerts.map((alert) => (
                <tr key={alert.anomaly_id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-3 font-mono font-semibold text-slate-300">
                    {alert.anomaly_id}
                  </td>
                  <td className="py-3 px-3">
                    <span className="font-medium text-white block">{alert.plant_name}</span>
                    <span className="text-[11px] text-slate-400">{alert.location}</span>
                  </td>
                  <td className="py-3 px-3 font-medium text-cyan-300">
                    {alert.sensor_name}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-rose-400">
                    {alert.observed_value} {alert.unit}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-400">
                    [{alert.expected_min} - {alert.expected_max} {alert.unit}]
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-200">
                    {alert.anomaly_score?.toFixed(3)}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getSeverityBadge(alert.severity)}`}>
                      {alert.severity}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                    {alert.timestamp}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => onSelectAnomaly(alert)}
                      className="px-2.5 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 rounded-lg border border-blue-500/30 text-xs font-medium transition inline-flex items-center space-x-1"
                    >
                      <span>Explain (XAI)</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
