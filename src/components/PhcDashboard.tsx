import React, { useState } from 'react';
import { Patient, Ambulance, Hospital } from '../types';
import { ShieldAlert, AlertTriangle, CheckCircle, Activity, Truck, MapPin, ClipboardList, Send, Phone, UserCheck, Trash2, XCircle, RefreshCw } from 'lucide-react';

interface PhcDashboardProps {
  patients: Patient[];
  ambulances: Ambulance[];
  hospitals: Hospital[];
  stats: {
    total: number;
    high: number;
    medium: number;
    low: number;
    pendingReferrals: number;
    ambulancesAvailable: number;
    alertsCount: number;
  };
  onManageReferral: (patientId: string, action: string, payload?: { hospitalId?: string; ambulanceId?: string; comments?: string }) => Promise<void>;
}

export default function PhcDashboard({
  patients,
  ambulances,
  hospitals,
  stats,
  onManageReferral
}: PhcDashboardProps) {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [targetHospitalId, setTargetHospitalId] = useState('');
  const [targetAmbulanceId, setTargetAmbulanceId] = useState('');
  const [referralComments, setReferralComments] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');

  const selectedPatient = patients.find(p => p.id === selectedPatientId);

  const filteredPatients = patients.filter(p => {
    if (riskFilter === 'All') return p.status !== 'Admitted'; // Hide admitted patients in main table to keep focus on active cases
    return p.riskScore === riskFilter && p.status !== 'Admitted';
  });

  const availableAmbulances = ambulances.filter(a => a.status === 'Available');

  const handleForwardReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !targetHospitalId || !targetAmbulanceId) return;

    await onManageReferral(selectedPatientId, 'ASSIGN_AMBULANCE', {
      hospitalId: targetHospitalId,
      ambulanceId: targetAmbulanceId,
      comments: referralComments
    });

    // Reset forms
    setSelectedPatientId(null);
    setTargetHospitalId('');
    setTargetAmbulanceId('');
    setReferralComments('');
  };

  const handleAcceptReferral = async (patientId: string) => {
    await onManageReferral(patientId, 'ACCEPT_PHC', {
      comments: 'PHC clinical evaluation approved. Initiating transport coordination.'
    });
  };

  const handleDeclineReferral = async (patientId: string) => {
    const reason = prompt("Enter reason for declining/returning to home monitoring:");
    if (reason === null) return; // cancelled
    await onManageReferral(patientId, 'REJECT_PHC', {
      comments: reason || 'Referral rejected. Instructed ASHA for routine monitoring.'
    });
  };

  return (
    <div id="phc-dashboard-container" className="space-y-8">
      {/* 1. Widgets Grid (Bento Style) */}
      <div id="phc-widgets-grid" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
        
        {/* Widget: Total Active */}
        <div className="bg-white border border-slate-150 p-5 rounded-2xl shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-12 h-12 bg-slate-50 text-slate-600 rounded-xl flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Today's Cases</span>
            <span className="text-2xl font-black text-slate-800 tracking-tight leading-none mt-1 block">{stats.total}</span>
          </div>
        </div>

        {/* Widget: High Risk */}
        <div className="bg-white border border-rose-100 p-5 rounded-2xl shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center shrink-0 ring-2 ring-rose-500/10">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-rose-400 uppercase tracking-widest block">High Risk</span>
            <span className="text-2xl font-black text-rose-700 tracking-tight leading-none mt-1 block">{stats.high}</span>
          </div>
        </div>

        {/* Widget: Medium Risk */}
        <div className="bg-white border border-amber-100 p-5 rounded-2xl shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block">Medium Risk</span>
            <span className="text-2xl font-black text-amber-700 tracking-tight leading-none mt-1 block">{stats.medium}</span>
          </div>
        </div>

        {/* Widget: Low Risk */}
        <div className="bg-white border border-emerald-100 p-5 rounded-2xl shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block">Low Risk</span>
            <span className="text-2xl font-black text-emerald-700 tracking-tight leading-none mt-1 block">{stats.low}</span>
          </div>
        </div>

        {/* Widget: Pending Referrals */}
        <div className="bg-white border border-indigo-100 p-5 rounded-2xl shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0 ring-4 ring-indigo-500/5">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Pending Referrals</span>
            <span className="text-2xl font-black text-indigo-700 tracking-tight leading-none mt-1 block">{stats.pendingReferrals}</span>
          </div>
        </div>

        {/* Widget: Ambulances Available */}
        <div className="bg-white border border-slate-150 p-5 rounded-2xl shadow-sm flex items-center gap-4 transition-all hover:shadow-md">
          <div className="w-12 h-12 bg-slate-50 text-slate-600 rounded-xl flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Ambulances Free</span>
            <span className="text-2xl font-black text-slate-800 tracking-tight leading-none mt-1 block">{stats.ambulancesAvailable}</span>
          </div>
        </div>
      </div>

      {/* 2. Referral Table and Forwarding Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Table List */}
        <div id="phc-table-section" className="lg:col-span-8 bg-white rounded-2xl border border-slate-150 shadow-md shadow-slate-100/50 overflow-hidden flex flex-col h-[650px] transition-all">
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md">
                <ClipboardList className="w-5 h-5 text-indigo-100" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg tracking-tight">Maternal Emergency Queue</h2>
                <p className="text-[10px] text-indigo-100/80 font-mono tracking-wider uppercase mt-0.5">Active Referral Command</p>
              </div>
            </div>
            
            {/* Risk filter buttons */}
            <div className="flex gap-1.5 bg-white/10 backdrop-blur-md p-1.5 rounded-xl border border-white/10">
              {['All', 'High', 'Medium', 'Low'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setRiskFilter(filter as any)}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    riskFilter === filter 
                      ? 'bg-white text-indigo-900 shadow-sm' 
                      : 'text-indigo-100 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  <th className="py-4 px-6">Patient Name / Age</th>
                  <th className="py-4 px-6">Village</th>
                  <th className="py-4 px-6">Obstetrics Status</th>
                  <th className="py-4 px-6">Risk Level</th>
                  <th className="py-4 px-6">Coordination Status</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPatients.length > 0 ? (
                  filteredPatients.map((patient) => {
                    const isSelected = selectedPatientId === patient.id;
                    return (
                      <tr
                        key={patient.id}
                        onClick={() => setSelectedPatientId(patient.id)}
                        className={`text-xs hover:bg-slate-50/50 transition-all cursor-pointer ${
                          isSelected ? 'bg-slate-50 font-medium border-l-4 border-indigo-600' : ''
                        }`}
                      >
                        <td className="py-4 px-6">
                          <span className="font-bold text-slate-800 block text-sm leading-tight">{patient.name}</span>
                          <span className="text-[10px] text-slate-400 font-semibold mt-1 block">Age: {patient.age} | G{patient.gravida} P{patient.parity}</span>
                        </td>
                        <td className="py-4 px-6 font-bold text-slate-700">{patient.village}</td>
                        <td className="py-4 px-6">
                          <span className="text-slate-600 font-semibold block">{patient.pregnancyWeek} Weeks Gest.</span>
                          <span className="text-[10px] text-slate-400 font-bold mt-1 block">BP: {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic} mmHg</span>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider border ${
                            patient.riskScore === 'High' 
                              ? 'bg-rose-50 text-rose-700 border-rose-100' 
                              : patient.riskScore === 'Medium' 
                                ? 'bg-amber-50 text-amber-700 border-amber-100' 
                                : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${patient.riskScore === 'High' ? 'bg-rose-600 animate-pulse' : patient.riskScore === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                            <span>{patient.riskScore}</span>
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`font-bold text-[11px] uppercase tracking-wider ${
                            patient.status === 'Registered' ? 'text-slate-500' :
                            patient.status === 'Pending Referral' ? 'text-indigo-600 animate-pulse font-extrabold' :
                            patient.status === 'PHC Approved' ? 'text-indigo-700 font-extrabold' :
                            patient.status === 'Ambulance Assigned' ? 'text-amber-600 font-black' :
                            patient.status === 'In Transit' ? 'text-amber-700 font-black' : 'text-emerald-600 font-black'
                          }`}>
                            {patient.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div className="flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                            {patient.status === 'Pending Referral' && (
                              <>
                                <button
                                  onClick={() => handleAcceptReferral(patient.id)}
                                  title="Approve Referral"
                                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-2 rounded-xl border border-indigo-150 cursor-pointer shadow-xs transition-all active:scale-95"
                                >
                                  <UserCheck className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeclineReferral(patient.id)}
                                  title="Decline / Return to Home Care"
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-700 p-2 rounded-xl border border-rose-150 cursor-pointer shadow-xs transition-all active:scale-95"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            {patient.status === 'PHC Approved' && (
                              <button
                                onClick={() => setSelectedPatientId(patient.id)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] py-2 px-3 rounded-xl flex items-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer transition-all active:scale-95"
                              >
                                <Truck className="w-3.5 h-3.5" /> 
                                <span>Coordinate</span>
                              </button>
                            )}

                            {patient.status === 'Ambulance Assigned' && (
                              <span className="text-[10px] text-amber-600 font-bold flex items-center gap-1.5 bg-amber-50 border border-amber-100 px-2 py-1 rounded-lg">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" /> 
                                <span>Dispatching</span>
                              </span>
                            )}

                            {patient.status === 'In Transit' && (
                              <span className="text-[10px] text-amber-700 font-extrabold bg-amber-50/50 border border-amber-100 px-2 py-1 rounded-lg">
                                En Route 🚑
                              </span>
                            )}

                            {patient.status === 'Arrived' && (
                              <span className="text-[10px] text-emerald-600 font-extrabold bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                                At ER Bay
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-24 text-slate-400">
                      <ClipboardList className="w-12 h-12 mx-auto stroke-1 text-slate-300 mb-3" />
                      <span className="text-xs font-semibold">No active referrals in queue</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dispatch details drawer / Form on right */}
        <div id="phc-coordination-panel" className="lg:col-span-4 bg-white rounded-2xl border border-slate-150 shadow-md shadow-slate-100/50 overflow-hidden flex flex-col h-[650px] transition-all">
          <div className="bg-slate-50 border-b border-slate-100 px-6 py-4.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Coordination Desk</span>
            <span className="text-sm font-bold text-slate-850 block mt-0.5">Emergency Dispatch Console</span>
          </div>

          <div className="flex-1 p-6 overflow-y-auto space-y-5">
            {selectedPatient ? (
              <div className="space-y-4">
                {/* Patient Summary Card */}
                <div className="bg-gradient-to-br from-indigo-50/50 to-slate-50/50 border border-indigo-100/80 p-5 rounded-2xl space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-sm font-bold text-indigo-950 block">{selectedPatient.name}</span>
                      <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">Village: {selectedPatient.village}</span>
                    </div>
                    <span className={`text-[9px] font-black px-2.5 py-1 rounded-md uppercase tracking-wider ${
                      selectedPatient.riskScore === 'High' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {selectedPatient.riskScore}
                    </span>
                  </div>
                  <div className="border-t border-indigo-100/40 pt-3 grid grid-cols-2 gap-2.5 text-[10px] text-slate-500">
                    <div className="font-medium">Gestation: <span className="font-extrabold text-slate-700">{selectedPatient.pregnancyWeek}W</span></div>
                    <div className="font-medium">Vitals BP: <span className="font-extrabold text-slate-700">{selectedPatient.vitals.bpSystolic}/{selectedPatient.vitals.bpDiastolic}</span></div>
                    <div className="font-medium">Hb (hemog): <span className="font-extrabold text-slate-700">{selectedPatient.vitals.hemoglobin} g/dL</span></div>
                    <div className="font-medium">Oxygen: <span className="font-extrabold text-slate-700">{selectedPatient.vitals.oxygen}%</span></div>
                  </div>
                </div>

                {/* AI clinical recommendation */}
                <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4.5 space-y-2">
                  <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest block">AI Triage Rec: {selectedPatient.aiRecommendation}</span>
                  <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed font-medium">{selectedPatient.aiReason}</p>
                </div>

                {/* Dispatch Form */}
                {selectedPatient.status === 'PHC Approved' ? (
                  <form onSubmit={handleForwardReferral} className="space-y-4 pt-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-widest block border-b border-slate-100 pb-2">Assemble Emergency Transit</span>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Hospital *</label>
                      <select
                        required
                        value={targetHospitalId}
                        onChange={(e) => setTargetHospitalId(e.target.value)}
                        className="w-full text-xs border border-slate-200 focus:border-indigo-500 rounded-xl px-3.5 py-3 bg-slate-50 outline-hidden cursor-pointer font-medium text-slate-700"
                      >
                        <option value="">-- Choose Hospital --</option>
                        {hospitals.map(h => (
                          <option key={h.id} value={h.id}>
                            [{h.type}] {h.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Available Ambulance *</label>
                      <select
                        required
                        value={targetAmbulanceId}
                        onChange={(e) => setTargetAmbulanceId(e.target.value)}
                        className="w-full text-xs border border-slate-200 focus:border-indigo-500 rounded-xl px-3.5 py-3 bg-slate-50 outline-hidden cursor-pointer font-medium text-slate-700"
                      >
                        <option value="">-- Choose Free Ambulance --</option>
                        {availableAmbulances.length > 0 ? (
                          availableAmbulances.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.driverName} - {a.vehicleNo}
                            </option>
                          ))
                        ) : (
                          <option value="" disabled>No available ambulances!</option>
                        )}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">Dispatch Comments / Handover Notes</label>
                      <textarea
                        value={referralComments}
                        onChange={(e) => setReferralComments(e.target.value)}
                        placeholder="MgSO4 loading dose given? Oxygen saturation support? Pre-ER notes..."
                        rows={3}
                        className="w-full text-xs border border-slate-200 focus:border-indigo-500 rounded-xl p-3 bg-slate-50 outline-hidden resize-none font-medium"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={availableAmbulances.length === 0}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer transition-all active:scale-95"
                    >
                      <Send className="w-4 h-4 text-indigo-100" /> 
                      <span>Dispatch & Alert Hospital</span>
                    </button>
                  </form>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 p-4.5 rounded-2xl text-center text-xs space-y-1.5">
                    <span className="font-extrabold text-amber-800 block uppercase tracking-wider">Patient Status: {selectedPatient.status}</span>
                    <p className="text-slate-500 font-medium leading-relaxed">To dispatch an ambulance, please ensure the patient referral has been "Approved" by the PHC Doctor first.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-20 text-slate-400">
                <ClipboardList className="w-12 h-12 mx-auto stroke-1 text-slate-300 mb-3" />
                <p className="text-xs font-medium leading-relaxed px-4">Select any patient from the active queue to coordinate ambulance logistics, assign specialized delivery wards, and synchronize handover parameters.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
