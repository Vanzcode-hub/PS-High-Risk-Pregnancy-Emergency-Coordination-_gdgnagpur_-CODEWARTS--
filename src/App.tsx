import React, { useState, useEffect } from 'react';
import { Patient, Ambulance, Hospital, Notification, AuditLog, Vitals, Symptoms } from './types';
import RoleSelector from './components/RoleSelector.jsx';
import OfflineIndicator from './components/OfflineIndicator.jsx';
import AshaApp from './components/AshaApp.jsx';
import PhcDashboard from './components/PhcDashboard.jsx';
import AmbulanceApp from './components/AmbulanceApp.jsx';
import HospitalDashboard from './components/HospitalDashboard.jsx';
import SimulatorController from './components/SimulatorController.jsx';
import { ShieldAlert, Bell, X, RefreshCw, Activity, Heart, Clock } from 'lucide-react';

export default function App() {
  // Global States
  const [activeRole, setActiveRole] = useState<string>('simulator');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [localQueue, setLocalQueue] = useState<Partial<Patient>[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  // DB Sync States
  const [patients, setPatients] = useState<Patient[]>([]);
  const [ambulances, setAmbulances] = useState<Ambulance[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    high: 0,
    medium: 0,
    low: 0,
    pendingReferrals: 0,
    ambulancesAvailable: 0,
    alertsCount: 0
  });

  // Loading / Action states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  // Fetch all states from the fullstack server
  const fetchSystemState = async () => {
    try {
      const [resPatients, resAmbulances, resHospitals, resNotifications, resAudit, resStats] = await Promise.all([
        fetch('/api/patients'),
        fetch('/api/ambulances'),
        fetch('/api/hospitals'),
        fetch('/api/notifications'),
        fetch('/api/audit-logs'),
        fetch('/api/stats')
      ]);

      const [dataPatients, dataAmbulances, dataHospitals, dataNotifications, dataAudit, dataStats] = await Promise.all([
        resPatients.json(),
        resAmbulances.json(),
        resHospitals.json(),
        resNotifications.json(),
        resAudit.json(),
        resStats.json()
      ]);

      setPatients(dataPatients);
      setAmbulances(dataAmbulances);
      setHospitals(dataHospitals);
      setNotifications(dataNotifications);
      setAuditLogs(dataAudit);
      setStats(dataStats);
    } catch (err) {
      console.error("Error loading system states:", err);
    }
  };

  // Poll system state every 5 seconds to demonstrate live updates across screens
  useEffect(() => {
    fetchSystemState();
    const interval = setInterval(() => {
      if (isOnline) {
        fetchSystemState();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [isOnline]);

  // Synchronize offline local storage queue
  const handleOfflineSync = async () => {
    if (localQueue.length === 0) return;
    setIsLoading(true);
    try {
      for (const localPatient of localQueue) {
        await fetch('/api/patients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localPatient)
        });
      }
      setLocalQueue([]);
      await fetchSystemState();
      alert("Successfully synchronized all offline records with the central PHC server!");
    } catch (err) {
      console.error("Failed to sync offline registers:", err);
      alert("Error occurred during synchronization. Please check server availability.");
    } finally {
      setIsLoading(false);
    }
  };

  // Register Patient (Online)
  const handleRegisterPatient = async (patientData: Partial<Patient>) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patientData)
      });
      if (!res.ok) throw new Error("Registration API call failed.");
      await fetchSystemState();
    } catch (err) {
      console.error("Error registering patient:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Update Patient Vitals & Symptoms (triggers re-triage)
  const handleUpdatePatientVitals = async (id: string, vitals: Vitals, symptoms: Symptoms) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/patients/${id}/assess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vitals, symptoms })
      });
      if (!res.ok) throw new Error("Update vitals API call failed.");
      await fetchSystemState();
    } catch (err) {
      console.error("Error updating patient vitals:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Manage PHC/Hospital referrals
  const handleManageReferral = async (patientId: string, action: string, payload?: { hospitalId?: string; ambulanceId?: string; comments?: string }) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/patients/${patientId}/referral`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload })
      });
      if (!res.ok) throw new Error("Referral action failed.");
      await fetchSystemState();
    } catch (err) {
      console.error("Error managing referral:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Update Ambulance status
  const handleUpdateAmbulanceStatus = async (ambulanceId: string, status: Ambulance['status'], extra?: { lat?: number; lng?: number; etaMinutes?: number }) => {
    try {
      const res = await fetch(`/api/ambulances/${ambulanceId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...extra })
      });
      if (!res.ok) throw new Error("Ambulance status update failed.");
      await fetchSystemState();
    } catch (err) {
      console.error("Error updating ambulance status:", err);
    }
  };

  // Admit patient at hospital
  const handleAdmitPatient = async (patientId: string, comments?: string) => {
    setIsLoading(true);
    try {
      await handleManageReferral(patientId, 'ADMIT_HOSPITAL', { comments });
    } catch (err) {
      console.error("Error admitting patient:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Advance simulation step
  const handleSimulateStep = async (patientId: string) => {
    try {
      const res = await fetch('/api/simulate-step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId })
      });
      if (!res.ok) throw new Error("Simulate step request failed.");
      await fetchSystemState();
    } catch (err) {
      console.error("Error advancing simulation:", err);
    }
  };

  // Reset entire simulation to defaults
  const handleResetSimulation = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (!res.ok) throw new Error("Reset request failed.");
      await fetchSystemState();
      alert("Simulation database reset to clean seeds!");
    } catch (err) {
      console.error("Failed to reset simulator:", err);
    } finally {
      setIsResetting(false);
    }
  };

  // Dismiss a critical notification
  const handleDismissNotification = async (notifId: string) => {
    try {
      await fetch(`/api/notifications/${notifId}/read`, { method: 'POST' });
      await fetchSystemState();
    } catch (err) {
      console.error("Failed to read notification:", err);
    }
  };

  // Find unread critical alerts to display in emergency banner
  const activeCriticalAlerts = notifications.filter(n => !n.read && n.severity === 'critical');

  const getHeaderTitle = (role: string) => {
    switch (role) {
      case 'asha': return 'Community Intake Desk';
      case 'phc': return 'Emergency Command Center';
      case 'ambulance': return 'Paramedic Duty Console';
      case 'hospital': return 'Obstetric Intake Deck';
      case 'simulator': return 'Pilot Simulator Sandbox';
      default: return 'Emergency Command Center';
    }
  };

  const getHeaderSubtitle = (role: string) => {
    switch (role) {
      case 'asha': return 'Real-time maternal registration and field triage monitoring';
      case 'phc': return 'Real-time coordination for South District Cluster';
      case 'ambulance': return 'Live dispatch queue, navigation, and vital tracking';
      case 'hospital': return 'ER trauma preparedness, intake tracking, and AI handovers';
      case 'simulator': return 'Interactive demonstration guidance and end-to-end sandbox';
      default: return 'Real-time coordination hub';
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-50 font-sans text-slate-900 overflow-hidden antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* 1. Sidebar Selector */}
      <RoleSelector
        activeRole={activeRole}
        setActiveRole={setActiveRole}
        stats={stats}
        onReset={handleResetSimulation}
        isResetting={isResetting}
      />

      {/* 2. Main content area on the right */}
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
        
        {/* Dynamic App Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-800">{getHeaderTitle(activeRole)}</h2>
            <p className="text-xs text-slate-500">{getHeaderSubtitle(activeRole)}</p>
          </div>
          
          <div className="flex gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase font-bold text-slate-400">System Status</span>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-200 animate-pulse"></div>
                <span className="text-xs font-semibold text-emerald-600">AI Engine Active</span>
              </div>
            </div>
          </div>
        </header>

        {/* Critical Emergency alert banner if exists */}
        {activeCriticalAlerts.length > 0 && (
          <div id="critical-emergency-banner" className="bg-rose-600 text-white shrink-0 animate-pulse">
            <div className="px-8 py-2.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4.5 h-4.5 text-white shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider block text-rose-200">
                    CRITICAL MATERNAL OBSTETRIC ALERT
                  </span>
                  <span className="text-xs font-bold block">
                    {activeCriticalAlerts[0].body}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDismissNotification(activeCriticalAlerts[0].id)}
                className="bg-rose-700 hover:bg-rose-800 border border-rose-500/30 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-lg cursor-pointer transition-all shrink-0"
              >
                Acknowledge Alert
              </button>
            </div>
          </div>
        )}

        {/* Scrollable workspace */}
        <div className="flex-1 p-8 overflow-y-auto space-y-6">
          
          {/* Connection status card for ASHA app */}
          {activeRole === 'asha' && (
            <OfflineIndicator
              isOnline={isOnline}
              setIsOnline={setIsOnline}
              localQueueCount={localQueue.length}
              onSync={handleOfflineSync}
            />
          )}

          {/* Active view component */}
          <div>
            {activeRole === 'asha' && (
              <AshaApp
                patients={patients}
                onRegisterPatient={handleRegisterPatient}
                onUpdatePatientVitals={handleUpdatePatientVitals}
                isOnline={isOnline}
                localQueue={localQueue}
                setLocalQueue={setLocalQueue}
              />
            )}

            {activeRole === 'phc' && (
              <PhcDashboard
                patients={patients}
                ambulances={ambulances}
                hospitals={hospitals}
                stats={stats}
                onManageReferral={handleManageReferral}
              />
            )}

            {activeRole === 'ambulance' && (
              <AmbulanceApp
                ambulances={ambulances}
                patients={patients}
                hospitals={hospitals}
                onUpdateAmbulanceStatus={handleUpdateAmbulanceStatus}
              />
            )}

            {activeRole === 'hospital' && (
              <HospitalDashboard
                patients={patients}
                ambulances={ambulances}
                hospitals={hospitals}
                onAdmitPatient={handleAdmitPatient}
              />
            )}

            {activeRole === 'simulator' && (
              <SimulatorController
                patients={patients}
                onSimulateStep={handleSimulateStep}
                selectedPatientId={selectedPatientId || (patients[0]?.id || null)}
                setSelectedPatientId={setSelectedPatientId}
                onReset={handleResetSimulation}
                isResetting={isResetting}
              />
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
