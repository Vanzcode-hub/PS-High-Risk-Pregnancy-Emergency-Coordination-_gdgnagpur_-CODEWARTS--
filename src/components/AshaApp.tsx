import React, { useState } from 'react';
import { Patient, Vitals, Symptoms } from '../types';
import { Search, Plus, Save, Activity, Check, AlertCircle, RefreshCw, UserPlus, FileText, ChevronRight, Edit2 } from 'lucide-react';

interface AshaAppProps {
  patients: Patient[];
  onRegisterPatient: (patientData: Partial<Patient>) => Promise<void>;
  onUpdatePatientVitals: (id: string, vitals: Vitals, symptoms: Symptoms) => Promise<void>;
  isOnline: boolean;
  localQueue: Partial<Patient>[];
  setLocalQueue: React.Dispatch<React.SetStateAction<Partial<Patient>[]>>;
}

export default function AshaApp({
  patients,
  onRegisterPatient,
  onUpdatePatientVitals,
  isOnline,
  localQueue,
  setLocalQueue
}: AshaAppProps) {
  // Navigation tabs for form
  const [activeFormTab, setActiveFormTab] = useState<'personal' | 'pregnancy' | 'clinical'>('personal');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isEditingVitals, setIsEditingVitals] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    mobile: '',
    address: '',
    village: 'Hunasenahalli',
    aadhaar: '',
    emergencyContact: '',
    pregnancyWeek: '28',
    gravida: '1',
    parity: '0',
    prevCSection: false,
    prevMiscarriage: false,
    edd: '2026-09-15',
    
    // Vitals
    bpSystolic: '120',
    bpDiastolic: '80',
    hemoglobin: '11.0',
    weight: '60',
    bloodSugar: '100',
    temperature: '98.4',
    pulse: '80',
    oxygen: '98',

    // Symptoms
    headache: false,
    blurredVision: false,
    swelling: false,
    bleeding: false,
    reducedFetalMovement: false,
    fever: false,
    vomiting: false,
    convulsions: false,
    breathlessness: false
  });

  // Edit vitals states
  const [editVitals, setEditVitals] = useState<Vitals | null>(null);
  const [editSymptoms, setEditSymptoms] = useState<Symptoms | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prepare complete patient payload
    const patientPayload: Partial<Patient> = {
      name: formData.name,
      age: Number(formData.age),
      mobile: formData.mobile,
      address: formData.address,
      village: formData.village,
      aadhaar: formData.aadhaar || undefined,
      emergencyContact: formData.emergencyContact,
      pregnancyWeek: Number(formData.pregnancyWeek),
      gravida: Number(formData.gravida),
      parity: Number(formData.parity),
      prevCSection: formData.prevCSection,
      prevMiscarriage: formData.prevMiscarriage,
      edd: formData.edd,
      vitals: {
        bpSystolic: Number(formData.bpSystolic),
        bpDiastolic: Number(formData.bpDiastolic),
        hemoglobin: Number(formData.hemoglobin),
        weight: Number(formData.weight),
        bloodSugar: Number(formData.bloodSugar),
        temperature: Number(formData.temperature),
        pulse: Number(formData.pulse),
        oxygen: Number(formData.oxygen)
      },
      symptoms: {
        headache: formData.headache,
        blurredVision: formData.blurredVision,
        swelling: formData.swelling,
        bleeding: formData.bleeding,
        reducedFetalMovement: formData.reducedFetalMovement,
        fever: formData.fever,
        vomiting: formData.vomiting,
        convulsions: formData.convulsions,
        breathlessness: formData.breathlessness
      }
    };

    if (!isOnline) {
      // Offline mode - save to local queue
      setLocalQueue(prev => [...prev, patientPayload]);
      alert("Offline Mode Enabled. Registration successfully saved to local device memory. It will auto-sync once internet connectivity returns.");
    } else {
      await onRegisterPatient(patientPayload);
    }

    // Reset form
    setFormData({
      name: '',
      age: '',
      mobile: '',
      address: '',
      village: 'Hunasenahalli',
      aadhaar: '',
      emergencyContact: '',
      pregnancyWeek: '28',
      gravida: '1',
      parity: '0',
      prevCSection: false,
      prevMiscarriage: false,
      edd: '2026-09-15',
      bpSystolic: '120',
      bpDiastolic: '80',
      hemoglobin: '11.0',
      weight: '60',
      bloodSugar: '100',
      temperature: '98.4',
      pulse: '80',
      oxygen: '98',
      headache: false,
      blurredVision: false,
      swelling: false,
      bleeding: false,
      reducedFetalMovement: false,
      fever: false,
      vomiting: false,
      convulsions: false,
      breathlessness: false
    });
    setActiveFormTab('personal');
  };

  const startEditingVitals = (patient: Patient) => {
    setSelectedPatientId(patient.id);
    setEditVitals({ ...patient.vitals });
    setEditSymptoms({ ...patient.symptoms });
    setIsEditingVitals(true);
  };

  const saveUpdatedVitals = async () => {
    if (selectedPatientId && editVitals && editSymptoms) {
      await onUpdatePatientVitals(selectedPatientId, editVitals, editSymptoms);
      setIsEditingVitals(false);
      setSelectedPatientId(null);
      setEditVitals(null);
      setEditSymptoms(null);
    }
  };

  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.village.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedPatient = patients.find(p => p.id === selectedPatientId);

  return (
    <div id="asha-app-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* LEFT: Registration Form */}
      <div id="asha-form-section" className="lg:col-span-7 bg-white rounded-2xl border border-slate-150 shadow-md shadow-slate-100/50 overflow-hidden transition-all">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-8 py-5 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md">
              <UserPlus className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg tracking-tight">Maternal Intake Registry</h2>
              <p className="text-[10px] text-emerald-100/80 font-mono tracking-wider uppercase mt-0.5">Rural Field Care Unit</p>
            </div>
          </div>
          <span className="text-[10px] font-mono bg-white/15 text-emerald-50 px-3 py-1 rounded-full uppercase tracking-wider font-bold border border-white/10">
            {isOnline ? 'Online Sync Active' : 'Offline Mode Enabled'}
          </span>
        </div>

        {/* Floating Pill Tabs Header */}
        <div className="flex border-b border-slate-100 bg-slate-50/50 p-2.5 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveFormTab('personal')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeFormTab === 'personal' 
                ? 'bg-white text-emerald-800 shadow-sm border border-slate-100' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
            }`}
          >
            <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] ${activeFormTab === 'personal' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>1</span>
            <span>Personal</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFormTab('pregnancy')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeFormTab === 'pregnancy' 
                ? 'bg-white text-emerald-800 shadow-sm border border-slate-100' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
            }`}
          >
            <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] ${activeFormTab === 'pregnancy' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>2</span>
            <span>Obstetric History</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFormTab('clinical')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeFormTab === 'clinical' 
                ? 'bg-white text-emerald-800 shadow-sm border border-slate-100' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
            }`}
          >
            <span className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] ${activeFormTab === 'clinical' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>3</span>
            <span>Clinical Vitals</span>
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-8">
          {/* TAB 1: Personal Info */}
          {activeFormTab === 'personal' && (
            <div id="form-tab-personal" className="space-y-5 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter mother's full name"
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Age (Years) *</label>
                  <input
                    type="number"
                    name="age"
                    required
                    min="12"
                    max="60"
                    value={formData.age}
                    onChange={handleInputChange}
                    placeholder="Mother's age"
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Mobile Number *</label>
                  <input
                    type="tel"
                    name="mobile"
                    required
                    pattern="[0-9]{10}"
                    value={formData.mobile}
                    onChange={handleInputChange}
                    placeholder="10-digit mobile number"
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Village *</label>
                  <select
                    name="village"
                    value={formData.village}
                    onChange={handleInputChange}
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50 cursor-pointer font-medium"
                  >
                    <option value="Hunasenahalli">Hunasenahalli</option>
                    <option value="Kallahalli">Kallahalli</option>
                    <option value="Sathanur">Sathanur</option>
                    <option value="Channapatna">Channapatna</option>
                    <option value="Kanakapura">Kanakapura</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Aadhaar Card No. (Optional)</label>
                <input
                  type="text"
                  name="aadhaar"
                  value={formData.aadhaar}
                  onChange={handleInputChange}
                  placeholder="12-digit Aadhaar number for ABDM link"
                  className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Emergency Contact Details *</label>
                <textarea
                  name="emergencyContact"
                  required
                  rows={2}
                  value={formData.emergencyContact}
                  onChange={handleInputChange}
                  placeholder="e.g. Ramesh Gowda (Husband) - 9845210046"
                  className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50 resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Full House Address *</label>
                <textarea
                  name="address"
                  required
                  rows={2}
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Street details, local landmarks"
                  className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50 resize-none"
                />
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setActiveFormTab('pregnancy')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 px-5 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-200 cursor-pointer transition-all active:scale-95"
                >
                  <span>Obstetric History</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: Pregnancy Details */}
          {activeFormTab === 'pregnancy' && (
            <div id="form-tab-pregnancy" className="space-y-5 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Pregnancy Week (1-42) *</label>
                  <input
                    type="number"
                    name="pregnancyWeek"
                    required
                    min="1"
                    max="42"
                    value={formData.pregnancyWeek}
                    onChange={handleInputChange}
                    placeholder="Gestational weeks"
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Expected Delivery Date (EDD) *</label>
                  <input
                    type="date"
                    name="edd"
                    required
                    value={formData.edd}
                    onChange={handleInputChange}
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50 cursor-pointer font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Gravida (Total Pregnancies) *</label>
                  <input
                    type="number"
                    name="gravida"
                    required
                    min="1"
                    value={formData.gravida}
                    onChange={handleInputChange}
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Parity (Live Births) *</label>
                  <input
                    type="number"
                    name="parity"
                    required
                    min="0"
                    value={formData.parity}
                    onChange={handleInputChange}
                    className="w-full text-sm border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-4 py-3 outline-hidden transition-all bg-slate-50/40 hover:bg-slate-50"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4">
                <span className="text-[11px] font-bold text-slate-800 block uppercase tracking-widest">Obstetric Warning Indicators</span>
                
                <label className="flex items-start justify-between gap-4 p-3 hover:bg-white rounded-xl border border-transparent hover:border-slate-100 transition-all cursor-pointer select-none">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Prior Caesarean Section (C-Section)</span>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5">Increases risk profile of labor trial or home deliveries</span>
                  </div>
                  <input
                    type="checkbox"
                    name="prevCSection"
                    checked={formData.prevCSection}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-emerald-600 border-slate-300 rounded-lg focus:ring-emerald-500 cursor-pointer"
                  />
                </label>

                <div className="border-t border-slate-200/60"></div>

                <label className="flex items-start justify-between gap-4 p-3 hover:bg-white rounded-xl border border-transparent hover:border-slate-100 transition-all cursor-pointer select-none">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">History of Miscarriage / Neonatal Loss</span>
                    <span className="text-[10px] text-slate-400 font-medium block mt-0.5">Requires elevated surveillance and clinical consults</span>
                  </div>
                  <input
                    type="checkbox"
                    name="prevMiscarriage"
                    checked={formData.prevMiscarriage}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-emerald-600 border-slate-300 rounded-lg focus:ring-emerald-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setActiveFormTab('personal')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-3 px-5 rounded-xl cursor-pointer transition-all"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFormTab('clinical')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 px-5 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-200 cursor-pointer transition-all active:scale-95"
                >
                  <span>Clinical Vitals & Symptoms</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Vitals and Symptoms */}
          {activeFormTab === 'clinical' && (
            <div id="form-tab-clinical" className="space-y-6 animate-fadeIn">
              {/* Vitals Subgrid */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest block border-b border-emerald-100 pb-2 flex items-center gap-2">
                  <Activity className="w-4.5 h-4.5 text-emerald-600 animate-pulse" />
                  <span>Vital Measurements (Field Check)</span>
                </span>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">BP Systolic</label>
                    <input
                      type="number"
                      name="bpSystolic"
                      required
                      value={formData.bpSystolic}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="mmHg"
                    />
                  </div>
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">BP Diastolic</label>
                    <input
                      type="number"
                      name="bpDiastolic"
                      required
                      value={formData.bpDiastolic}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="mmHg"
                    />
                  </div>
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Hb (g/dL)</label>
                    <input
                      type="number"
                      step="0.1"
                      name="hemoglobin"
                      required
                      value={formData.hemoglobin}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="Hb g/dL"
                    />
                  </div>
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Blood Sugar</label>
                    <input
                      type="number"
                      name="bloodSugar"
                      required
                      value={formData.bloodSugar}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="mg/dL"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Weight (kg)</label>
                    <input
                      type="number"
                      name="weight"
                      required
                      value={formData.weight}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="kg"
                    />
                  </div>
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Pulse (bpm)</label>
                    <input
                      type="number"
                      name="pulse"
                      required
                      value={formData.pulse}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="bpm"
                    />
                  </div>
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">SpO2 (%)</label>
                    <input
                      type="number"
                      name="oxygen"
                      required
                      value={formData.oxygen}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="%"
                    />
                  </div>
                  <div className="bg-slate-50/30 p-3 rounded-xl border border-slate-150">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Temp (°F)</label>
                    <input
                      type="number"
                      step="0.1"
                      name="temperature"
                      required
                      value={formData.temperature}
                      onChange={handleInputChange}
                      className="w-full text-xs font-semibold text-slate-800 border border-slate-200 focus:border-emerald-500 rounded-lg p-2 outline-hidden bg-white text-center"
                      placeholder="°F"
                    />
                  </div>
                </div>
              </div>

              {/* Glowing Interactive Danger Signs Checklist */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-rose-800 uppercase tracking-widest block border-b border-rose-100 pb-2 flex items-center gap-2">
                  <AlertCircle className="w-4.5 h-4.5 text-rose-500 animate-bounce" />
                  <span>Maternal Danger Symptoms (Check All Present)</span>
                </span>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'headache', label: 'Severe Headache' },
                    { key: 'blurredVision', label: 'Blurred Vision' },
                    { key: 'swelling', label: 'Sudden Swelling' },
                    { key: 'bleeding', label: 'Vaginal Bleeding' },
                    { key: 'reducedFetalMovement', label: 'Reduced Movement' },
                    { key: 'fever', label: 'High Fever' },
                    { key: 'vomiting', label: 'Severe Vomiting' },
                    { key: 'convulsions', label: 'Convulsions' },
                    { key: 'breathlessness', label: 'Breathlessness' }
                  ].map((sym) => {
                    const isChecked = (formData as any)[sym.key];
                    return (
                      <label 
                        key={sym.key} 
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                          isChecked 
                            ? 'bg-rose-50 border-rose-300 text-rose-900 ring-2 ring-rose-500/10 font-bold' 
                            : 'bg-slate-50/50 border-slate-200 hover:border-slate-300 text-slate-700 font-medium'
                        }`}
                      >
                        <input
                          type="checkbox"
                          name={sym.key}
                          checked={isChecked}
                          onChange={handleInputChange}
                          className="w-4 h-4 text-rose-600 border-slate-300 rounded-md focus:ring-rose-500 cursor-pointer"
                        />
                        <span className="text-xs leading-tight">{sym.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between pt-3">
                <button
                  type="button"
                  onClick={() => setActiveFormTab('pregnancy')}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-3 px-5 rounded-xl cursor-pointer transition-all"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3 px-6 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-200 cursor-pointer transition-all active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  <span>{isOnline ? 'Register & AI Triage' : 'Save Offline Cache'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* RIGHT: Search & View Registries */}
      <div id="asha-list-section" className="lg:col-span-5 bg-white rounded-2xl border border-slate-150 shadow-md shadow-slate-100/50 overflow-hidden flex flex-col h-[700px]">
        {/* Search Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/50">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Search Patient Index</span>
          <div className="relative">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by mother's name or village..."
              className="w-full text-xs pl-10 pr-4 py-3 border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 rounded-xl outline-hidden bg-white shadow-xs"
            />
          </div>
        </div>

        {/* Patients Scroller list */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-3 space-y-2">
          {filteredPatients.length > 0 ? (
            filteredPatients.map((patient) => {
              const isSelected = selectedPatientId === patient.id;
              const hasAlerts = Object.values(patient.symptoms).some(v => v);
              return (
                <div
                  key={patient.id}
                  id={`patient-card-${patient.id}`}
                  onClick={() => {
                    setSelectedPatientId(patient.id);
                    setIsEditingVitals(false);
                  }}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col gap-3 ${
                    isSelected 
                      ? 'bg-slate-50/60 border-emerald-500 shadow-sm shadow-emerald-50/20' 
                      : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-800 block leading-tight">{patient.name}</span>
                      <span className="text-[10px] text-slate-500 mt-1 block font-semibold">
                        {patient.age}Y • {patient.pregnancyWeek} Weeks • G{patient.gravida} P{patient.parity}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      {/* Risk badge */}
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${
                        patient.riskScore === 'High' 
                          ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                          : patient.riskScore === 'Medium' 
                            ? 'bg-amber-50 text-amber-700 border border-amber-100' 
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {patient.riskScore} Risk
                      </span>

                      {/* Status badge */}
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                        {patient.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                    <span className="font-semibold text-slate-500">{patient.village}</span>
                    <span className="font-bold text-slate-700">BP: {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}</span>
                    {hasAlerts && (
                      <span className="text-rose-600 font-bold flex items-center gap-1 animate-pulse">
                        <AlertCircle className="w-3 h-3" />
                        <span>Danger Warning</span>
                      </span>
                    )}
                  </div>

                  {/* Referral Progress Timeline in card */}
                  <div className="pt-2 border-t border-slate-100/60 flex items-center gap-1">
                    <div className="flex-1 flex items-center gap-1">
                      {['Registered', 'Pending Referral', 'PHC Approved', 'Ambulance Assigned', 'In Transit', 'Arrived', 'Admitted'].map((st, i) => {
                        const currentStatusIdx = ['Registered', 'Pending Referral', 'PHC Approved', 'Ambulance Assigned', 'In Transit', 'Arrived', 'Admitted'].indexOf(patient.status);
                        const isDone = i <= currentStatusIdx;
                        const isCurrent = i === currentStatusIdx;
                        return (
                          <div 
                            key={st} 
                            title={`${st} (Stage ${i+1})`}
                            className={`h-1 rounded-full flex-1 transition-all duration-300 ${
                              isCurrent ? 'bg-indigo-600 animate-pulse' :
                              isDone ? 'bg-emerald-500' : 'bg-slate-200'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16 text-slate-400">
              <FileText className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300" />
              <span className="text-xs font-semibold">No maternal records indexed</span>
            </div>
          )}
        </div>

        {/* Selected Patient Details Drawer */}
        {selectedPatient && !isEditingVitals && (
          <div id="patient-details-drawer" className="border-t border-slate-200 bg-slate-50 p-5 space-y-4 max-h-[350px] overflow-y-auto animate-slideUp">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Active Profile Selection</span>
                <span className="text-sm font-bold text-slate-850 block mt-0.5">{selectedPatient.name}</span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Village: {selectedPatient.village} | Phone: {selectedPatient.mobile}</span>
              </div>
              <button
                type="button"
                onClick={() => startEditingVitals(selectedPatient)}
                id="btn-edit-selected-vitals"
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-xl px-3 py-1.5 flex items-center gap-1.5 cursor-pointer text-xs font-bold transition-all"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Adjust Vitals</span>
              </button>
            </div>

            {/* AI clinical triage reasons */}
            <div className="bg-white border border-slate-150 rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-1.5 text-slate-700">
                <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-wider block">AI Triage Clinical Rationale</span>
              </div>
              <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed font-medium">{selectedPatient.aiReason}</p>
              
              <div className="pt-3 border-t border-slate-100 mt-2">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-800 bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100/50">
                  <span>Triage Recommendation:</span>
                  <span className="uppercase text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-md">{selectedPatient.aiRecommendation}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Vitals Section */}
        {isEditingVitals && editVitals && editSymptoms && selectedPatient && (
          <div id="patient-vitals-edit-drawer" className="border-t border-slate-200 bg-emerald-50/30 p-5 space-y-4 max-h-[380px] overflow-y-auto animate-slideUp">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider block">Adjust Vitals: {selectedPatient.name}</span>
                <span className="text-[10px] text-slate-500 mt-0.5">Edit clinical flags to test real-time AI re-assessments.</span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingVitals(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">BP Systolic</label>
                <input
                  type="number"
                  value={editVitals.bpSystolic}
                  onChange={(e) => setEditVitals({ ...editVitals, bpSystolic: Number(e.target.value) })}
                  className="w-full text-xs font-bold border border-slate-200 rounded-lg py-2 bg-white text-center"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">BP Diastolic</label>
                <input
                  type="number"
                  value={editVitals.bpDiastolic}
                  onChange={(e) => setEditVitals({ ...editVitals, bpDiastolic: Number(e.target.value) })}
                  className="w-full text-xs font-bold border border-slate-200 rounded-lg py-2 bg-white text-center"
                />
              </div>
              <div>
                <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Hb (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  value={editVitals.hemoglobin}
                  onChange={(e) => setEditVitals({ ...editVitals, hemoglobin: Number(e.target.value) })}
                  className="w-full text-xs font-bold border border-slate-200 rounded-lg py-2 bg-white text-center"
                />
              </div>
            </div>

            {/* Checkboxes */}
            <div className="bg-white border border-emerald-100 rounded-xl p-3.5 space-y-2">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Active Obstetric Obstacles</span>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { key: 'headache', label: 'Severe Headache' },
                  { key: 'bleeding', label: 'Vaginal Bleeding' },
                  { key: 'reducedFetalMovement', label: 'Reduced Movement' },
                  { key: 'breathlessness', label: 'Breathlessness' }
                ].map((sym) => (
                  <label key={sym.key} className="flex items-center gap-2 select-none cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(editSymptoms as any)[sym.key]}
                      onChange={(e) => setEditSymptoms({ ...editSymptoms, [sym.key]: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 border-slate-300 rounded-sm"
                    />
                    <span className="text-[11px] text-slate-600 font-semibold">{sym.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={saveUpdatedVitals}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-95"
            >
              <Save className="w-4 h-4" /> 
              <span>Re-Assess Patient Intake</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
