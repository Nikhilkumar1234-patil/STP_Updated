import React from 'react';
import { 
  FileText, 
  Download, 
  CheckCircle2, 
  ShieldCheck, 
  FileSpreadsheet, 
  FileCode, 
  AlertTriangle,
  Clock,
  Printer
} from 'lucide-react';

export default function ReportsView({ summary }) {
  const metrics = summary?.metrics || {
    total_readings: 1083,
    normal_readings: 994,
    abnormal_readings: 89,
    active_alerts: 89,
    anomaly_detection_rate: 8.22
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Title */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <FileText className="w-6 h-6 text-cyan-400" />
            <span>Regulatory Compliance & Anomaly Audit Reports</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Export comprehensive anomaly logs and statistical summaries for KSPCB/CPCB environmental compliance reporting.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition"
          >
            <Printer className="w-4 h-4 text-slate-400" />
            <span>Print Report View</span>
          </button>
        </div>
      </div>

      {/* Export Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* CSV Export Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3 border border-emerald-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-white mb-1">Download Anomaly Audit Report (CSV)</h2>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Complete tabular export containing all detected anomalies with plant location, parameter, observed vs expected values, Isolation Forest scores, and severity rankings.
            </p>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs space-y-1 font-mono text-slate-300 mb-4">
              <div className="flex justify-between">
                <span>Format:</span>
                <span className="text-emerald-400">Comma Separated Values (.csv)</span>
              </div>
              <div className="flex justify-between">
                <span>Records Included:</span>
                <span className="text-white">{metrics.abnormal_readings} Flagged Anomalies</span>
              </div>
              <div className="flex justify-between">
                <span>Encoding:</span>
                <span className="text-slate-400">UTF-8 Standard</span>
              </div>
            </div>
          </div>

          <a
            href="/api/reports/download?format=csv"
            download="stp_anomaly_report.csv"
            className="flex items-center justify-center space-x-2 w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md transition"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV Report</span>
          </a>
        </div>

        {/* JSON Export Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3 border border-blue-500/20">
              <FileCode className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-white mb-1">Download Machine-Readable JSON Export</h2>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Structured JSON object feed suitable for external SCADA integration, automated webhook consumers, or supervisory enterprise reporting systems.
            </p>

            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs space-y-1 font-mono text-slate-300 mb-4">
              <div className="flex justify-between">
                <span>Format:</span>
                <span className="text-blue-400">JSON Object Array (.json)</span>
              </div>
              <div className="flex justify-between">
                <span>Metadata:</span>
                <span className="text-white">Full XAI Heuristics & Causes</span>
              </div>
              <div className="flex justify-between">
                <span>REST API Equivalent:</span>
                <span className="text-slate-400">GET /api/reports/download?format=json</span>
              </div>
            </div>
          </div>

          <a
            href="/api/reports/download?format=json"
            download="stp_anomaly_report.json"
            className="flex items-center justify-center space-x-2 w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md transition"
          >
            <Download className="w-4 h-4" />
            <span>Download JSON Export</span>
          </a>
        </div>

      </div>

      {/* Compliance Executive Summary Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Executive Summary & Literature Survey Alignment</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Overall Environmental Compliance:</span>
            <span className="text-xl font-bold font-mono text-emerald-400">
              {((metrics.normal_readings / metrics.total_readings) * 100).toFixed(1)}%
            </span>
            <p className="text-[11px] text-slate-400 mt-1">
              Percentage of sensor readings within safe operating limits.
            </p>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Isolation Forest Sensitivity:</span>
            <span className="text-xl font-bold font-mono text-cyan-300">
              {metrics.anomaly_detection_rate}%
            </span>
            <p className="text-[11px] text-slate-400 mt-1">
              Outlier detection rate closely aligning with literature standard of 8.0% - 10.0%.
            </p>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block mb-1">Actionable Incident Priority:</span>
            <span className="text-xl font-bold font-mono text-amber-400">
              {metrics.active_alerts} Alerts
            </span>
            <p className="text-[11px] text-slate-400 mt-1">
              Actionable diagnostic logs generated with operator recommendations.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
