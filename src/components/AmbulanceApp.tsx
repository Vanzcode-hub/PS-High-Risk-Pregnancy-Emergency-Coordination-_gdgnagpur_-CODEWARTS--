import React, { useState, useEffect } from 'react';
import { Patient, Ambulance, Hospital } from '../types';
import { 
  Truck, 
  MapPin, 
  Phone, 
  CheckCircle, 
  Navigation, 
  Play, 
  Activity, 
  Heart, 
  AlertTriangle, 
  ShieldCheck, 
  Save, 
  Plus, 
  ArrowRight, 
  RefreshCw, 
  Wifi, 
  Compass, 
  Sliders, 
  HeartPulse, 
  Thermometer, 
  Droplet,
  Sparkles
} from 'lucide-react';

interface AmbulanceAppProps {
  ambulances: Ambulance[];
  patients: Patient[];
  hospitals: Hospital[];
  onUpdateAmbulanceStatus: (ambulanceId: string, status: Ambulance['status'], extra?: { lat?: number; lng?: number; etaMinutes?: number }) => Promise<void>;
}

export default function AmbulanceApp({
  ambulances,
  patients,
  hospitals,
  onUpdateAmbulanceStatus
}: AmbulanceAppProps) {
  // Duty Unit Selection State - Allow switching between units to prevent the "No active jobs" trap!
  const [activeAmbulanceId, setActiveAmbulanceId] = useState<string>(() => {
    const activeAmb = ambulances.find(a => a.currentPatientId);
    return activeAmb?.id || 'amb-1';
  });
  
  const [hasManuallySelected, setHasManuallySelected] = useState(false);
  const [transitProgress, setTransitProgress] = useState(0);
  const [simulatedSpeed, setSimulatedSpeed] = useState(72);
  
  // Local states for vital modifications (Transit Telemetry simulation)
  const [editBpSystolic, setEditBpSystolic] = useState<number>(120);
  const [editBpDiastolic, setEditBpDiastolic] = useState<number>(80);
  const [editOxygen, setEditOxygen] = useState<number>(98);
  const [editPulse, setEditPulse] = useState<number>(80);
  const [editBloodSugar, setEditBloodSugar] = useState<number>(100);
  const [editTemperature, setEditTemperature] = useState<number>(98.6);
  
  const [isSyncingTelemetry, setIsSyncingTelemetry] = useState(false);
  const [isBypassingAdmission, setIsBypassingAdmission] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const activeAmbulance = ambulances.find(a => a.id === activeAmbulanceId) || ambulances[0];

  // Automatically discover and auto-focus on the ambulance that has an active emergency transit job
  useEffect(() => {
    if (!hasManuallySelected) {
      const currentHasJob = activeAmbulance && activeAmbulance.currentPatientId;
      if (!currentHasJob) {
        const ambulanceWithJob = ambulances.find(a => a.currentPatientId);
        if (ambulanceWithJob && ambulanceWithJob.id !== activeAmbulanceId) {
          setActiveAmbulanceId(ambulanceWithJob.id);
        }
      }
    }
  }, [ambulances, activeAmbulanceId, activeAmbulance, hasManuallySelected]);
  
  // Retrieve the patient assigned to this ambulance
  const activePatient = activeAmbulance?.currentPatientId 
    ? patients.find(p => p.id === activeAmbulance.currentPatientId)
    : null;

  const targetHospital = activePatient?.targetHospitalId
    ? hospitals.find(h => h.id === activePatient.targetHospitalId)
    : null;

  // Sync edit values with active patient vitals when patient changes
  useEffect(() => {
    if (activePatient) {
      setEditBpSystolic(activePatient.vitals.bpSystolic);
      setEditBpDiastolic(activePatient.vitals.bpDiastolic);
      setEditOxygen(activePatient.vitals.oxygen);
      setEditPulse(activePatient.vitals.pulse);
      setEditBloodSugar(activePatient.vitals.bloodSugar || 100);
      setEditTemperature(activePatient.vitals.temperature || 98.6);
    }
  }, [activePatient?.id]);

  // Simulate progress & speed fluctuations when status is "On Route" or "Patient Onboard"
  useEffect(() => {
    let progressInterval: NodeJS.Timeout;
    let speedInterval: NodeJS.Timeout;

    if (activeAmbulance && (activeAmbulance.status === 'On Route' || activeAmbulance.status === 'Patient Onboard')) {
      progressInterval = setInterval(() => {
        setTransitProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 5; // steady incremental steps
        });
      }, 2500);

      speedInterval = setInterval(() => {
        // Vary speed realistically between 55km/h and 84km/h
        setSimulatedSpeed(prev => {
          const change = Math.floor(Math.random() * 11) - 5; // -5 to +5
          const newSpeed = prev + change;
          return Math.min(Math.max(newSpeed, 55), 84);
        });
      }, 1500);
    } else {
      setTransitProgress(0);
      setSimulatedSpeed(0);
    }

    return () => {
      clearInterval(progressInterval);
      clearInterval(speedInterval);
    };
  }, [activeAmbulance?.status, activeAmbulance?.id]);

  // Flash action feedback messages momentarily
  const triggerFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => {
      setActionFeedback(null);
    }, 5000);
  };

  const handleUpdateStatus = async (status: Ambulance['status']) => {
    if (!activeAmbulance) return;
    
    let eta = activeAmbulance.etaMinutes || 15;
    if (status === 'Reached Patient') {
      eta = 10;
    } else if (status === 'Patient Onboard') {
      eta = 8;
    } else if (status === 'Reached Hospital') {
      eta = 0;
    } else if (status === 'Available') {
      eta = 15;
    }

    try {
      await onUpdateAmbulanceStatus(activeAmbulance.id, status, {
        etaMinutes: eta
      });
      triggerFeedback(`Ambulance Unit status updated to "${status}"`);
    } catch (err: any) {
      console.error(err);
      triggerFeedback(`❌ Failed to update status: ${err.message}`);
    }
  };

  const handleSimulateAutoProgress = async () => {
    if (!activeAmbulance || !activePatient) return;

    if (activeAmbulance.status === 'On Route') {
      await handleUpdateStatus('Reached Patient');
    } else if (activeAmbulance.status === 'Reached Patient') {
      await handleUpdateStatus('Patient Onboard');
    } else if (activeAmbulance.status === 'Patient Onboard') {
      await handleUpdateStatus('Reached Hospital');
    }
  };

  // Submit in-transit telemetry update directly to the server!
  // This triggers re-assessment and updates the patient live.
  const handleSyncTelemetry = async () => {
    if (!activePatient) return;
    setIsSyncingTelemetry(true);
    try {
      const updatedVitals = {
        ...activePatient.vitals,
        bpSystolic: editBpSystolic,
        bpDiastolic: editBpDiastolic,
        oxygen: editOxygen,
        pulse: editPulse,
        bloodSugar: editBloodSugar,
        temperature: editTemperature
      };

      const res = await fetch(`/api/patients/${activePatient.id}/assess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vitals: updatedVitals,
          symptoms: activePatient.symptoms
        })
      });

      if (!res.ok) throw new Error("Central server rejected vital telemetry update.");
      
      // Update global context by issuing a soft ambulance status ping
      await onUpdateAmbulanceStatus(activeAmbulance.id, activeAmbulance.status, {
        etaMinutes: activeAmbulance.etaMinutes
      });

      triggerFeedback("⚡ Live telemetry synchronized with ER Trauma Bay! AI triage refreshed.");
    } catch (err: any) {
      console.error("Telemetry sync failed:", err);
      triggerFeedback(`❌ Sync failed: ${err.message}`);
    } finally {
      setIsSyncingTelemetry(false);
    }
  };

  // Emergency direct admission bypass - allows finalizing the patient admission directly
  // from this panel, avoiding the need to switch tabs if testing.
  const handleDirectAdmissionBypass = async () => {
    if (!activePatient) return;
    setIsBypassingAdmission(true);
    try {
      const res = await fetch(`/api/patients/${activePatient.id}/referral`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ADMIT_HOSPITAL',
          comments: `Admitted directly from Paramedic console. Telemetry synced with pre-arrival values. (Unit ${activeAmbulance.vehicleNo})`
        })
      });

      if (!res.ok) throw new Error("Bypass admission request failed.");
      
      // Soft ping to force main app to refresh state
      await onUpdateAmbulanceStatus(activeAmbulance.id, 'Available', { etaMinutes: 0 });
      setTransitProgress(0);
      triggerFeedback("🎉 Handoff completed! Patient safely admitted. Unit is now Available.");
    } catch (err: any) {
      console.error(err);
      triggerFeedback(`❌ Admission bypass failed: ${err.message}`);
    } finally {
      setIsBypassingAdmission(false);
    }
  };

  // Quick vital adjustment presets to make simulation easy
  const handleApplyPreset = (preset: 'stabilize' | 'deteriorate') => {
    if (preset === 'stabilize') {
      setEditBpSystolic(120);
      setEditBpDiastolic(80);
      setEditOxygen(99);
      setEditPulse(78);
      setEditTemperature(98.6);
      triggerFeedback("Applied Preset: Vitals Stabilized");
    } else {
      setEditBpSystolic(165);
      setEditBpDiastolic(110);
      setEditOxygen(93);
      setEditPulse(105);
      setEditTemperature(101.2);
      triggerFeedback("Applied Preset: Severe Hypertensive Distress / Hypoxia");
    }
  };

  // Tailored Obstetric Clinical Protocols based on the patient's vitals & symptoms
  const renderObstetricProtocol = () => {
    if (!activePatient) return null;

    const isSeverelyHypertensive = editBpSystolic >= 160 || editBpDiastolic >= 110;
    const isHypoxic = editOxygen < 95;
    const hasBleeding = activePatient.symptoms?.bleeding;
    const hasConvulsions = activePatient.symptoms?.convulsions;

    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4.5 space-y-3">
        <div className="flex items-center gap-2 text-amber-400 font-bold text-[11px] uppercase tracking-wider">
          <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
          <span>Active Pre-Hospital Obstetric Protocols</span>
        </div>
        
        <div className="space-y-2 text-xs text-slate-300">
          {isSeverelyHypertensive && (
            <div className="p-2.5 bg-rose-950/40 border-l-2 border-rose-500 rounded-r-lg space-y-1">
              <span className="font-bold text-rose-300 uppercase text-[10px]">⚠️ IMMINENT PRE-ECLAMPSIA PROTOCOL</span>
              <p className="leading-relaxed text-slate-300 font-semibold text-[11px]">
                Initiate Left Lateral recumbent position. Keep airway clear, suction on. Prepare Magnesium Sulfate (MgSO4) 4g slow IV loading dose as directed. Avoid loud sirens.
              </p>
            </div>
          )}

          {isHypoxic && (
            <div className="p-2.5 bg-sky-950/40 border-l-2 border-sky-500 rounded-r-lg space-y-1">
              <span className="font-bold text-sky-300 uppercase text-[10px]">⚠️ MATERNAL HYPOXIA / DISTRESS PROTOCOL</span>
              <p className="leading-relaxed text-slate-300 font-semibold text-[11px]">
                Deliver continuous high-flow humidified Oxygen via non-rebreather mask (10-15 Litres/min). Monitor oxygen levels. Confirm airway patency.
              </p>
            </div>
          )}

          {hasBleeding && (
            <div className="p-2.5 bg-red-950/40 border-l-2 border-red-500 rounded-r-lg space-y-1">
              <span className="font-bold text-red-300 uppercase text-[10px]">⚠️ OBSTETRIC HEMORRHAGE PROTOCOL</span>
              <p className="leading-relaxed text-slate-300 font-semibold text-[11px]">
                Establish dual large-bore IV lines. Keep patient warm. Monitor fluid counts. Rapid transport initiated. Notify maternal surgical wing.
              </p>
            </div>
          )}

          {!isSeverelyHypertensive && !isHypoxic && !hasBleeding && (
            <div className="p-2.5 bg-emerald-950/40 border-l-2 border-emerald-500 rounded-r-lg space-y-1">
              <span className="font-bold text-emerald-300 uppercase text-[10px]">✓ ROUTINE MATERNAL SUPPORT PROTOCOL</span>
              <p className="leading-relaxed text-slate-300 font-semibold text-[11px]">
                Maintain comfortable left lateral tilt position. Keep client warm, reassure family. Monitor vitals and fetal heart sound indicators every 15 minutes.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Check if some other ambulance has a patient
  const otherActiveAmbulance = ambulances.find(a => a.id !== activeAmbulanceId && !!a.currentPatientId);
  const otherPatient = otherActiveAmbulance?.currentPatientId ? patients.find(p => p.id === otherActiveAmbulance.currentPatientId) : null;

  // Find first patient that can be dispatched for demo
  const dispatchablePatient = patients.find(p => p.status === 'Pending Referral' || p.status === 'PHC Approved' || p.status === 'Registered');

  const getGuidedAmbulanceMessage = () => {
    if (activePatient) {
      if (activeAmbulance.status === 'On Route') {
        return {
          text: `🚨 Active Emergency Mission: Pick up ${activePatient.name} from ${activePatient.village}!`,
          subtext: "Navigate to the patient's village coordinates. When you arrive on location, click '📍 Reach Patient' below or trigger the next progress step.",
          action: {
            label: "📍 Reach Patient",
            handler: () => handleUpdateStatus('Reached Patient')
          }
        };
      } else if (activeAmbulance.status === 'Reached Patient') {
        return {
          text: `🏡 Arrived at Location: Ready to onboard ${activePatient.name}.`,
          subtext: "Initiate maternal first-aid protocols on the left. Click '🚑 Load Patient' when they are securely inside the vehicle.",
          action: {
            label: "🚑 Load Patient",
            handler: () => handleUpdateStatus('Patient Onboard')
          }
        };
      } else if (activeAmbulance.status === 'Patient Onboard') {
        return {
          text: `🚑 In Transit: Transporting ${activePatient.name} to ${targetHospital?.name || 'Ramanagara District Hospital'}.`,
          subtext: "Modify vital sliders on the right and sync telemetry to send clinical updates to the ER. Click the button to log arrival.",
          action: {
            label: "🏁 Complete ER Drop-Off",
            handler: () => handleUpdateStatus('Reached Hospital')
          }
        };
      } else if (activeAmbulance.status === 'Reached Hospital') {
        return {
          text: `🏁 Arrived at ER Trauma Bay: Transferring ${activePatient.name} to receiving OB/GYN doctors.`,
          subtext: "Awaiting the hospital team's intake signoff on the next tab, or click below to bypass waiting and admit them directly.",
          action: {
            label: "⚡ Bypass & Admit Directly",
            handler: handleDirectAdmissionBypass
          }
        };
      }
    }

    if (otherActiveAmbulance && otherPatient) {
      return {
        text: `Driver ${activeAmbulance.driverName} is currently idle, but Driver ${otherActiveAmbulance.driverName} is on an active mission!`,
        subtext: `Unit ${otherActiveAmbulance.vehicleNo} is transporting patient ${otherPatient.name}. Switch to their console view to track transit.`,
        action: {
          label: `Switch to ${otherActiveAmbulance.driverName.split(' ')[0]}'s Terminal`,
          handler: () => {
            setActiveAmbulanceId(otherActiveAmbulance.id);
            setTransitProgress(0);
            setHasManuallySelected(true);
            triggerFeedback(`Switched terminal view to driver ${otherActiveAmbulance.driverName}`);
          }
        }
      };
    }

    if (dispatchablePatient) {
      return {
        text: "Fleet Status: Standby. Ready for maternal emergency dispatches.",
        subtext: `You can fast-track testing by instantly dispatching patient ${dispatchablePatient.name} (${dispatchablePatient.village}) to this unit in 1-Click!`,
        action: {
          label: "🚀 Fast Demo Dispatch",
          handler: async () => {
            try {
              const res = await fetch(`/api/patients/${dispatchablePatient.id}/referral`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'ASSIGN_AMBULANCE',
                  ambulanceId: activeAmbulance.id,
                  hospitalId: 'hosp-2' // Ramanagara District Hospital
                })
              });
              if (!res.ok) throw new Error("Automatic assignment failed.");
              
              await onUpdateAmbulanceStatus(activeAmbulance.id, 'On Route', { etaMinutes: 12 });
              triggerFeedback(`🚀 Dispatched this unit to pick up ${dispatchablePatient.name}!`);
            } catch (err: any) {
              console.error(err);
              triggerFeedback(`❌ Auto-dispatch failed: ${err.message}`);
            }
          }
        }
      };
    }

    return {
      text: "All Paramedic Units are currently on standby (Idle).",
      subtext: "No active maternal emergency referrals. Go to the Pilot Sandbox to seed some patients.",
      action: null
    };
  };

  const guidedMessage = getGuidedAmbulanceMessage();

  return (
    <div id="ambulance-dashboard-wrapper" className="space-y-6">
      
      {/* 1. TOP BAR: Duty Unit Selection Panel (Fixes hardcoded active unit problem) */}
      <div id="ambulance-selector-panel" className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-black text-sm tracking-tight text-slate-850">Select Active Paramedic Unit</h3>
          <p className="text-xs text-slate-500 mt-0.5">Toggle active dashboard terminals to view live assigned dispatch jobs across the district.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {ambulances.map((amb) => {
            const hasJob = !!amb.currentPatientId;
            const assignedPatient = hasJob ? patients.find(p => p.id === amb.currentPatientId) : null;
            const isSelected = amb.id === activeAmbulanceId;

            return (
              <button
                key={amb.id}
                onClick={() => {
                  setActiveAmbulanceId(amb.id);
                  setTransitProgress(0);
                  setHasManuallySelected(true);
                }}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-md shadow-amber-100'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                }`}
              >
                <Truck className={`w-4 h-4 ${isSelected ? 'text-slate-950' : 'text-slate-400'}`} />
                <div className="text-left">
                  <span className="block leading-none font-black">{amb.driverName}</span>
                  <span className={`text-[9px] font-mono block mt-1 ${isSelected ? 'text-slate-900/90' : 'text-slate-400'}`}>
                    {amb.vehicleNo} {hasJob ? `• Active [${assignedPatient?.name.split(' ')[0]}]` : '• Idle'}
                  </span>
                </div>
                {hasJob && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse inline-block" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Smart Guided Mission Assistant Banner */}
      {guidedMessage && (
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex items-start gap-3.5 relative z-10">
            <div className="w-10 h-10 bg-amber-950/60 border border-amber-900/40 rounded-xl flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            </div>
            <div>
              <span className="text-[9px] uppercase tracking-widest font-mono text-amber-400 font-bold block">Smart Mission Assistant</span>
              <p className="text-xs font-bold text-slate-100 mt-1">{guidedMessage.text}</p>
              <p className="text-[10px] text-slate-400 mt-0.5 font-semibold">{guidedMessage.subtext}</p>
            </div>
          </div>
          {guidedMessage.action && (
            <button
              onClick={guidedMessage.action.handler}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs py-2.5 px-4.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-all hover:scale-[1.02] active:scale-98 shadow-lg shadow-amber-950/20 cursor-pointer relative z-10"
            >
              <ShieldCheck className="w-4 h-4 text-slate-950" />
              <span>{guidedMessage.action.label}</span>
            </button>
          )}
        </div>
      )}

      {/* Global Feedback Banner */}
      {actionFeedback && (
        <div className="bg-slate-900 text-white border border-slate-800 px-6 py-3.5 rounded-xl flex items-center justify-between shadow-lg text-xs font-semibold animate-bounce">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-amber-400 rounded-full animate-pulse" />
            <span>{actionFeedback}</span>
          </div>
          <button onClick={() => setActionFeedback(null)} className="text-slate-400 hover:text-white uppercase text-[10px] font-bold">Dismiss</button>
        </div>
      )}

      {/* 2. MAIN GRID LAYOUT */}
      <div id="ambulance-app-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT PANEL: Logged Paramedic Duty Controls Terminal */}
        <div id="ambulance-driver-panel" className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[640px] transition-all">
          
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-500 to-amber-700 px-6 py-5 text-slate-950 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-950/10 rounded-xl flex items-center justify-center backdrop-blur-md">
                <Truck className="w-5 h-5 text-slate-900 animate-pulse" />
              </div>
              <div>
                <h2 className="font-display font-black text-sm tracking-tight leading-none text-slate-950">Paramedic Duty Console</h2>
                <p className="text-[9px] text-slate-900/80 font-mono tracking-wider uppercase mt-1">Logged: {activeAmbulance?.driverName || 'Guest'}</p>
              </div>
            </div>
            <span className="text-[10px] font-mono bg-slate-950/10 border border-slate-950/15 px-3 py-1 rounded-lg uppercase font-black tracking-wider text-slate-900">
              {activeAmbulance?.vehicleNo}
            </span>
          </div>

          {/* Unit Status Ribbon with Toggle for offline units */}
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Unit Status</span>
              <span className={`text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-wider border flex items-center gap-1.5 ${
                activeAmbulance?.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border-emerald-150' :
                activeAmbulance?.status === 'On Route' ? 'bg-amber-50 text-amber-700 border-amber-150' :
                activeAmbulance?.status === 'Reached Patient' ? 'bg-indigo-50 text-indigo-700 border-indigo-150' :
                activeAmbulance?.status === 'Patient Onboard' ? 'bg-rose-50 text-rose-700 border-rose-150 animate-pulse' :
                activeAmbulance?.status === 'Reached Hospital' ? 'bg-sky-50 text-sky-700 border-sky-150' :
                'bg-slate-100 text-slate-700'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  activeAmbulance?.status === 'Available' ? 'bg-emerald-500 animate-pulse' :
                  activeAmbulance?.status === 'On Route' ? 'bg-amber-500 animate-pulse' :
                  activeAmbulance?.status === 'Reached Patient' ? 'bg-indigo-500' :
                  activeAmbulance?.status === 'Patient Onboard' ? 'bg-rose-500' : 
                  activeAmbulance?.status === 'Reached Hospital' ? 'bg-sky-500' : 'bg-slate-500'
                }`} />
                <span>{activeAmbulance?.status}</span>
              </span>
            </div>

            {/* Offline-to-Online Toggle */}
            {activeAmbulance?.status === 'Offline' && (
              <button
                onClick={() => handleUpdateStatus('Available')}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider py-1.5 px-3 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>Go On Duty</span>
              </button>
            )}
          </div>

          {/* Active Job Details Container */}
          <div className="flex-1 p-6 space-y-5 overflow-y-auto">
            {activePatient ? (
              <div className="space-y-4">
                
                {/* Patient Profile Card */}
                <div className="bg-rose-50/40 border border-rose-100 rounded-2xl p-4.5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[9px] font-black text-rose-700 uppercase tracking-widest block bg-rose-100/50 px-2 py-0.5 rounded-md w-max">ASSIGNED DISPATCH JOB</span>
                      <h4 className="text-base font-black text-slate-900 mt-2">{activePatient.name}</h4>
                      <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">Village: {activePatient.village} • Age: {activePatient.age}Y</span>
                    </div>
                    <span className={`text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider ${
                      activePatient.riskScore === 'High' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {activePatient.riskScore} RISK
                    </span>
                  </div>

                  {/* Vitals Summary Row */}
                  <div className="grid grid-cols-2 gap-2.5 text-[10px] bg-white p-3 rounded-xl border border-slate-100">
                    <div className="font-semibold text-slate-500">BP: <span className="font-black text-slate-800">{activePatient.vitals.bpSystolic}/{activePatient.vitals.bpDiastolic}</span></div>
                    <div className="font-semibold text-slate-500">Oxygen (SpO2): <span className="font-black text-slate-800">{activePatient.vitals.oxygen}%</span></div>
                    <div className="font-semibold text-slate-500">Gestation: <span className="font-black text-slate-800">{activePatient.pregnancyWeek} Weeks</span></div>
                    <div className="font-semibold text-slate-500">Hb Count: <span className="font-black text-slate-800">{activePatient.vitals.hemoglobin} g/dL</span></div>
                  </div>

                  {/* Communication Bar */}
                  <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-600 font-bold">
                      <Phone className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>Contact: {activePatient.mobile}</span>
                    </div>
                  </div>
                </div>

                {/* Transfer Endpoint Card */}
                {targetHospital && (
                  <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4 space-y-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Transfer Endpoint Destination</span>
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center shrink-0 border border-indigo-100">
                        <MapPin className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div>
                        <span className="text-xs font-black text-slate-800 block leading-tight">{targetHospital.name}</span>
                        <span className="text-[10px] text-slate-500 font-semibold block mt-1">{targetHospital.type} Specialised Trauma Facility</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Dispatch Progress Workflow Step Buttons */}
                <div className="space-y-3 pt-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Workflow Dispatch Gates</span>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      disabled={activeAmbulance.status !== 'On Route'}
                      onClick={() => handleUpdateStatus('Reached Patient')}
                      className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white font-black text-xs py-3 px-4 rounded-xl cursor-pointer transition-all active:scale-95 shadow-sm"
                    >
                      1. Reached Patient
                    </button>
                    <button
                      disabled={activeAmbulance.status !== 'Reached Patient'}
                      onClick={() => handleUpdateStatus('Patient Onboard')}
                      className="bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:hover:bg-rose-600 text-white font-black text-xs py-3 px-4 rounded-xl cursor-pointer transition-all active:scale-95 shadow-sm"
                    >
                      2. Patient Onboard
                    </button>
                  </div>

                  <button
                    disabled={activeAmbulance.status !== 'Patient Onboard'}
                    onClick={() => handleUpdateStatus('Reached Hospital')}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white font-black text-xs py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-100 cursor-pointer transition-all active:scale-95"
                  >
                    <CheckCircle className="w-4.5 h-4.5 text-emerald-100" /> 
                    <span>3. Complete ER Drop-Off</span>
                  </button>

                  {/* Auto step progression simulator */}
                  <div className="pt-1.5">
                    <button
                      onClick={handleSimulateAutoProgress}
                      className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-wider py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 text-slate-500" /> 
                      <span>Advance Simulated Progress Step</span>
                    </button>
                  </div>
                </div>

                {/* Patient Vitals Protocol */}
                {renderObstetricProtocol()}

              </div>
            ) : (
              <div className="text-center py-20 text-slate-400">
                <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                  <CheckCircle className="w-8 h-8 stroke-1.5 text-emerald-600 animate-pulse" />
                </div>
                <span className="text-sm font-black text-slate-800 block mb-1">Duty Completed / No active jobs</span>
                <span className="text-xs text-slate-500 block px-6 leading-relaxed mt-2">
                  Awaiting emergency dispatch synchronization from Ramanagara PHC coordination command deck.
                </span>
                <p className="text-[10px] text-slate-400 mt-4 px-4">
                  💡 Tip: Go to the <span className="font-bold text-indigo-600">Pilot Simulator Sandbox</span> or the <span className="font-bold text-indigo-600">Emergency Command Center</span> to assign an emergency patient referral to this ambulance unit!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Live GPS Navigation Radar Map & Medical Telemetry Screen (High Contrast dark console) */}
        <div id="ambulance-map-section" className="lg:col-span-7 bg-slate-950 rounded-2xl border border-slate-900 shadow-xl p-6 flex flex-col justify-between overflow-hidden relative text-white min-h-[640px]">
          
          {/* Subtle glowing ambient overlay */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

          {/* Top diagnostic metadata bar */}
          <div className="flex items-center justify-between border-b border-slate-900 pb-4 z-10">
            <div className="flex items-center gap-2">
              <Compass className="w-4.5 h-4.5 text-amber-500 animate-spin-slow" />
              <div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">TELEMETRY GUIDANCE</span>
                <span className="text-xs font-black text-slate-200 block mt-0.5">Live Navigation Dashboard</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-[9px] font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                GPS LINK ACTIVE
              </span>
            </div>
          </div>

          {activePatient ? (
            <div className="flex-1 flex flex-col justify-between pt-5 space-y-6">
              
              {/* 1. Map Coordinates & Navigation widgets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/60 border border-slate-900 p-3.5 rounded-xl text-xs">
                <div>
                  <span className="text-[9px] font-bold text-slate-500 block uppercase">Heading</span>
                  <span className="font-mono font-bold text-slate-300 mt-0.5 block">248° WSW</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-500 block uppercase">Speed</span>
                  <span className="font-mono font-bold text-amber-400 mt-0.5 block">
                    {activeAmbulance.status === 'On Route' || activeAmbulance.status === 'Patient Onboard' ? `${simulatedSpeed} km/h` : '0 km/h'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-500 block uppercase">Transit Stage</span>
                  <span className="font-bold text-indigo-400 mt-0.5 block truncate">
                    {activeAmbulance.status === 'On Route' ? 'To Patient' : 
                     activeAmbulance.status === 'Patient Onboard' ? 'To Hospital' : 
                     activeAmbulance.status === 'Reached Patient' ? 'Loading' : 'Arrived'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-500 block uppercase">Est. Distance</span>
                  <span className="font-mono font-bold text-cyan-400 mt-0.5 block">
                    {activeAmbulance.status === 'Reached Hospital' ? '0.0 km' : `${Math.max((15.2 - (15.2 * transitProgress) / 100).toFixed(1) as any, 0.3)} km`}
                  </span>
                </div>
              </div>

              {/* 2. Advanced Multi-Checkpoint Map Route Tracker */}
              <div className="flex-1 bg-slate-950/80 border border-slate-900 rounded-2xl p-5 flex flex-col justify-between min-h-[220px] relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-35"></div>
                
                {/* Visual checkpoints timeline */}
                <div className="relative w-full py-6 z-10">
                  <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 via-indigo-500 to-emerald-500 rounded-full transition-all duration-1000"
                      style={{ width: `${transitProgress}%` }}
                    />
                  </div>

                  {/* 4 Waypoints */}
                  <div className="relative flex justify-between w-full">
                    {/* WP1: Village Intake */}
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-black shadow-lg transition-all ${
                        transitProgress >= 0 ? 'bg-amber-500 border-slate-950 text-slate-950 scale-110' : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}>
                        P
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 mt-2">Start</span>
                    </div>

                    {/* WP2: Highway-275 */}
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-black shadow-lg transition-all ${
                        transitProgress >= 35 ? 'bg-indigo-500 border-slate-950 text-white scale-110' : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}>
                        H
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 mt-2">Highway</span>
                    </div>

                    {/* WP3: Checkpoint */}
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-black shadow-lg transition-all ${
                        transitProgress >= 70 ? 'bg-cyan-500 border-slate-950 text-slate-950 scale-110' : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}>
                        C
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 mt-2">PHC Gate</span>
                    </div>

                    {/* WP4: Trauma Center ER */}
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-black shadow-lg transition-all ${
                        transitProgress >= 100 ? 'bg-emerald-500 border-slate-950 text-slate-950 scale-110 animate-bounce' : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}>
                        ER
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 mt-2">Hospital</span>
                    </div>
                  </div>

                  {/* Micro-moving ambulance icon */}
                  {simulatedSpeed > 0 && (
                    <div 
                      className="absolute top-2.5 w-8 h-8 bg-amber-400 text-slate-950 rounded-full border border-slate-900 shadow-md flex items-center justify-center transform -translate-x-1/2 transition-all duration-1000"
                      style={{ left: `${transitProgress}%` }}
                    >
                      <Truck className="w-4 h-4 text-slate-950 animate-bounce" />
                    </div>
                  )}
                </div>

                {/* Destination label readout */}
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400 bg-slate-900/40 p-3 rounded-xl border border-slate-900/60 z-10">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping" />
                    From: <strong className="text-slate-200">{activePatient.village} Village</strong>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                    To: <strong className="text-slate-200">{targetHospital.name}</strong>
                  </span>
                </div>
              </div>

              {/* 3. Real-Time Telemetry & Vitals Monitor Panel */}
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Maternal ICU Vital-Sign Monitor
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">DYNAMIC TRANSMISSION PANEL</span>
                </div>

                {/* Vitals Screen Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {/* BP Cardiovascular Reading */}
                  <div className={`p-3 bg-slate-950 border rounded-xl flex flex-col justify-between h-[85px] transition-colors ${
                    editBpSystolic >= 140 || editBpDiastolic >= 90 ? 'border-red-900/60 bg-red-950/10' : 'border-slate-900'
                  }`}>
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                      <span>NIBP [mmHg]</span>
                      <Activity className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-mono font-black text-slate-100">{editBpSystolic}</span>
                      <span className="text-xs text-slate-500 font-mono">/</span>
                      <span className="text-lg font-mono font-bold text-slate-300">{editBpDiastolic}</span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">SYS / DIA</span>
                  </div>

                  {/* Oxygen Respiratory Reading */}
                  <div className={`p-3 bg-slate-950 border rounded-xl flex flex-col justify-between h-[85px] transition-colors ${
                    editOxygen < 95 ? 'border-amber-900/60 bg-amber-950/10' : 'border-slate-900'
                  }`}>
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                      <span>SpO2 [%]</span>
                      <Droplet className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className={`text-2xl font-mono font-black ${editOxygen < 95 ? 'text-amber-400' : 'text-cyan-400'}`}>{editOxygen}</span>
                      <span className="text-xs text-slate-500 font-mono">%</span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">OXYGEN SAT</span>
                  </div>

                  {/* Pulse Reading */}
                  <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl flex flex-col justify-between h-[85px]">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                      <span>HR [bpm]</span>
                      <Heart className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-2xl font-mono font-black text-emerald-400">{editPulse}</span>
                      <span className="text-xs text-slate-500 font-mono">bpm</span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">PULSE SPEED</span>
                  </div>

                  {/* Blood Sugar Reading */}
                  <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl flex flex-col justify-between h-[85px]">
                    <span className="text-[10px] font-bold text-slate-400">GLU [mg/dL]</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-mono font-black text-purple-400">{editBloodSugar}</span>
                      <span className="text-xs text-slate-500 font-mono">mg/dL</span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">BLOOD GLUCOSE</span>
                  </div>

                  {/* Temperature Reading */}
                  <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl flex flex-col justify-between h-[85px]">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                      <span>TEMP [°F]</span>
                      <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-xl font-mono font-black text-amber-400">{editTemperature.toFixed(1)}</span>
                      <span className="text-xs text-slate-500 font-mono">°F</span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">BODY TEMPERATURE</span>
                  </div>

                  {/* Presets / Action column */}
                  <div className="p-2 bg-slate-950 border border-slate-900 rounded-xl flex flex-col justify-center gap-1.5 h-[85px] text-[9px]">
                    <button
                      onClick={() => handleApplyPreset('stabilize')}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold py-1 px-2 rounded-md transition-all cursor-pointer text-center"
                    >
                      Stabilize Vitals
                    </button>
                    <button
                      onClick={() => handleApplyPreset('deteriorate')}
                      className="w-full bg-red-950/40 hover:bg-red-900/30 text-rose-400 border border-red-900/40 font-bold py-1 px-2 rounded-md transition-all cursor-pointer text-center"
                    >
                      Danger Vitals
                    </button>
                  </div>
                </div>

                {/* 4. Interactive Telemetry Modifiers Slider & Form */}
                <div className="bg-slate-950 border border-slate-900 p-4 rounded-xl space-y-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                    Telemetry Tuning (Adjust real-time diagnostics)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Systolic BP slider */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 flex justify-between font-mono">
                        <span>Systolic BP</span>
                        <span className="font-bold text-slate-200">{editBpSystolic} mmHg</span>
                      </label>
                      <input 
                        type="range" 
                        min="90" 
                        max="200" 
                        value={editBpSystolic} 
                        onChange={(e) => setEditBpSystolic(Number(e.target.value))} 
                        className="w-full accent-amber-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    {/* SpO2 slider */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 flex justify-between font-mono">
                        <span>Oxygen SpO2</span>
                        <span className={`font-bold ${editOxygen < 95 ? 'text-amber-400' : 'text-cyan-400'}`}>{editOxygen}%</span>
                      </label>
                      <input 
                        type="range" 
                        min="80" 
                        max="100" 
                        value={editOxygen} 
                        onChange={(e) => setEditOxygen(Number(e.target.value))} 
                        className="w-full accent-cyan-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    {/* Pulse slider */}
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 flex justify-between font-mono">
                        <span>Pulse Rate</span>
                        <span className="font-bold text-emerald-400">{editPulse} bpm</span>
                      </label>
                      <input 
                        type="range" 
                        min="50" 
                        max="150" 
                        value={editPulse} 
                        onChange={(e) => setEditPulse(Number(e.target.value))} 
                        className="w-full accent-emerald-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Sync Telemetry Button */}
                  <button
                    disabled={isSyncingTelemetry}
                    onClick={handleSyncTelemetry}
                    className="w-full bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-slate-950 font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 shadow-md"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncingTelemetry ? 'animate-spin' : ''}`} />
                    <span>Sync Live Telemetry to Hospital ER Trauma Ward</span>
                  </button>
                </div>
              </div>

              {/* 5. Reached Hospital - Waiting & Handoff Screen */}
              {activeAmbulance.status === 'Reached Hospital' && (
                <div className="bg-emerald-950/40 border border-emerald-900/60 p-5 rounded-xl space-y-4 text-center z-10 animate-fade-in">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                    <CheckCircle className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-emerald-400">📍 Arrived at Hospital ER Bay</h4>
                    <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed font-semibold max-w-md mx-auto">
                      Conducting active clinical handover. Patient's pre-arrival vital logs are uploaded. Waiting for the hospital triage team to confirm admission.
                    </p>
                  </div>

                  <div className="border-t border-emerald-900/30 pt-4 max-w-sm mx-auto">
                    <span className="text-[9px] text-slate-400 uppercase font-bold block mb-2">Simulation Sandbox Tools</span>
                    <button
                      disabled={isBypassingAdmission}
                      onClick={handleDirectAdmissionBypass}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      {isBypassingAdmission ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-4.5 h-4.5" />}
                      <span>Bypass Waiting & Admit Patient Directly</span>
                    </button>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
              <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mb-4 border border-slate-850">
                <Navigation className="w-8 h-8 stroke-1 text-slate-600 animate-pulse" />
              </div>
              <span className="text-xs font-semibold text-slate-400">Live GPS Navigation Inactive</span>
              <span className="text-[10px] text-slate-600 mt-2 text-center max-w-xs leading-relaxed">
                Accept a PHC Command dispatch assignment or bring this unit online to boot radar guidance map.
              </span>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
