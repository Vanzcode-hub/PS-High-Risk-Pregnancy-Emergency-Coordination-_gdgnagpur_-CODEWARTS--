import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle, Database, HelpCircle } from 'lucide-react';

interface OfflineIndicatorProps {
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  localQueueCount: number;
  onSync: () => Promise<void>;
}

export default function OfflineIndicator({ isOnline, setIsOnline, localQueueCount, onSync }: OfflineIndicatorProps) {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncClick = async () => {
    setIsSyncing(true);
    await onSync();
    setIsSyncing(false);
  };

  // Trigger auto sync when coming back online
  useEffect(() => {
    if (isOnline && localQueueCount > 0) {
      handleSyncClick();
    }
  }, [isOnline]);

  return (
    <div 
      id="offline-indicator-panel" 
      className={`border rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 transition-all duration-300 shadow-xs ${
        isOnline 
          ? 'bg-emerald-50/40 border-emerald-100/80 shadow-emerald-50/10' 
          : 'bg-amber-50/50 border-amber-100/80 shadow-amber-50/10'
      }`}
    >
      <div className="flex items-start gap-4">
        <div className={`p-3 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 ${
          isOnline 
            ? 'bg-emerald-500 text-white shadow-emerald-200' 
            : 'bg-amber-500 text-white shadow-amber-200'
        }`}>
          {isOnline ? (
            <Wifi className="w-5 h-5 animate-pulse" />
          ) : (
            <WifiOff className="w-5 h-5 animate-bounce" />
          )}
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-bold text-slate-800 tracking-tight">
              Network Status: {isOnline ? 'Online Command Center Active' : 'Offline Local Mode'}
            </h4>
            
            {/* Custom Interactive Toggle Pill Switch */}
            <button
              onClick={() => setIsOnline(!isOnline)}
              id="btn-toggle-network"
              className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                isOnline ? 'bg-emerald-600' : 'bg-slate-400'
              }`}
              title="Click to toggle simulated network condition"
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  isOnline ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed font-medium">
            {isOnline 
              ? 'Maternal registers are actively synchronized to the central PHC cluster emergency coordination database.' 
              : 'ASHA registers patients securely in local device storage. Handover queue triggers auto-sync upon reconnecting.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 w-full md:w-auto justify-end">
        {localQueueCount > 0 ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto bg-white/80 backdrop-blur-xs border border-amber-200/60 p-3 rounded-xl shadow-xs">
            <div className="flex items-center gap-2 px-1">
              <Database className="w-4 h-4 text-amber-500 animate-pulse" />
              <div className="text-xs text-slate-700 font-semibold">
                <span className="font-extrabold text-amber-600 text-sm">{localQueueCount}</span> Patient Record{localQueueCount > 1 ? 's' : ''} Pending
              </div>
            </div>
            {isOnline && (
              <button
                onClick={handleSyncClick}
                disabled={isSyncing}
                id="btn-sync-offline-records"
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-amber-200/50 cursor-pointer transition-all active:scale-95 disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Upload Sync</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold bg-white/80 backdrop-blur-xs border border-emerald-100 px-4 py-2.5 rounded-xl shadow-xs w-full sm:w-auto justify-center">
            <CheckCircle className="w-4.5 h-4.5 text-emerald-500 shrink-0" />
            <span>Maternal registry local database is synced</span>
          </div>
        )}
      </div>
    </div>
  );
}

