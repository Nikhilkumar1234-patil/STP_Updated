import React, { useState, useEffect } from 'react';
import { 
  Database, 
  UploadCloud, 
  Download, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw,
  Search,
  Sparkles,
  Info,
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { fetchDatasetPreview, uploadDatasetFile } from '../services/api';

export default function DatasetView() {
  const [datasetMeta, setDatasetMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [previewPage, setPreviewPage] = useState(0);

  const loadPreview = async () => {
    setLoading(true);
    try {
      const data = await fetchDatasetPreview();
      setDatasetMeta(data);
    } catch (err) {
      console.error('Failed to fetch dataset preview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreview();
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus(null);
    try {
      const res = await uploadDatasetFile(file);
      setUploadStatus({
        type: 'success',
        message: `Successfully processed ${res.total_records} observations! Imputed ${res.missing_values_detected_and_imputed} missing sensor values. The model flagged ${res.anomalies_detected} anomalies (${res.anomaly_rate}%).`
      });
      setDatasetMeta(current => ({
        ...current,
        filename: res.filename,
        total_observations: res.total_records,
        total_columns: Object.keys(res.preview?.[0] || {}).length,
        preview: res.preview || []
      }));
      setPreviewPage(0);
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message: err.message || 'File upload failed'
      });
    } finally {
      setUploading(false);
    }
  };

  // Filter preview records
  const filteredRecords = datasetMeta?.preview?.filter(row => {
    if (!searchTerm) return true;
    return Object.values(row).some(v => 
      String(v).toLowerCase().includes(searchTerm.toLowerCase())
    );
  }) || [];

  const pageSize = 10;
  const paginatedRows = filteredRecords.slice(previewPage * pageSize, (previewPage + 1) * pageSize);
  const totalPages = Math.ceil(filteredRecords.length / pageSize);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Title & Research Disclaimer Banner */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
              <Database className="w-6 h-6 text-cyan-400" />
              <span>Dataset Ingestion & Quality Preprocessing</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Automated schema validation, missing value imputation, robust feature normalization, and Isolation Forest training data store.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href="/api/dataset/sample/download"
              download="sample_stp_sensor_data_1083.csv"
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-md transition"
            >
              <Download className="w-4 h-4" />
              <span>Download Literature CSV (1,083 Obs)</span>
            </a>
          </div>
        </div>

        {/* Prominent Literature Survey Disclaimer */}
        <div className="bg-blue-950/40 border border-blue-800/60 p-3 rounded-xl flex items-start space-x-2.5 text-xs text-blue-200">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-white">Notice of Synthetic Literature Dataset: </span>
            The default benchmark contains exactly <span className="font-bold text-cyan-300">1,083 observations</span> modeling Karnataka STP facilities (Bengaluru, Mysuru, Mangaluru).
            This default dataset is synthetically generated for demonstration and validation. Uploaded datasets are processed separately using the measurements they provide.
          </div>
        </div>
      </div>

      {/* Upload Zone & Preprocessing Pipeline Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upload File Box */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <UploadCloud className="w-4 h-4 text-cyan-400" />
              <span>Upload Wastewater Dataset</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Supports sensor telemetry CSV files and the Bangalore STP Excel workbook. System validates and cleans the measurements.
            </p>

            <div className="mt-4 border-2 border-dashed border-slate-700 hover:border-cyan-400 rounded-2xl p-6 text-center cursor-pointer transition relative group bg-slate-950/40">
              <input 
                type="file" 
                accept=".csv,.xlsx"
                onChange={handleFileUpload}
                disabled={uploading}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <div className="flex flex-col items-center">
                <FileSpreadsheet className="w-10 h-10 text-slate-400 group-hover:text-cyan-400 transition mb-2" />
                <span className="text-xs font-semibold text-slate-200">
                  {uploading ? 'Processing & Validating Dataset...' : 'Click or Drag & Drop CSV/XLSX Here'}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">
                  Excel workbook: Date and per-STP COD, BOD, pH, TSS, ammonical nitrogen, and total nitrogen
                </span>
              </div>
            </div>
          </div>

          {uploadStatus && (
            <div className={`mt-3 p-3 rounded-xl border text-xs flex items-start space-x-2 ${
              uploadStatus.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}>
              {uploadStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="leading-snug">{uploadStatus.message}</span>
            </div>
          )}
        </div>

        {/* Preprocessing Pipeline Summary */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg lg:col-span-2 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2 mb-1">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Automated Data Cleaning & ML Normalization Pipeline</span>
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Real-time statistical validation ensuring data consistency before Isolation Forest inference.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Total Observations:</span>
                <span className="text-lg font-mono font-bold text-white">
                  {datasetMeta?.total_observations || 1083}
                </span>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Available Columns:</span>
                <span className="text-lg font-mono font-bold text-cyan-300">
                  {datasetMeta?.total_columns || 19} Features
                </span>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Missing Values:</span>
                <span className="text-lg font-mono font-bold text-emerald-400">
                  0 (Cleaned)
                </span>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Normalization Scaler:</span>
                <span className="text-sm font-bold text-purple-300">
                  RobustScaler
                </span>
              </div>
            </div>

            {/* Steps Visual */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/60">
                <span className="font-bold text-cyan-400 block">Step 1: Ingest</span>
                <span className="text-[11px] text-slate-400">Load sensor telemetry CSV & parse datetimes.</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/60">
                <span className="font-bold text-cyan-400 block">Step 2: Clean</span>
                <span className="text-[11px] text-slate-400">Median fill for nulls; zero fallback when a sensor is entirely absent.</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/60">
                <span className="font-bold text-cyan-400 block">Step 3: Normalize</span>
                <span className="text-[11px] text-slate-400">Interquartile range outlier-resistant scaling.</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/60">
                <span className="font-bold text-cyan-400 block">Step 4: Predict</span>
                <span className="text-[11px] text-slate-400">Isolation Forest scoring & XAI rule extraction.</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Dataset Preview & Statistics Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Dataset Records Preview (First 50 Sampled)</h2>
            <p className="text-xs text-slate-400">Interactive inspection of sensor values, labels, and metadata</p>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search in dataset records..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPreviewPage(0); }}
              className="bg-slate-800 text-xs text-slate-200 pl-8 pr-3 py-1.5 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-400 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/90 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Record ID</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Plant ID</th>
                <th className="py-2.5 px-3">pH</th>
                <th className="py-2.5 px-3">DO (mg/L)</th>
                <th className="py-2.5 px-3">Temp (°C)</th>
                <th className="py-2.5 px-3">TSS (mg/L)</th>
                <th className="py-2.5 px-3">Turbidity (NTU)</th>
                <th className="py-2.5 px-3">Flow (m³/h)</th>
                <th className="py-2.5 px-3">COD</th>
                <th className="py-2.5 px-3">BOD</th>
                <th className="py-2.5 px-3">NH3-N</th>
                <th className="py-2.5 px-3">Total N</th>
                <th className="py-2.5 px-3">Model Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {loading ? (
                <tr>
                  <td colSpan="14" className="py-8 text-center text-slate-400">
                    Loading dataset preview...
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan="14" className="py-8 text-center text-slate-400">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30 transition">
                    <td className="py-2 px-3 text-slate-300 font-semibold">{row.record_id}</td>
                    <td className="py-2 px-3 text-slate-400">{row.timestamp}</td>
                    <td className="py-2 px-3 text-cyan-400">{row.plant_id}</td>
                    <td className="py-2 px-3 text-slate-200">{row.pH}</td>
                    <td className="py-2 px-3 text-slate-200">{row.Dissolved_Oxygen}</td>
                    <td className="py-2 px-3 text-slate-200">{row.Temperature}</td>
                    <td className="py-2 px-3 text-slate-200">{row.TSS}</td>
                    <td className="py-2 px-3 text-slate-200">{row.Turbidity}</td>
                    <td className="py-2 px-3 text-slate-200">{row.Flow_Rate}</td>
                    <td className="py-2 px-3 text-slate-200">{row.COD}</td>
                    <td className="py-2 px-3 text-slate-200">{row.BOD}</td>
                    <td className="py-2 px-3 text-slate-200">{row.NH3_N}</td>
                    <td className="py-2 px-3 text-slate-200">{row.Total_Nitrogen}</td>
                    <td className="py-2 px-3 font-sans">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (row.prediction_label || row.ground_truth_label) === 'ABNORMAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}>
                        {row.prediction_label || row.ground_truth_label || 'N/A'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-slate-950/80 px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div>
              Showing {previewPage * pageSize + 1} - {Math.min((previewPage + 1) * pageSize, filteredRecords.length)} of {filteredRecords.length}
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPreviewPage(p => Math.max(0, p - 1))}
                disabled={previewPage === 0}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-slate-200">
                Page {previewPage + 1} of {totalPages}
              </span>
              <button
                onClick={() => setPreviewPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={previewPage >= totalPages - 1}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 transition"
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
