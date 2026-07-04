import React from 'react';
import { User, Activity, Truck, Heart, ShieldAlert, RotateCcw } from 'lucide-react';

interface RoleSelectorProps {
  activeRole: string;
  setActiveRole: (role: string) => void;
  stats: {
    high: number;
    medium: number;
    pendingReferrals: number;
    ambulancesAvailable: number;
    alertsCount: number;
  };
  onReset: () => void;
  isResetting: boolean;
}

export default function RoleSelector({ activeRole, setActiveRole, stats, onReset, isResetting }: RoleSelectorProps) {
  const roles = [
    {
      id: 'asha',
      name: 'ASHA Worker',
      desc: 'Community Registration & Intake',
      icon: User,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100',
      activeColor: 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-100',
      badge: 0
    },
    {
      id: 'phc',
      name: 'PHC Command Centre',
      desc: 'Maternal Referral Coordination',
      icon: ShieldAlert,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100',
      activeColor: 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100',
      badge: stats.pendingReferrals
    },
    {
      id: 'ambulance',
      name: 'Ambulance Driver',
      desc: 'Emergency Dispatches & ETAs',
      icon: Truck,
      color: 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100',
      activeColor: 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-100',
      badge: stats.ambulancesAvailable ? 0 : 0 // we can show active transit if any
    },
    {
      id: 'hospital',
      name: 'Hospital ER Dashboard',
      desc: 'Incoming Patients & AI summaries',
      icon: Heart,
      color: 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100',
      activeColor: 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-100',
      badge: stats.high
    },
    {
      id: 'simulator',
      name: 'Simulator Admin',
      desc: 'Unified Hackathon Flow Guide',
      icon: Activity,
      color: 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100',
      activeColor: 'bg-slate-800 text-white border-slate-800 shadow-md shadow-slate-100',
      badge: 0
    }
  ];

  return (
    <aside id="sidebar-role-selector" className="w-64 bg-slate-900 flex flex-col border-r border-slate-800 shrink-0 h-screen">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/20">
            M
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white leading-none">MaterGN7</h1>
            <span className="text-[10px] uppercase font-mono tracking-wider font-bold bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded-md mt-1.5 inline-block">
              AI Triage MVP
            </span>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 mt-2.5 uppercase tracking-widest font-bold">Maternal Emergency Hub</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {roles.map((role) => {
          const Icon = role.icon;
          const isActive = activeRole === role.id;
          return (
            <button
              key={role.id}
              id={`btn-role-${role.id}`}
              onClick={() => setActiveRole(role.id)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isActive 
                  ? 'bg-blue-600/15 text-blue-400 border-blue-600/30' 
                  : 'text-slate-400 border-transparent hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <div className={`p-1.5 rounded-lg flex items-center justify-center shrink-0 ${
                isActive ? 'bg-blue-600/25 text-blue-400' : 'bg-slate-800 text-slate-500'
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold flex items-center justify-between leading-tight">
                  <span className="truncate">{role.name}</span>
                  {role.badge > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center text-[10px] font-black px-1.5 py-0.5 rounded-full bg-rose-500 text-white shrink-0 leading-none">
                      {role.badge}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">{role.desc}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-slate-800 space-y-3 shrink-0">
        <div className="flex items-center gap-3 p-2 bg-slate-800/50 rounded-xl">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
            PS
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-xs font-semibold text-white truncate">Dr. Priya Sharma</p>
            <p className="text-[10px] text-slate-500">South District PHC</p>
          </div>
        </div>

        <button
          id="btn-reset-sidebar"
          onClick={onReset}
          disabled={isResetting}
          title="Reset Simulation State to Defaults"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-800 bg-slate-800/40 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold cursor-pointer transition-all active:scale-95 disabled:opacity-50"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
          <span>Reset Simulation</span>
        </button>
      </div>
    </aside>
  );
}
