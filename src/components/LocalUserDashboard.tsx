import React, { useState } from "react";
import { 
  Bell, 
  FileText, 
  MapPin, 
  Shield, 
  CheckCircle, 
  AlertTriangle, 
  Smartphone, 
  Clock, 
  TrendingUp,
  Activity
} from "lucide-react";
import { UserProfile, FieldReport, RiskAlert } from "../types";
import { updateAlertStatus } from "../lib/firebase";
import InterventionTracker from "./InterventionTracker";

interface LocalUserDashboardProps {
  user: UserProfile | null;
  reports: FieldReport[];
  alerts: RiskAlert[];
  t?: any;
}

export default function LocalUserDashboard({ user, reports, alerts, t }: LocalUserDashboardProps) {
  const [selectedTrackerAlert, setSelectedTrackerAlert] = useState<RiskAlert | null>(null);
  const localArea = user?.localArea || "Kano Municipal";
  
  // Filter alerts for only this user's local area (case-insensitive substring check or exact match)
  const localAlerts = alerts.filter(alert => 
    alert.areaName.toLowerCase().includes(localArea.toLowerCase()) || 
    localArea.toLowerCase().includes(alert.areaName.toLowerCase())
  );

  // Filter reports submitted by this user OR anonymous CHW in this local area
  const myReports = reports.filter(r => 
    r.submittedBy === user?.uid || 
    (r.location.toLowerCase().includes(localArea.toLowerCase()) && r.submittedBy === "anonymous-chw")
  );

  const pendingReportsCount = myReports.filter(r => !r.verifiedByAI && !r.isDeleted).length;
  const verifiedReportsCount = myReports.filter(r => r.verifiedByAI && !r.isDeleted).length;
  const activeLocalAlertsCount = localAlerts.filter(a => a.status !== 'resolved').length;

  if (selectedTrackerAlert) {
    return (
      <InterventionTracker 
        alert={selectedTrackerAlert}
        user={user}
        onClose={() => setSelectedTrackerAlert(null)}
        onResolveAlert={async (alertId) => {
          try {
            const op = user ? { name: user.name, role: user.role } : undefined;
            await updateAlertStatus(alertId, 'resolved', op);
          } catch (e) {
            console.error(e);
          }
          setSelectedTrackerAlert(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6 select-none max-w-5xl mx-auto px-1 md:px-3 pb-20">
      
      {/* Banner / User Area Welcome */}
      <div className="relative overflow-hidden bg-gradient-to-r from-orange-600 to-orange-550 dark:from-orange-750 dark:to-orange-950 p-6 rounded-2xl border border-orange-500/20 shadow-sm text-white">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none transform translate-x-12 -translate-y-12" />
        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="inline-flex items-center space-x-1.5 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold font-mono uppercase tracking-wide">
              <MapPin className="h-3.5 w-3.5 animate-bounce" />
              <span>Base Node: {localArea}</span>
            </div>
            <h2 className="font-display font-black text-2xl mt-2 tracking-tight">
              {t?.subTitle || "Socioeconomic Engine"} — {localArea}
            </h2>
            <p className="text-orange-100 text-xs mt-1.5 max-w-xl">
              Welcome back, <span className="font-bold underline">{user?.name || "Community Representative"}</span>. You are authorized to access micro-indicators, track reports, & review active early warnings in <span className="font-semibold">{localArea}</span>.
            </p>
          </div>
          <div className={`bg-white/10 backdrop-blur-md border border-white/15 p-3 rounded-xl text-center min-w-32 transition duration-300 ${activeLocalAlertsCount > 0 ? 'animate-pulse ring-2 ring-red-400 bg-red-950/20' : ''}`}>
            <span className="block text-[10px] uppercase font-mono tracking-widest text-orange-200">Alerts Scope</span>
            <span className="text-3xl font-black">{activeLocalAlertsCount}</span>
            <span className="block text-[9px] text-orange-100 mt-1">Active Warnings</span>
          </div>
        </div>
      </div>

      {/* Local Area Scorecard Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Metric 1 */}
        <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-805 p-4.5 rounded-xl transition duration-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">My Submissions</span>
            <span className="text-2.5xl font-bold text-gray-900 dark:text-white block mt-1">{myReports.length}</span>
            <p className="text-[10.5px] text-gray-500 mt-1">Early warning reports logged</p>
          </div>
          <div className="p-3 rounded-lg bg-orange-50 text-orange-600 dark:bg-orange-950/25 dark:text-orange-400">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-805 p-4.5 rounded-xl transition duration-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">Audit Progress</span>
            <span className="text-2.5xl font-bold text-gray-900 dark:text-white block mt-1">
              {verifiedReportsCount} <span className="text-xs text-green-600 font-semibold">/ {myReports.length}</span>
            </span>
            <p className="text-[10.5px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <CheckCircle className="h-3.5 w-3.5" />
              Verified by VitaBot AI
            </p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/25 dark:text-emerald-400">
            <Shield className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-805 p-4.5 rounded-xl transition duration-200 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">Local Area Risk</span>
            <span className="text-2.5xl font-bold text-gray-900 dark:text-white block mt-1">
              {activeLocalAlertsCount > 2 ? "High" : activeLocalAlertsCount === 0 ? "Normal" : "Moderate"}
            </span>
            <p className="text-[10.5px] text-gray-500 mt-1">Based on telemetry trends</p>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/25 dark:text-blue-400">
            <Activity className="h-5 w-5" />
          </div>
        </div>

      </div>

      {/* Bento Grid: Active Alerts on the left, Recent Personal Reports on the right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Local Section Alerts Feed (8 spans) */}
        <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="border-b border-gray-100 dark:border-gray-850 pb-2 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Bell className={`h-4.5 w-4.5 ${activeLocalAlertsCount > 0 ? 'animate-pulse text-red-500' : 'text-orange-650'}`} />
                Active Alerts in {localArea}
              </h3>
              <p className="text-[10px] text-gray-400 uppercase font-mono tracking-wider mt-0.5">
                Geotagged early-warning boundaries
              </p>
            </div>
            <span className="text-[9.5px] font-mono font-bold bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-900/40 px-2 py-0.5 rounded">
              {localAlerts.length} Total
            </span>
          </div>

          {localAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/30 dark:bg-gray-950/20">
              <CheckCircle className="h-8 w-8 text-green-500 mb-1.5 animate-pulse" />
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300">All Clear in {localArea}</p>
              <p className="text-[10px] text-gray-400 max-w-xs mt-0.5">No active anomalous risk violations or structural failures reported currently.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {localAlerts.map(alert => (
                <div 
                  key={alert.alertId}
                  className="p-3.5 border border-gray-150 dark:border-gray-850 rounded-xl bg-gray-50/50 dark:bg-gray-955/30 transition hover:border-gray-300 dark:hover:border-gray-700"
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded uppercase ${
                          alert.severity === 'Critical' 
                            ? 'bg-red-50 text-red-650 border border-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/40' 
                            : alert.severity === 'High'
                            ? 'bg-orange-50 text-orange-655 border border-orange-105 dark:bg-orange-950/20 dark:text-orange-400'
                            : 'bg-yellow-50 text-yellow-700 border border-yellow-105 dark:bg-yellow-950/20 dark:text-yellow-400'
                        }`}>
                          {alert.severity}
                        </span>
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{alert.incidentType}</span>
                      </div>
                      <p className="text-xs text-gray-655 dark:text-gray-350 leading-relaxed mt-1">
                        {alert.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-gray-100/50 dark:border-gray-850/50 pt-2.5 mt-2 text-[10px] font-mono text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(alert.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTrackerAlert(alert)}
                      className={`inline-flex items-center text-[10px] border rounded-md px-2 py-0.8 font-bold cursor-pointer transition select-none ${
                        alert.status === "resolved"
                          ? "text-emerald-700 hover:text-white border-emerald-250 bg-emerald-50/40 hover:bg-emerald-600 dark:border-emerald-900/40"
                          : "text-orange-655 hover:text-white border border-orange-200 bg-orange-50/50 hover:bg-orange-600 dark:border-orange-900/40"
                      }`}
                    >
                      <Activity className={`h-3.5 w-3.5 mr-0.5 ${alert.status === "resolved" ? "" : "animate-pulse"}`} />
                      <span>{alert.status === "resolved" ? "View Intervention" : "Track Status"}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Local Summary of My Reports (4 spans) */}
        <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="border-b border-gray-100 dark:border-gray-850 pb-2 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <FileText className="h-4.5 w-4.5 text-orange-605" />
                My Local Activity Logs
              </h3>
              <p className="text-[10px] text-gray-400 uppercase font-mono tracking-wider mt-0.5">
                Sentinel nodes feed submitted
              </p>
            </div>
          </div>

          {myReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/30 dark:bg-gray-950/20">
              <FileText className="h-8 w-8 text-gray-300 mb-1.5" />
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300">No logs yet</p>
              <p className="text-[10px] text-gray-400 max-w-xs mt-0.5">Geotagged reports you create will show up here to monitor vetting.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {myReports.slice(0, 5).map(report => (
                <div 
                  key={report.reportId}
                  className="p-3 border border-gray-150 dark:border-gray-850 rounded-xl bg-gray-50/30 dark:bg-gray-955/20 transition hover:border-gray-200"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-mono text-orange-600 dark:text-orange-400 font-bold uppercase block">
                        {report.incidentType}
                      </span>
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-205 block truncate max-w-36 mt-0.5">
                        {report.location}
                      </span>
                    </div>
                    {report.verifiedByAI ? (
                      <span className="bg-green-50 text-green-700 border border-green-150 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/40 text-[8px] font-bold font-mono px-1.5 py-0.2 rounded uppercase">
                        AI Verified
                      </span>
                    ) : (
                      <span className="bg-yellow-50 text-yellow-750 border border-yellow-150 dark:bg-yellow-950/20 dark:text-yellow-400 dark:border-yellow-905/35 text-[8px] font-bold font-mono px-1.5 py-0.2 rounded uppercase">
                        Pending AI
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-1 leading-normal italic">
                    "{report.description || 'No description provided.'}"
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
