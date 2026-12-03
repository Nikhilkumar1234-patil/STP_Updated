import React from 'react';
import { 
  LayoutDashboard, 
  Gauge, 
  AlertTriangle, 
  Database, 
  BrainCircuit, 
  Building2, 
  FileText,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, activeAlertCount = 0 }) {
  const navItems = [
    { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
    { id: 'sensors', label: 'Sensor Telemetry', icon: Gauge },
    { 
      id: 'anomalies', 
      label: 'Anomaly Intelligence', 
      icon: AlertTriangle,
      badge: activeAlertCount > 0 ? activeAlertCount : null
    },
    { id: 'dataset', label: 'Dataset Management', icon: Database },
    { id: 'ml', label: 'ML Model & Diagnostics', icon: BrainCircuit },
    { id: 'plants', label: 'STP Plants & Thresholds', icon: Building2 },
    { id: 'reports', label: 'Audit & Reports', icon: FileText },
  ];

  return (
    <aside className="w-64 bg-slate-900/95 border-r border-slate-800 flex flex-col justify-between shrink-0 min-h-[calc(100vh-61px)]">
      <div className="py-6 px-4">
        <div className="px-3 mb-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Monitoring Operations
          </p>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-100'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyan-400'
                  }`} />
                  <span>{item.label}</span>
                </div>

                {item.badge !== null && item.badge !== undefined && (
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    isActive ? 'bg-white text-blue-700' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info Card */}
      <div className="p-4 m-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <div className="flex items-center space-x-2 text-cyan-400 text-xs font-semibold mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>Isolation Forest Engine</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Unsupervised tree-based anomaly scoring for 10 biological & physical parameters.
        </p>
        <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
          <span>Karnataka STP Grid</span>
          <span className="text-emerald-400 font-mono">v2.0 Online</span>
        </div>
      </div>
    </aside>
  );
}
