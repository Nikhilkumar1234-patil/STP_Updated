import React, { useState, useEffect } from 'react';
import { 
  BrainCircuit, 
  Cpu, 
  Play, 
  RefreshCw, 
  Sliders, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles,
  Zap,
  Info,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  SlidersHorizontal
} from 'lucide-react';
import { fetchModelInfo, retrainModel, predictSingleReading } from '../services/api';

export default function MlHubView({ selectedPlant, plants, onSelectAnomaly }) {
  const [modelInfo, setModelInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [retrainSuccess, setRetrainSuccess] = useState(null);

  // Retrain form parameters
  const [contamination, setContamination] = useState(0.08);
  const [randomState, setRandomState] = useState(42);
  const [nEstimators, setNEstimators] = useState(150);

  // Single Inference Sandbox state
  const [singleInputs, setSingleInputs] = useState({
    pH: 7.2,
    Dissolved_Oxygen: 2.8,
    Temperature: 26.0,
    TSS: 18.0,
    Turbidity: 4.8,
    Flow_Rate: 7500.0,
    COD: 68.0,
    BOD: 16.0,
    NH3_N: 2.6,
    Total_Nitrogen: 8.5
  });
  const [inferenceResult, setInferenceResult] = useState(null);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    loadModelInfo();
  }, []);

  const loadModelInfo = async () => {
    setLoading(true);
    try {
      const info = await fetchModelInfo();
      setModelInfo(info);
      if (info.contamination) setContamination(info.contamination);
      if (info.random_state) setRandomState(info.random_state);
      if (info.n_estimators) setNEstimators(info.n_estimators);
    } catch (err) {
      console.error('Error fetching model info:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainSuccess(null);
    try {
      const res = await retrainModel({
        contamination: parseFloat(contamination),
        random_state: parseInt(randomState),
        n_estimators: parseInt(nEstimators)
      });
      setRetrainSuccess({
        type: 'success',
        message: `Isolation Forest Retrained Successfully! Anomaly Rate: ${res.metadata.anomaly_rate}% across ${res.metadata.training_samples} observations.`
      });
      loadModelInfo();
    } catch (err) {
      setRetrainSuccess({
        type: 'error',
        message: err.message || 'Model retraining failed'
      });
    } finally {
      setRetraining(false);
    }
  };

  // Presets for sandbox testing
  const loadPreset = (preset) => {
    switch (preset) {
      case 'NORMAL':
        setSingleInputs({
          pH: 7.2,
          Dissolved_Oxygen: 2.9,
          Temperature: 25.5,
          TSS: 16.5,
          Turbidity: 4.2,
          Flow_Rate: 7450.0,
          COD: 65.0,
          BOD: 15.0,
          NH3_N: 2.4,
          Total_Nitrogen: 8.2
        });
        break;
      case 'AERATION_FAILURE':
        setSingleInputs({
          pH: 7.0,
          Dissolved_Oxygen: 0.45,
          Temperature: 27.0,
          TSS: 22.0,
          Turbidity: 5.5,
          Flow_Rate: 7500.0,
          COD: 98.0,
          BOD: 34.0,
          NH3_N: 11.5,
          Total_Nitrogen: 18.0
        });
        break;
      case 'ACID_SHOCK':
        setSingleInputs({
          pH: 4.3,
          Dissolved_Oxygen: 2.1,
          Temperature: 26.2,
          TSS: 28.0,
          Turbidity: 6.8,
          Flow_Rate: 7300.0,
          COD: 160.0,
          BOD: 30.0,
          NH3_N: 4.5,
          Total_Nitrogen: 11.0
        });
        break;
      case 'CLARIFIER_BULKING':
        setSingleInputs({
          pH: 7.3,
          Dissolved_Oxygen: 2.8,
          Temperature: 25.0,
          TSS: 92.0,
          Turbidity: 42.0,
          Flow_Rate: 7800.0,
          COD: 125.0,
          BOD: 25.0,
          NH3_N: 3.2,
          Total_Nitrogen: 9.8
        });
        break;
      default:
        break;
    }
  };

  const handlePredictSingle = async () => {
    setPredicting(true);
    try {
      const res = await predictSingleReading({
        plant_id: selectedPlant,
        ...singleInputs
      });
      setInferenceResult(res);
    } catch (err) {
      console.error('Prediction error:', err);
    } finally {
      setPredicting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Title */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <BrainCircuit className="w-6 h-6 text-purple-400" />
            <span>Machine Learning Architecture & Live Diagnostic Sandbox</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real Scikit-learn Isolation Forest model with Joblib persistence, configurable contamination, and XAI feature analysis.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs px-3 py-1.5 rounded-xl bg-purple-500/10 text-purple-300 border border-purple-500/30 font-medium flex items-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Joblib Persisted Artifact</span>
          </span>
        </div>
      </div>

      {/* Model Metadata & Retrain Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Model Specs Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <span>Model Architecture</span>
              </h2>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                ACTIVE
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Algorithm:</span>
                <span className="font-semibold text-white">Isolation Forest (iForest)</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Library:</span>
                <span className="font-mono text-cyan-300">Scikit-learn 1.9+</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Feature Scaling:</span>
                <span className="font-semibold text-slate-200">RobustScaler (IQR)</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Number of Trees (n_estimators):</span>
                <span className="font-mono font-bold text-slate-200">{modelInfo?.n_estimators || 150}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Contamination Ratio:</span>
                <span className="font-mono font-bold text-rose-400">{(contamination * 100).toFixed(1)}%</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-400">Random Seed:</span>
                <span className="font-mono text-slate-300">{modelInfo?.random_state || 42}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Last Trained:</span>
                <span className="font-mono text-[11px] text-slate-400">{modelInfo?.trained_at || 'Just Now'}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-slate-950/40 border border-slate-800 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300 block mb-0.5">Persistence Location:</span>
            <code className="text-cyan-400/90 text-[10px] break-all">
              backend/model_store/isolation_forest_model.joblib
            </code>
          </div>
        </div>

        {/* Retraining Hyperparameter Tuner */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg lg:col-span-2 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2 mb-1">
              <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
              <span>Hyperparameter Tuning & Retraining</span>
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Configure parameters and retrain the Isolation Forest model on the active dataset.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Contamination Slider */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-semibold">Contamination (Expected Outlier Rate):</span>
                  <span className="font-mono font-bold text-cyan-400">{(contamination * 100).toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.20"
                  step="0.005"
                  value={contamination}
                  onChange={(e) => setContamination(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 block">
                  Proportion of expected anomalies in wastewater stream (Typical: 5% - 10%).
                </span>
              </div>

              {/* Number of Estimators */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-semibold">n_estimators (Trees):</span>
                  <span className="font-mono font-bold text-cyan-400">{nEstimators}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="300"
                  step="25"
                  value={nEstimators}
                  onChange={(e) => setNEstimators(parseInt(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 block">
                  Number of decision trees isolating random sensor hyperplanes.
                </span>
              </div>

              {/* Random State */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 font-semibold block">Random State Seed:</span>
                <input
                  type="number"
                  value={randomState}
                  onChange={(e) => setRandomState(parseInt(e.target.value))}
                  className="w-full bg-slate-800 text-xs text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                />
                <span className="text-[10px] text-slate-400 block">
                  Ensures deterministic reproducibility of decision paths.
                </span>
              </div>
            </div>

            {retrainSuccess && (
              <div className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
                retrainSuccess.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{retrainSuccess.message}</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-end">
            <button
              onClick={handleRetrain}
              disabled={retraining}
              className="flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg transition"
            >
              <RefreshCw className={`w-4 h-4 ${retraining ? 'animate-spin' : ''}`} />
              <span>{retraining ? 'Retraining Isolation Forest...' : 'Retrain & Persist Model'}</span>
            </button>
          </div>
        </div>

      </div>

      {/* Interactive Single-Reading Inference Sandbox */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <Zap className="w-5 h-5 text-amber-400" />
              <span>Real-Time Inference Sandbox (Test Custom Telemetry)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Input custom sensor values or load literature fault scenarios to test live Isolation Forest classification and XAI rules.
            </p>
          </div>

          {/* Quick Scenario Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold mr-1">Load Preset:</span>
            <button
              onClick={() => loadPreset('NORMAL')}
              className="text-xs px-2.5 py-1 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60 rounded-lg border border-emerald-800/40 font-medium transition"
            >
              Normal Steady State
            </button>
            <button
              onClick={() => loadPreset('AERATION_FAILURE')}
              className="text-xs px-2.5 py-1 bg-rose-950/60 text-rose-300 hover:bg-rose-900/60 rounded-lg border border-rose-800/40 font-medium transition"
            >
              Blower Failure (Low DO)
            </button>
            <button
              onClick={() => loadPreset('ACID_SHOCK')}
              className="text-xs px-2.5 py-1 bg-amber-950/60 text-amber-300 hover:bg-amber-900/60 rounded-lg border border-amber-800/40 font-medium transition"
            >
              Acidic Shock Inflow
            </button>
            <button
              onClick={() => loadPreset('CLARIFIER_BULKING')}
              className="text-xs px-2.5 py-1 bg-purple-950/60 text-purple-300 hover:bg-purple-900/60 rounded-lg border border-purple-800/40 font-medium transition"
            >
              Clarifier Washout (High TSS)
            </button>
          </div>
        </div>

        {/* 10 Parameter Input Fields */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          {Object.keys(singleInputs).map((key) => (
            <div key={key} className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <label className="text-[11px] font-semibold text-slate-300 block mb-1 truncate">
                {key.replace('_', ' ')}
              </label>
              <input
                type="number"
                step="0.1"
                value={singleInputs[key]}
                onChange={(e) => setSingleInputs({ ...singleInputs, [key]: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-800 text-xs font-mono font-bold text-white px-2.5 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
              />
            </div>
          ))}
        </div>

        {/* Run Diagnostic Button */}
        <div className="flex justify-center">
          <button
            onClick={handlePredictSingle}
            disabled={predicting}
            className="flex items-center space-x-2 px-8 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-cyan-600/30 transition transform hover:scale-[1.02]"
          >
            <Play className="w-4 h-4" />
            <span>{predicting ? 'Computing Isolation Forest Decision Score...' : 'Run AI Diagnostic on Inputs'}</span>
          </button>
        </div>

        {/* Inference Result Display */}
        {inferenceResult && (
          <div className="mt-6 p-5 bg-slate-950/80 border border-slate-800 rounded-2xl animate-in fade-in duration-200 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <span className={`text-xs px-3 py-1 rounded-full font-bold border ${
                  inferenceResult.prediction.classification === 'ABNORMAL'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}>
                  CLASSIFICATION: {inferenceResult.prediction.classification}
                </span>

                {inferenceResult.prediction.classification === 'ABNORMAL' && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                    {inferenceResult.xai_explanation.severity} SEVERITY
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-4 text-xs">
                <div>
                  <span className="text-slate-400 mr-1.5">Anomaly Score:</span>
                  <span className="font-mono font-bold text-cyan-400 text-sm">
                    {inferenceResult.prediction.anomaly_score.toFixed(4)}
                  </span>
                </div>
              </div>
            </div>

            {/* XAI Rule Explanation */}
            <div>
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block mb-1">
                Rule-Based Diagnostic Explanation:
              </span>
              <p className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-slate-200 text-xs sm:text-sm leading-relaxed">
                {inferenceResult.xai_explanation.rule_explanation}
              </p>
            </div>

            {/* Possible Causes & Recommendations if abnormal */}
            {inferenceResult.prediction.classification === 'ABNORMAL' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-amber-950/20 p-3.5 rounded-xl border border-amber-900/40">
                  <span className="font-bold text-amber-400 block mb-1.5">Identified Possible Causes:</span>
                  <ul className="list-disc list-inside space-y-1 text-slate-300">
                    {inferenceResult.xai_explanation.possible_causes.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-900/40">
                  <span className="font-bold text-emerald-400 block mb-1.5">Recommended Actions:</span>
                  <ul className="space-y-1.5 text-slate-200">
                    {inferenceResult.xai_explanation.recommendations.map((r, idx) => (
                      <li key={idx} className="flex items-start space-x-1.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold shrink-0">
                          {r.priority}
                        </span>
                        <span>{r.action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
