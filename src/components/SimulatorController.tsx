import React from 'react';
import { Patient } from '../types';
import { Activity, Play, CheckCircle, RefreshCw, AlertTriangle, ShieldCheck, Truck, Hospital, Home } from 'lucide-react';

interface SimulatorControllerProps {
  patients: Patient[];
  onSimulateStep: (patientId: string) => Promise<void>;
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string | null) => void;
  onReset: () => void;
  isResetting: boolean;
}

export default function SimulatorController({
  patients,
  onSimulateStep,
  selectedPatientId,
  setSelectedPatientId,
  onReset,
  isResetting
}: SimulatorControllerProps) {
  // Find currently selected patient for simulator focus
  const activePatient = patients.find(p => p.id === selectedPatientId) || patients[0] || null;

  const steps = [
    { status: 'Registered', label: '1. Registration', desc: 'Registered in Village by ASHA worker', icon: Home },
    { status: 'Pending Referral', label: '2. AI Risk Triage', desc: 'Automated high-risk flags & triage summary generated', icon: AlertTriangle },
    { status: 'PHC Approved', label: '3. Referral Approved', desc: 'PHC Medical Officer approves and initiates transfer', icon: ShieldCheck },
    { status: 'Ambulance Assigned', label: '4. Transit Dispatched', desc: 'Ambulance and Trauma Hub assigned instantly', icon: Truck },
    { status: 'In Transit', label: '5. In Transit', desc: 'Paramedics update telemetry and monitor vitals on route', icon: Truck },
    { status: 'Arrived', label: '6. Arrived at ER', desc: 'Ambulance reaches triage bay, transfer starts', icon: Hospital },
    { status: 'Admitted', label: '7. Admitted', desc: 'Referral closed; clinical admission finalized', icon: CheckCircle }
  ];

  const handleSimulateNext = async () => {
    if (!activePatient) return;
    await onSimulateStep(activePatient.id);
  };

  const getStepIndex = (status: string) => {
    return steps.findIndex(s => s.status === status);
  };

  const activeStepIndex = activePatient ? getStepIndex(activePatient.status) : 0;

  return (
    <div id="simulator-controller-panel" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      
      {/* Simulation Selector & Actions (Sleek Dark Theme) */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between min-h-[540px] text-white shadow-xl relative overflow-hidden">
        {/* Subtle glowing ambient orb in background */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="space-y-5 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-800 border border-slate-700/50 rounded-xl flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <h3 className="font-display font-black text-sm tracking-tight text-slate-100">Pilot Simulation</h3>
              <span className="text-[9px] text-slate-400 block font-mono uppercase tracking-widest mt-0.5">Demonstration Sandbox</span>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed font-semibold">
            MaterGN7 streamlines critical obstetric handovers. Use this control deck to simulate clinical lifecycle stages. Watch status states synchronize across screens.
          </p>

          <div className="border-t border-slate-800 pt-5 space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Target Simulation Patient</label>
              <select
                value={selectedPatientId || ''}
                onChange={(e) => setSelectedPatientId(e.target.value || null)}
                className="w-full text-xs border border-slate-850 rounded-xl px-4 py-2.5 bg-slate-950 text-slate-200 outline-hidden font-semibold cursor-pointer focus:border-emerald-500 transition-colors"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id} className="bg-slate-950 text-slate-200">
                    {p.name} - {p.village} ({p.riskScore} Risk)
                  </option>
                ))}
              </select>
            </div>

            {activePatient && (
              <div className="bg-slate-950/80 border border-slate-850 p-4 rounded-xl text-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-300">Selected Profile</span>
                  <span className={`text-[9px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                    activePatient.riskScore === 'High' ? 'bg-rose-950/80 text-rose-400 border border-rose-900/40' :
                    activePatient.riskScore === 'Medium' ? 'bg-amber-950/80 text-amber-400 border border-amber-900/40' :
                    'bg-emerald-950/80 text-emerald-400 border border-emerald-900/40'
                  }`}>
                    {activePatient.riskScore} Risk
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 space-y-1 bg-slate-900/40 p-2.5 rounded-lg border border-slate-850/50">
                  <span className="font-black block text-slate-200">Current Phase: {activePatient.status}</span>
                  <p className="text-slate-400 font-semibold leading-relaxed mt-1">{activePatient.clinicalSummary}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Big Step Progression Trigger */}
        <div className="space-y-3 pt-5 relative z-10">
          {activePatient && activePatient.status !== 'Admitted' ? (
            <button
              onClick={handleSimulateNext}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 cursor-pointer transition-all active:scale-98"
            >
              <Play className="w-4 h-4 text-slate-950 fill-slate-950 animate-pulse" />
              <span>Simulate Next Stage Action</span>
            </button>
          ) : (
            <div className="bg-emerald-950/80 border border-emerald-900/40 text-emerald-400 text-xs font-black py-3 px-4 rounded-xl text-center">
              🎉 Workflow Complete! Referral closed with a safe obstetric admission.
            </div>
          )}

          <button
            onClick={onReset}
            disabled={isResetting}
            className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
            <span>Reset State to Default Seeds</span>
          </button>
        </div>
      </div>

      {/* Visual Coordination Timeline map */}
      <div className="lg:col-span-7 bg-white border border-slate-150 rounded-2xl p-6 flex flex-col justify-between min-h-[540px]">
        <div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4">Patient Coordination Journey</span>
          
          <div className="relative border-l-2 border-slate-100 pl-6 ml-4 space-y-4">
            {steps.map((step, idx) => {
              const isCompleted = idx < activeStepIndex;
              const isActive = idx === activeStepIndex;
              const StepIcon = step.icon;

              return (
                <div key={step.status} className="relative flex items-start gap-4 text-xs transition-all">
                  {/* Timeline dot badge */}
                  <div className={`absolute -left-[35px] top-0 w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                    isActive ? 'bg-indigo-600 text-white border-indigo-600 scale-110 shadow-md shadow-indigo-100 animate-pulse' :
                    isCompleted ? 'bg-emerald-500 text-white border-emerald-500' :
                    'bg-slate-50 text-slate-400 border-slate-200'
                  }`}>
                    <StepIcon className="w-3 h-3" />
                  </div>

                  <div className="flex-1 pb-1">
                    <div className="flex items-center gap-2">
                      <span className={`font-black uppercase tracking-tight text-[11px] ${
                        isActive ? 'text-indigo-600' :
                        isCompleted ? 'text-emerald-700' :
                        'text-slate-400'
                      }`}>
                        {step.label}
                      </span>
                      {isActive && (
                        <span className="text-[8px] font-black bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          ACTIVE PHASE
                        </span>
                      )}
                    </div>
                    <p className={`text-[10px] mt-0.5 leading-relaxed font-semibold ${isActive ? 'text-slate-800' : 'text-slate-400'}`}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Future roadmap indicators */}
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 mt-4 text-[10px] text-slate-400 space-y-1">
          <span className="font-bold text-slate-500 block uppercase">Product Core Concept:</span>
          <p className="leading-relaxed font-semibold">
            MaterGN7 streamlines referrals to Ramanagara District Hospital. Future development will support telemetry ABDM integration, Government Health Mission Analytics panels, wearable maternal IoT bands, and predictive district healthcare insights.
          </p>
        </div>
      </div>

    </div>
  );
}
