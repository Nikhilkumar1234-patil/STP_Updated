import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  MapPin, 
  Sliders, 
  Save, 
  CheckCircle2, 
  PlusCircle, 
  Settings, 
  ShieldCheck,
  Activity,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { fetchPlants, fetchPlantThresholds, updatePlantThresholds, createPlant } from '../services/api';

export default function PlantsView({ plants, selectedPlant, setSelectedPlant, onRefresh }) {
  const [activePlantId, setActivePlantId] = useState(selectedPlant || 'STP-BLR-01');
  const [thresholds, setThresholds] = useState({});
  const [loadingThresh, setLoadingThresh] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // New Plant Form State
  const [newPlant, setNewPlant] = useState({
    plant_id: '',
    plant_name: '',
    location: '',
    capacity_mld: 50.0,
    technology: 'Sequential Batch Reactor (SBR)',
    contact_person: ''
  });
  const [newPlantError, setNewPlantError] = useState(null);

  useEffect(() => {
    if (selectedPlant) setActivePlantId(selectedPlant);
  }, [selectedPlant]);

  useEffect(() => {
    loadThresholds(activePlantId);
  }, [activePlantId]);

  const loadThresholds = async (pid) => {
    setLoadingThresh(true);
    setSaveSuccess(false);
    try {
      const data = await fetchPlantThresholds(pid);
      setThresholds(data.thresholds || {});
    } catch (err) {
      console.error('Failed to load thresholds:', err);
    } finally {
      setLoadingThresh(false);
    }
  };

  const handleThresholdChange = (param, field, value) => {
    setThresholds(prev => ({
      ...prev,
      [param]: {
        ...prev[param],
        [field]: parseFloat(value) || 0
      }
    }));
  };

  const handleSaveThresholds = async () => {
    try {
      await updatePlantThresholds(activePlantId, thresholds);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error('Error saving thresholds:', err);
    }
  };

  const handleCreatePlant = async (e) => {
    e.preventDefault();
    setNewPlantError(null);
    try {
      await createPlant(newPlant);
      setShowAddModal(false);
      if (onRefresh) onRefresh();
      setActivePlantId(newPlant.plant_id);
      setSelectedPlant(newPlant.plant_id);
    } catch (err) {
      setNewPlantError(err.message || 'Error creating plant');
    }
  };

  const activePlantObj = plants?.find(p => p.plant_id === activePlantId);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Title & Add Plant Action */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center space-x-2">
            <Building2 className="w-6 h-6 text-cyan-400" />
            <span>STP Location Facilities & Configurable Operating Ranges</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Plant-specific normal operating limits configured independently per STP technology and discharge standards across Karnataka.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Register New STP Facility</span>
        </button>
      </div>

      {/* Karnataka Demonstration Plants Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plants?.map((plant) => {
          const isActive = activePlantId === plant.plant_id;
          return (
            <div
              key={plant.plant_id}
              onClick={() => {
                setActivePlantId(plant.plant_id);
                setSelectedPlant(plant.plant_id);
              }}
              className={`p-5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between shadow-lg ${
                isActive
                  ? 'bg-slate-800/90 border-cyan-400 ring-2 ring-cyan-400/30'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                    {plant.plant_id}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                    {plant.status}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-white mb-1">{plant.plant_name}</h3>
                
                <div className="flex items-center space-x-1 text-xs text-slate-400 mb-3">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{plant.location}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 text-xs space-y-1.5 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Design Capacity:</span>
                  <span className="font-semibold text-white">{plant.capacity_mld} MLD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Technology:</span>
                  <span className="font-semibold text-slate-200 truncate max-w-[130px]">{plant.technology}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Alerts:</span>
                  <span className={`font-mono font-bold ${plant.active_alerts > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {plant.active_alerts || 0}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Plant-Specific Operating Thresholds Editor */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <Settings className="w-5 h-5 text-cyan-400" />
              <h2 className="text-base font-bold text-white">
                Operating Envelope Configuration for {activePlantObj?.plant_name}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Adjust minimum and maximum permissible sensor boundaries. The XAI rule engine uses these bounds to identify process breaches.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            {saveSuccess && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center space-x-1 bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-800/40">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Thresholds Persisted to Database!</span>
              </span>
            )}
            <button
              onClick={handleSaveThresholds}
              className="flex items-center space-x-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              <Save className="w-4 h-4" />
              <span>Save Plant Thresholds</span>
            </button>
          </div>
        </div>

        {/* 10 Parameter Threshold Config Rows */}
        {loadingThresh ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            Loading plant threshold profile...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.keys(thresholds).map((param) => {
              const item = thresholds[param];
              return (
                <div key={param} className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between space-x-3">
                  <div className="w-1/2">
                    <span className="text-xs font-bold text-slate-200 block truncate">
                      {param.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-slate-400 block truncate">
                      {item.description || 'Standard range'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Min ({item.unit}):</span>
                      <input
                        type="number"
                        step="0.1"
                        value={item.min}
                        onChange={(e) => handleThresholdChange(param, 'min', e.target.value)}
                        className="w-20 bg-slate-800 text-xs font-mono font-bold text-emerald-400 px-2 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Max ({item.unit}):</span>
                      <input
                        type="number"
                        step="0.1"
                        value={item.max}
                        onChange={(e) => handleThresholdChange(param, 'max', e.target.value)}
                        className="w-20 bg-slate-800 text-xs font-mono font-bold text-rose-400 px-2 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Modal to Register New STP */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in duration-200">
            <h2 className="text-base font-bold text-white mb-1">Register New Sewage Treatment Plant</h2>
            <p className="text-xs text-slate-400 mb-4">Add a new plant to the Karnataka monitoring grid with custom parameters.</p>

            {newPlantError && (
              <div className="mb-3 p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs rounded-lg">
                {newPlantError}
              </div>
            )}

            <form onSubmit={handleCreatePlant} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-300 block mb-1">Plant ID (e.g. STP-BLR-03):</label>
                <input
                  type="text"
                  required
                  value={newPlant.plant_id}
                  onChange={(e) => setNewPlant({ ...newPlant, plant_id: e.target.value })}
                  className="w-full bg-slate-800 text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Plant Name:</label>
                <input
                  type="text"
                  required
                  value={newPlant.plant_name}
                  onChange={(e) => setNewPlant({ ...newPlant, plant_name: e.target.value })}
                  className="w-full bg-slate-800 text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Location in Karnataka:</label>
                <input
                  type="text"
                  required
                  value={newPlant.location}
                  onChange={(e) => setNewPlant({ ...newPlant, location: e.target.value })}
                  placeholder="e.g. Hubballi, Karnataka"
                  className="w-full bg-slate-800 text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-300 block mb-1">Capacity (MLD):</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newPlant.capacity_mld}
                    onChange={(e) => setNewPlant({ ...newPlant, capacity_mld: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-800 text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label className="text-slate-300 block mb-1">Contact Officer:</label>
                  <input
                    type="text"
                    value={newPlant.contact_person}
                    onChange={(e) => setNewPlant({ ...newPlant, contact_person: e.target.value })}
                    className="w-full bg-slate-800 text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-300 block mb-1">Treatment Technology:</label>
                <select
                  value={newPlant.technology}
                  onChange={(e) => setNewPlant({ ...newPlant, technology: e.target.value })}
                  className="w-full bg-slate-800 text-white px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none focus:border-cyan-400"
                >
                  <option value="Sequential Batch Reactor (SBR)">Sequential Batch Reactor (SBR)</option>
                  <option value="Activated Sludge Process (ASP)">Activated Sludge Process (ASP)</option>
                  <option value="Membrane Bioreactor (MBR)">Membrane Bioreactor (MBR)</option>
                  <option value="Moving Bed Biofilm Reactor (MBBR)">Moving Bed Biofilm Reactor (MBBR)</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-500"
                >
                  Register Plant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
