import React from 'react';
import { 
  X, 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  Info, 
  Flame, 
  Cpu, 
  ArrowRight,
  TrendingDown,
  TrendingUp,
  FileCheck
} from 'lucide-react';

export default function XaiModal({ anomaly, onClose, onResolve }) {
  if (!anomaly) return null;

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

  const getPriorityBadge = (p) => {
    switch (p?.toLowerCase()) {
      case 'immediate':
        return 'bg-rose-600 text-white font-bold';
      case 'high':
        return 'bg-amber-500 text-slate-900 font-semibold';
      case 'medium':
        return 'bg-blue-600 text-white font-medium';
      default:
        return 'bg-slate-700 text-slate-300 font-normal';
    }
  };

  const observed = anomaly.observed_value;
  const minVal = anomaly.expected_min;
  const maxVal = anomaly.expected_max;
  const unit = anomaly.unit || '';

  // Visual Gauge Calculation: normalize observed relative to expected range
  const rangeSpan = Math.max(maxVal - minVal, 0.001);
  const gaugePercent = Math.min(Math.max(((observed - minVal) / rangeSpan) * 100, -10), 110);
  const isOutOfRange = observed < minVal || observed > maxVal;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden animate-in fade-in duration-200">
        
        {/* Header */}
        <div className="bg-slate-950/80 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-xl border ${getSeverityBadge(anomaly.severity)}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs text-slate-400">{anomaly.anomaly_id}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full border font-bold ${getSeverityBadge(anomaly.severity)}`}>
                  {anomaly.severity} SEVERITY
                </span>
                {anomaly.status === 'RESOLVED' && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    RESOLVED
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                {anomaly.sensor_name || anomaly.abnormal_parameter} Anomaly Diagnostic
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-slate-200 text-sm">
          
          {/* Metadata Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/80 text-xs">
            <div>
              <span className="text-slate-400 block">Plant:</span>
              <span className="font-medium text-slate-200">{anomaly.plant_name || anomaly.plant_id}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Location:</span>
              <span className="font-medium text-slate-200">{anomaly.location || 'Karnataka'}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Anomaly Score:</span>
              <span className="font-mono font-bold text-cyan-400">{anomaly.anomaly_score?.toFixed(4)}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Timestamp:</span>
              <span className="font-mono text-slate-300">{anomaly.timestamp}</span>
            </div>
          </div>

          {/* Value vs Operating Range Visual Comparison */}
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Parameter Range Deviation
              </span>
              <span className="text-xs font-mono text-slate-400">
                Safe Envelope: [{minVal} - {maxVal} {unit}]
              </span>
            </div>

            <div className="flex items-center justify-between text-base font-bold my-2">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 text-xs font-normal">Observed Value:</span>
                <span className={`text-xl font-mono ${isOutOfRange ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {observed} {unit}
                </span>
                {observed < minVal && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 flex items-center space-x-1">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>BELOW NORMAL</span>
                  </span>
                )}
                {observed > maxVal && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 flex items-center space-x-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>ABOVE NORMAL</span>
                  </span>
                )}
              </div>
            </div>

            {/* Range Bar Graphic */}
            <div className="mt-3 relative pt-3 pb-1">
              <div className="h-3 w-full bg-slate-800 rounded-full relative overflow-hidden flex">
                <div className="w-[15%] bg-rose-950/60 border-r border-rose-500/30"></div>
                <div className="w-[70%] bg-emerald-950/60 border-r border-rose-500/30"></div>
                <div className="w-[15%] bg-rose-950/60"></div>
              </div>

              {/* Observed Value Indicator Needle */}
              <div 
                className="absolute top-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none"
                style={{ left: `${Math.min(Math.max(gaugePercent, 5), 95)}%` }}
              >
                <div className="w-3 h-3 rotate-45 bg-cyan-400 shadow-md shadow-cyan-400/50"></div>
                <span className="text-[10px] font-mono text-cyan-300 bg-slate-900/90 px-1 rounded border border-cyan-400/40 mt-0.5">
                  {observed}
                </span>
              </div>

              <div className="flex justify-between text-[11px] text-slate-400 font-mono mt-2">
                <span>Min: {minVal} {unit}</span>
                <span className="text-emerald-400">Target Operating Zone</span>
                <span>Max: {maxVal} {unit}</span>
              </div>
            </div>
          </div>

          {/* 1. Why is observation abnormal? (XAI Deduction) */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-cyan-400 font-semibold text-xs tracking-wider uppercase">
              <Cpu className="w-4 h-4" />
              <span>Explainable AI Diagnostic</span>
            </div>
            <p className="bg-blue-950/30 border border-blue-900/50 p-3.5 rounded-xl text-slate-200 leading-relaxed text-sm">
              {anomaly.rule_explanation}
            </p>
          </div>

          {/* Contributing Secondary Factors */}
          {anomaly.contributing_factors && anomaly.contributing_factors.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Concurrently Contributing Deviations
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {anomaly.contributing_factors.map((cf, idx) => (
                  <div key={idx} className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800 text-xs flex justify-between items-center">
                    <div>
                      <span className="font-semibold text-slate-200">{cf.sensor_name}</span>
                      <span className="text-slate-400 block text-[11px]">
                        Deviation: {cf.pct_deviation}% ({cf.direction})
                      </span>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-amber-400 font-bold">{cf.value} {cf.unit}</span>
                      <span className="text-slate-400 text-[10px] block">z-score: {cf.z_score}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Possible Causes (Rule Engine) */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-amber-400 font-semibold text-xs tracking-wider uppercase">
              <Flame className="w-4 h-4" />
              <span>Identified Process & Equipment Causes</span>
            </div>
            
            <div className="bg-amber-950/20 border border-amber-900/40 p-3.5 rounded-xl space-y-2">
              <ul className="space-y-1.5 list-disc list-inside text-slate-300 text-xs sm:text-sm">
                {anomaly.possible_causes && anomaly.possible_causes.length > 0 ? (
                  anomaly.possible_causes.map((c, i) => (
                    <li key={i} className="leading-snug">{c}</li>
                  ))
                ) : (
                  <li>Process anomaly detected. Inspect localized treatment stage.</li>
                )}
              </ul>
              <div className="text-[11px] text-amber-300/80 italic pt-1 border-t border-amber-900/30 flex items-center space-x-1">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Possible causes are derived from expert rule heuristics and require physical on-site operator verification.</span>
              </div>
            </div>
          </div>

          {/* 3. Recommended Actions (Prioritized) */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-xs tracking-wider uppercase">
              <CheckCircle2 className="w-4 h-4" />
              <span>Prioritized Corrective Recommendations</span>
            </div>

            <div className="space-y-2">
              {anomaly.recommendations && anomaly.recommendations.length > 0 ? (
                anomaly.recommendations.map((rec, i) => (
                  <div key={i} className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-start space-x-3 text-xs sm:text-sm">
                    <span className={`text-[10px] px-2 py-0.5 rounded-md uppercase tracking-wide shrink-0 mt-0.5 ${getPriorityBadge(rec.priority)}`}>
                      {rec.priority}
                    </span>
                    <span className="text-slate-200 leading-snug">{rec.action}</span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400">Conduct standard inspection of the associated sensor channel.</div>
              )}
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="bg-slate-950/90 px-6 py-4 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-400 flex items-center space-x-1">
            <Info className="w-3.5 h-3.5 text-blue-400" />
            <span>Isolation Forest Anomaly ID: {anomaly.anomaly_id}</span>
          </div>

          <div className="flex items-center space-x-3">
            {anomaly.status !== 'RESOLVED' && onResolve && (
              <button
                onClick={() => onResolve(anomaly.anomaly_id)}
                className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-md transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Alert as Resolved</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 transition"
            >
              Close Diagnostic
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
