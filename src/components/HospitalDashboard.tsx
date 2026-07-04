import React, { useState, useEffect } from 'react';
import { Patient, Hospital, Ambulance } from '../types';
import { 
  Heart, 
  Activity, 
  AlertCircle, 
  Clock, 
  MapPin, 
  CheckSquare, 
  Square, 
  ChevronRight, 
  Check, 
  Sparkles, 
  Clipboard, 
  Hospital as HospitalIcon, 
  ShieldCheck, 
  Sliders
} from 'lucide-react';

interface HospitalDashboardProps {
  patients: Patient[];
  ambulances: Ambulance[];
  hospitals: Hospital[];
  onAdmitPatient: (patientId: string, comments?: string) => Promise<void>;
}

export default function HospitalDashboard({
  patients,
  ambulances,
  hospitals,
  onAdmitPatient
}: HospitalDashboardProps) {
  // Automatically discover the correct hospital that has an active incoming emergency transfer to prevent blank idle states!
  const [activeHospitalId, setActiveHospitalId] = useState<string>(() => {
    const activePatient = patients.find(p => 
      p.targetHospitalId && 
      (p.status === 'Ambulance Assigned' || p.status === 'In Transit' || p.status === 'Arrived')
    );
    return activePatient?.targetHospitalId || 'hosp-2';
  });
  
  const [hasManuallySelected, setHasManuallySelected] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Auto-detect and switch to active incoming transfer terminal if the user is currently idle
  useEffect(() => {
    if (!hasManuallySelected) {
      const activePatient = patients.find(p => 
        p.targetHospitalId && 
        (p.status === 'Ambulance Assigned' || p.status === 'In Transit' || p.status === 'Arrived')
      );
      if (activePatient?.targetHospitalId && activePatient.targetHospitalId !== activeHospitalId) {
        setActiveHospitalId(activePatient.targetHospitalId);
      }
    }
  }, [patients, hasManuallySelected, activeHospitalId]);
  
  // Interactive preparation checklists
  const [prepChecklist, setPrepChecklist] = useState({
    erBedReady: false,
    gynaeNotified: false,
    icuPrepared: false,
    resuscitationWarmed: false,
    bloodMatched: false
  });

  const [admitComments, setAdmitComments] = useState('');

  const activeHospital = hospitals.find(h => h.id === activeHospitalId);

  // Incoming patients are those assigned to this hospital and not yet admitted
  const incomingPatients = patients.filter(p => 
    p.targetHospitalId === activeHospitalId && 
    (p.status === 'Ambulance Assigned' || p.status === 'In Transit' || p.status === 'Arrived')
  );

  const recentlyAdmittedPatients = patients.filter(p =>
    p.targetHospitalId === activeHospitalId && p.status === 'Admitted'
  );

  const selectedPatient = patients.find(p => p.id === selectedPatientId) || incomingPatients[0] || null;

  const activeAmbulance = selectedPatient?.assignedAmbulanceId
    ? ambulances.find(a => a.id === selectedPatient.assignedAmbulanceId)
    : null;

  const triggerFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => {
      setActionFeedback(null);
    }, 5000);
  };

  const toggleChecklist = (item: keyof typeof prepChecklist) => {
    setPrepChecklist(prev => ({ ...prev, [item]: !prev[item] }));
  };

  const handleCheckAll = () => {
    setPrepChecklist({
      erBedReady: true,
      gynaeNotified: true,
      icuPrepared: true,
      resuscitationWarmed: true,
      bloodMatched: true
    });
    triggerFeedback("✓ Checked all ER trauma preparation items!");
  };

  const handleAdmissionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    await onAdmitPatient(selectedPatient.id, admitComments || 'Admitted to emergency ward. Paramedic handover successfully signed off.');
    triggerFeedback(`🎉 Patient ${selectedPatient.name} successfully admitted to active care!`);
    
    // Reset Checklist & state
    setPrepChecklist({
      erBedReady: false,
      gynaeNotified: false,
      icuPrepared: false,
      resuscitationWarmed: false,
      bloodMatched: false
    });
    setAdmitComments('');
    setSelectedPatientId(null);
  };

  // Determine smart assistance prompts to guide the user step-by-step
  const getGuidedAssistantMessage = () => {
    if (selectedPatient && selectedPatient.status !== 'Admitted') {
      const isArrived = selectedPatient.status === 'Arrived';
      return {
        text: isArrived 
          ? `Patient ${selectedPatient.name} has arrived at the ER trauma bay!` 
          : `Patient ${selectedPatient.name} is currently in transit to this hospital.`,
        subtext: isArrived 
          ? `All telemetry is ready. Click the Quick-Admit bypass below to complete handover instantly, or complete the checklist.` 
          : `Review their continuous live telemetry and clinical summary below.`,
        action: {
          label: isArrived ? "⚡ Quick Admit (1-Click)" : "📋 Auto-Fill Checklist",
          handler: async () => {
            if (isArrived) {
              setPrepChecklist({
                erBedReady: true,
                gynaeNotified: true,
                icuPrepared: true,
                resuscitationWarmed: true,
                bloodMatched: true
              });
              await onAdmitPatient(selectedPatient.id, "Emergency admission finalized via Smart Guide quick bypass.");
              setSelectedPatientId(null);
              triggerFeedback(`🎉 Patient ${selectedPatient.name} admitted successfully!`);
            } else {
              setPrepChecklist({
                erBedReady: true,
                gynaeNotified: true,
                icuPrepared: true,
                resuscitationWarmed: true,
                bloodMatched: true
              });
              triggerFeedback("⚡ Set preparation checklist to Active!");
            }
          }
        }
      };
    }

    if (incomingPatients.length > 0) {
      const firstActive = incomingPatients[0];
      return {
        text: `Active Emergency Inbound: ${firstActive.name} is on the way!`,
        subtext: `Status: ${firstActive.status} • ETA: ${activeAmbulance?.etaMinutes ? `${activeAmbulance.etaMinutes}m` : 'Arrived'}. Review their case profile.`,
        action: {
          label: "🔍 Open Case Profile",
          handler: () => {
            setSelectedPatientId(firstActive.id);
          }
        }
      };
    }

    // Check if there are active patients at OTHER hospitals to guide the user
    const otherIncoming = patients.find(p => p.status !== 'Admitted' && p.status !== 'Registered' && p.targetHospitalId !== activeHospitalId);
    if (otherIncoming) {
      const otherHosp = hospitals.find(h => h.id === otherIncoming.targetHospitalId);
      return {
        text: `Maternal emergency active for ${otherIncoming.name} at another deck!`,
        subtext: `Currently assigned to ${otherHosp?.name || 'another facility'}. Switch terminals to view.`,
        action: {
          label: `Switch to ${otherHosp?.name.split(' ')[0] || 'Target'}`,
          handler: () => {
            if (otherIncoming.targetHospitalId) {
              setActiveHospitalId(otherIncoming.targetHospitalId);
              setSelectedPatientId(otherIncoming.id);
              setHasManuallySelected(true);
            }
          }
        }
      };
    }

    return {
      text: "Obstetric Intake Deck is currently clear.",
      subtext: "Awaiting active emergency transfers from the district Primary Health Centres.",
      action: null
    };
  };

  const guidedAssistantMessage = getGuidedAssistantMessage();

  return (
    <div id="hospital-dashboard-root" className="space-y-6">
      
      {/* 1. TOP BAR: Hospital Terminal Selector (Fixes hardcoded active unit problem) */}
      <div id="hospital-selector-panel" className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-black text-sm tracking-tight text-slate-850">Select Hospital Intake Deck</h3>
          <p className="text-xs text-slate-500 mt-0.5">Toggle terminals to view live incoming emergency transfers across different district facilities.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {hospitals.map((h) => {
            const isSelected = h.id === activeHospitalId;
            const hospitalPatientsCount = patients.filter(p => p.targetHospitalId === h.id && p.status !== 'Admitted').length;
            
            return (
              <button
                key={h.id}
                onClick={() => {
                  setActiveHospitalId(h.id);
                  setSelectedPatientId(null);
                  setHasManuallySelected(true);
                }}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-100'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                }`}
              >
                <HospitalIcon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                <div className="text-left">
                  <span className="block leading-none font-black">{h.name}</span>
                  <span className={`text-[9px] font-mono block mt-1 ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                    {h.type} Facility {hospitalPatientsCount > 0 ? `• ${hospitalPatientsCount} Active` : '• Idle'}
                  </span>
                </div>
                {hospitalPatientsCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse inline-block" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Smart Guided Assistant Banner */}
      {guidedAssistantMessage && (
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
          <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex items-start gap-3.5 relative z-10">
            <div className="w-10 h-10 bg-rose-950/60 border border-rose-900/40 rounded-xl flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-rose-400 animate-pulse" />
            </div>
            <div>
              <span className="text-[9px] uppercase tracking-widest font-mono text-rose-400 font-bold block">Smart Intake Assistant</span>
              <p className="text-xs font-bold text-slate-100 mt-1">{guidedAssistantMessage.text}</p>
              <p className="text-[10px] text-slate-400 mt-0.5 font-semibold">{guidedAssistantMessage.subtext}</p>
            </div>
          </div>
          {guidedAssistantMessage.action && (
            <button
              onClick={guidedAssistantMessage.action.handler}
              className="bg-rose-500 hover:bg-rose-600 text-slate-950 font-black text-xs py-2.5 px-4.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-all hover:scale-[1.02] active:scale-98 shadow-lg shadow-rose-950/20 cursor-pointer relative z-10"
            >
              <ShieldCheck className="w-4 h-4 text-slate-950" />
              <span>{guidedAssistantMessage.action.label}</span>
            </button>
          )}
        </div>
      )}

      {/* Global Feedback Banner */}
      {actionFeedback && (
        <div className="bg-slate-900 text-white border border-slate-800 px-6 py-3.5 rounded-xl flex items-center justify-between shadow-lg text-xs font-semibold animate-bounce">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse" />
            <span>{actionFeedback}</span>
          </div>
          <button onClick={() => setActionFeedback(null)} className="text-slate-400 hover:text-white uppercase text-[10px] font-bold">Dismiss</button>
        </div>
      )}

      {/* Grid Layout Container */}
      <div id="hospital-dashboard-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT: Incoming Emergency Patient list */}
        <div id="hospital-incoming-list" className="lg:col-span-4 bg-white rounded-2xl border border-slate-150 shadow-md shadow-slate-100/50 overflow-hidden flex flex-col h-[650px] transition-all">
          <div className="bg-gradient-to-r from-rose-600 to-rose-800 px-6 py-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md">
                <Heart className="w-5 h-5 text-rose-100 animate-pulse" />
              </div>
              <div>
                <h2 className="font-display font-black text-sm tracking-tight leading-tight">{activeHospital?.name}</h2>
                <p className="text-[9px] text-rose-100/90 font-mono tracking-wider uppercase mt-0.5">Obstetric Intake Deck</p>
              </div>
            </div>
          </div>

          {/* Incoming header */}
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center justify-between">
            <span>Incoming Ambulance Queue</span>
            <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-extrabold text-[9px]">{incomingPatients.length}</span>
          </div>

          {/* Scroller list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {incomingPatients.length > 0 ? (
              incomingPatients.map((patient) => {
                const isSelected = selectedPatient?.id === patient.id;
                const amb = patient.assignedAmbulanceId 
                  ? ambulances.find(a => a.id === patient.assignedAmbulanceId)
                  : null;

                return (
                  <div
                    key={patient.id}
                    id={`incoming-card-${patient.id}`}
                    onClick={() => setSelectedPatientId(patient.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer select-none ${
                      isSelected 
                        ? 'bg-rose-50/40 border-rose-500/30 ring-2 ring-rose-500/5 shadow-sm' 
                        : 'bg-white border-slate-150 hover:border-slate-250 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-sm font-bold text-slate-800 block leading-snug">{patient.name}</span>
                        <span className="text-[10px] text-slate-400 font-semibold mt-1 block">
                          Gestation: {patient.pregnancyWeek}W • Age: {patient.age}Y
                        </span>
                      </div>

                      <span className={`text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider ${
                        patient.riskScore === 'High' 
                          ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {patient.riskScore}
                      </span>
                    </div>

                    {/* ETA strip */}
                    <div className="mt-3 bg-slate-50 p-2.5 rounded-lg flex items-center justify-between text-[10px] text-slate-500 font-bold border border-slate-100">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                        <span>ETA: {amb?.etaMinutes ? `${amb.etaMinutes} mins` : 'Arrived at ER'}</span>
                      </span>
                      <span className="text-[9px] uppercase tracking-wider font-mono text-slate-400">Status: {patient.status}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-16 text-slate-400">
                <Clock className="w-12 h-12 mx-auto stroke-1 text-slate-300 mb-3" />
                <span className="text-xs font-semibold">No incoming emergency dispatches</span>
                <p className="text-[10px] text-slate-400 mt-2 px-4 leading-relaxed">
                  💡 Tip: Choose another hospital from the selector above, or use the Simulator to launch a transit!
                </p>
              </div>
            )}

            {/* Admitted section header */}
            <div className="px-6 py-3 bg-slate-50 border-y border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest mt-6 flex items-center justify-between">
              <span>Recently Admitted Handovers</span>
              <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-extrabold text-[9px]">{recentlyAdmittedPatients.length}</span>
            </div>

            <div className="space-y-2 pt-3">
              {recentlyAdmittedPatients.length > 0 ? (
                recentlyAdmittedPatients.map((patient) => (
                  <div
                    key={patient.id}
                    onClick={() => setSelectedPatientId(patient.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer text-xs transition-colors ${
                      selectedPatient?.id === patient.id 
                        ? 'bg-emerald-50/40 border-emerald-500/30 ring-2 ring-emerald-500/5' 
                        : 'bg-white border-slate-150 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">{patient.name}</span>
                      <span className="text-[9px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-bold border border-emerald-100 uppercase tracking-wider">
                        Admitted
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium block mt-1">{patient.village} • Obstetric Ward</span>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-[10px] text-slate-400 font-semibold">
                  No admitted patients in this shift.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Detailed Intake & Prep desk */}
        <div id="hospital-prep-desk" className="lg:col-span-8 bg-white rounded-2xl border border-slate-150 shadow-md shadow-slate-100/50 overflow-hidden flex flex-col h-[650px] transition-all">
          {selectedPatient ? (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Header profile */}
              <div className="bg-slate-50 border-b border-slate-100 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Incoming Case Profile</span>
                  <div className="flex items-center gap-2 mt-1">
                    <h3 className="font-display font-black text-slate-900 text-xl">{selectedPatient.name}</h3>
                    <span className={`text-[9px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                      selectedPatient.status === 'Admitted' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {selectedPatient.status}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-semibold block mt-1">
                    Age: {selectedPatient.age}Y • G{selectedPatient.gravida} P{selectedPatient.parity} • {selectedPatient.pregnancyWeek} Weeks Gestation (EDD: {selectedPatient.edd})
                  </span>
                </div>

                <div className="flex items-center gap-3.5 bg-white border border-slate-150 p-3.5 rounded-2xl shadow-xs shrink-0">
                  <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center shrink-0">
                    <Clock className="text-rose-600 animate-pulse w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Estimated ER Arrival</span>
                    <span className="text-sm font-black text-rose-700 block mt-0.5">
                      {selectedPatient.status === 'Arrived' ? 'Arrived at Triage Bay' : 
                       activeAmbulance?.etaMinutes ? `${activeAmbulance.etaMinutes} minutes` : 'In Transit'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scrollable details */}
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                
                {/* Vitals and Obstetric Risks */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Vitals Metrics Grid */}
                  <div className="border border-slate-150 p-5 rounded-2xl space-y-4">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-widest block border-b border-slate-100 pb-2 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-rose-600" /> 
                      <span>Active Intake Vitals</span>
                    </span>
                    
                    <div className="grid grid-cols-2 gap-3.5 text-xs">
                      <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-400 block text-[10px] uppercase font-black tracking-wider">Blood Pressure</span>
                        <span className={`text-base font-extrabold mt-1 block ${
                          (selectedPatient.vitals.bpSystolic >= 140 || selectedPatient.vitals.bpDiastolic >= 90) ? 'text-rose-700 font-black' : 'text-slate-800'
                        }`}>
                          {selectedPatient.vitals.bpSystolic}/{selectedPatient.vitals.bpDiastolic} <span className="text-[10px] font-bold text-slate-400">mmHg</span>
                        </span>
                      </div>

                      <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-400 block text-[10px] uppercase font-black tracking-wider">Hemoglobin (Hb)</span>
                        <span className={`text-base font-extrabold mt-1 block ${
                          selectedPatient.vitals.hemoglobin < 9 ? 'text-rose-700 font-black' : 'text-slate-800'
                        }`}>
                          {selectedPatient.vitals.hemoglobin} <span className="text-[10px] font-bold text-slate-400">g/dL</span>
                        </span>
                      </div>

                      <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-400 block text-[10px] uppercase font-black tracking-wider">Oxygen Sat (SpO2)</span>
                        <span className={`text-base font-extrabold mt-1 block ${
                          selectedPatient.vitals.oxygen < 95 ? 'text-rose-700 font-black' : 'text-slate-800'
                        }`}>
                          {selectedPatient.vitals.oxygen}% <span className="text-[10px] font-bold text-slate-400">SpO2</span>
                        </span>
                      </div>

                      <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                        <span className="text-slate-400 block text-[10px] uppercase font-black tracking-wider">Blood Sugar</span>
                        <span className={`text-base font-extrabold mt-1 block ${
                          selectedPatient.vitals.bloodSugar >= 140 ? 'text-rose-700 font-black' : 'text-slate-800'
                        }`}>
                          {selectedPatient.vitals.bloodSugar} <span className="text-[10px] font-bold text-slate-400">mg/dL</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Obstetrics Danger symptoms & history */}
                  <div className="border border-slate-150 p-5 rounded-2xl space-y-4">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-widest block border-b border-slate-100 pb-2">
                      Danger Symptoms & History
                    </span>
                    
                    <div className="flex flex-wrap gap-2">
                      {/* Obstetric History flags */}
                      {selectedPatient.prevCSection && (
                        <span className="text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1">
                          ⚠️ Prev C-Section
                        </span>
                      )}
                      {selectedPatient.prevMiscarriage && (
                        <span className="text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1">
                          ⚠️ Prev Miscarriage
                        </span>
                      )}

                      {/* Active warning symptoms list */}
                      {Object.entries(selectedPatient.symptoms)
                        .filter(([_, value]) => value)
                        .map(([key]) => (
                          <span key={key} className="text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1.5 rounded-lg uppercase tracking-wider">
                            {key.replace(/([A-Z])/g, ' $1')}
                          </span>
                        ))}

                      {Object.values(selectedPatient.symptoms).every(v => !v) && (
                        <span className="text-xs text-slate-400 font-semibold leading-relaxed">No maternal danger symptoms reported.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Server-side Gemini Clinical Summary / Assessment */}
                <div className="bg-gradient-to-br from-indigo-50/50 to-indigo-100/20 border border-indigo-100/80 rounded-2xl p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-indigo-900 uppercase tracking-widest block flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" /> 
                      <span>Gemini AI Clinical Evaluation Handover</span>
                    </span>
                    <span className="text-[9px] uppercase font-mono tracking-wider font-bold bg-white text-indigo-700 px-3 py-1 rounded-full border border-indigo-150">
                      Active Synthesis
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed font-semibold whitespace-pre-wrap">
                    {selectedPatient.clinicalSummary || "Awaiting advanced clinical evaluation. Check rules fallback."}
                  </p>
                  <div className="border-t border-indigo-100/40 pt-4 text-[11px] text-slate-600 font-semibold leading-relaxed space-y-1.5">
                    <span className="text-indigo-950 font-black block text-xs uppercase tracking-wider">Justifications & Protocols</span>
                    <span className="text-slate-600 whitespace-pre-wrap block leading-relaxed">{selectedPatient.aiReason}</span>
                  </div>
                </div>

                {/* Hospital ER preparation desk checkboxes */}
                {selectedPatient.status !== 'Admitted' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    {/* Preparation checkboxes */}
                    <div className="bg-slate-50 border border-slate-150 p-5 rounded-2xl space-y-3.5">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5 mb-2">
                        <span className="text-xs font-black text-slate-800 uppercase tracking-widest">ER Trauma Preparation List</span>
                        <button 
                          onClick={handleCheckAll}
                          className="text-[9px] uppercase tracking-wider bg-rose-100 text-rose-700 px-2 py-1 rounded-md font-bold hover:bg-rose-200 cursor-pointer transition-colors"
                        >
                          Check All
                        </button>
                      </div>
                      
                      {[
                        { key: 'erBedReady', label: 'Obstetric Trauma Bay / Bed Ready' },
                        { key: 'gynaeNotified', label: 'Gynecologist On-Duty Notified' },
                        { key: 'icuPrepared', label: 'Neonatal ICU Incubator Prepped' },
                        { key: 'resuscitationWarmed', label: 'Infant Resuscitation Cart Warmed' },
                        { key: 'bloodMatched', label: 'O-Negative Emergency Blood Reserved' }
                      ].map((item) => (
                        <button
                          key={item.key}
                          onClick={() => toggleChecklist(item.key as any)}
                          className="flex items-center gap-3.5 w-full text-left text-xs text-slate-700 font-bold select-none hover:bg-white/60 p-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          {(prepChecklist as any)[item.key] ? (
                            <CheckSquare className="w-4.5 h-4.5 text-rose-600 shrink-0" />
                          ) : (
                            <Square className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                          )}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Admittance signoff form */}
                    <form onSubmit={handleAdmissionSubmit} className="space-y-4">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-widest block border-b border-slate-200/60 pb-1.5">Patient Admittance Signoff</span>
                      
                      <div>
                        <textarea
                          value={admitComments}
                          onChange={(e) => setAdmitComments(e.target.value)}
                          placeholder="Enter clinical sign-off notes (e.g., patient successfully received, Magnesium Sulfate loading completed, transferred to delivery block)."
                          rows={3}
                          className="w-full text-xs border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10 rounded-xl p-3 bg-slate-50 outline-hidden resize-none font-semibold"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-rose-100 cursor-pointer transition-all active:scale-95"
                      >
                        <Check className="w-4.5 h-4.5 text-rose-100" /> 
                        <span>Admit Patient & Finalize Handover</span>
                      </button>
                    </form>
                  </div>
                )}

              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-6">
              <Clipboard className="w-12 h-12 stroke-1 text-slate-300 mb-3" />
              <span className="text-xs font-semibold">No patient selected</span>
              <span className="text-[10px] text-slate-400 mt-1 text-center max-w-xs">Select an incoming maternal emergency from the left queue to review clinical vitals and prepare the ER.</span>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
