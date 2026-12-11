import React, { useState } from "react";
import { 
  AlertOctagon, 
  CheckCircle2, 
  Clock, 
  HelpCircle, 
  RefreshCw,
  Eye,
  CheckCircle,
  ShieldCheck,
  Edit2,
  Cpu,
  Activity
} from "lucide-react";
import { RiskAlert, SeverityType, UserProfile } from "../types";
import { updateAlertStatus, updateAlertFields } from "../lib/firebase";
import InterventionTracker from "./InterventionTracker";

export function formatRelativeTime(dateString: string): string {
  try {
    const now = new Date();
    const then = new Date(dateString);
    const diffMs = now.getTime() - then.getTime();
    if (isNaN(diffMs)) return "Recent";
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 60) return "just now";
    if (diffMin === 1) return "1 min ago";
    if (diffMin < 60) return `${diffMin} mins ago`;
    if (diffHr === 1) return "1 hour ago";
    if (diffHr < 24) return `${diffHr} hours ago`;
    if (diffDay === 1) return "yesterday";
    return `${diffDay} days ago`;
  } catch (e) {
    return "Recent";
  }
}

interface AlertNotificationListProps {
  alerts: RiskAlert[];
  user: UserProfile | null;
  onSelectArea: (areaName: string) => void;
  onNavigateToHome: () => void;
  t?: any;
}

export default function AlertNotificationList({ alerts, user, onSelectArea, onNavigateToHome, t }: AlertNotificationListProps) {
  const [activeTab, setActiveTab] = useState<'All' | 'Critical' | 'High' | 'Medium'>('All');
  const [selectedTrackAlert, setSelectedTrackAlert] = useState<RiskAlert | null>(null);
  const [resolvedFilter, setResolvedFilter] = useState<'pending' | 'resolved'>('pending');
  const [sortBy, setSortBy] = useState<string>("date_desc");

  const recordAccess = (alertId: string) => {
    localStorage.setItem(`vitadata_alert_last_accessed_${alertId}`, new Date().toISOString());
  };

  const isLocationSortingAllowed = !!(user && (user.role === 'admin' || user.role === 'govt_analyst' || user.role === 'analyst' || user.role === 'intl_agency'));

  function getSortedAlerts(arr: RiskAlert[]): RiskAlert[] {
    const listCopy = [...arr];
    return listCopy.sort((a, b) => {
      if (sortBy === "date_desc") {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      }
      if (sortBy === "date_asc") {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeA - timeB;
      }
      if (sortBy === "incidentType") {
        const typeA = (a.incidentType || "").toLowerCase();
        const typeB = (b.incidentType || "").toLowerCase();
        return typeA.localeCompare(typeB);
      }
      if (sortBy === "severity") {
        const severityScores: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        const scoreA = severityScores[a.severity] || 0;
        const scoreB = severityScores[b.severity] || 0;
        return scoreB - scoreA;
      }
      if (sortBy === "location") {
        const locA = (a.areaName || "").toLowerCase();
        const locB = (b.areaName || "").toLowerCase();
        return locA.localeCompare(locB);
      }
      if (sortBy === "lastAccessed") {
        const accessA = localStorage.getItem(`vitadata_alert_last_accessed_${a.alertId}`) || a.createdAt || "";
        const accessB = localStorage.getItem(`vitadata_alert_last_accessed_${b.alertId}`) || b.createdAt || "";
        return new Date(accessB).getTime() - new Date(accessA).getTime();
      }
      return 0;
    });
  }

  if (selectedTrackAlert) {
    return (
      <InterventionTracker 
        alert={selectedTrackAlert}
        user={user}
        onClose={() => setSelectedTrackAlert(null)}
        onResolveAlert={async (alertId) => {
          await handleStateUpdate(alertId, 'resolved');
          setSelectedTrackAlert(null);
        }}
      />
    );
  }

  const getAIRecommendedActions = (type: string) => {
    switch (type) {
      case "Water Access Failure":
        return [
          "Deploy the region's reserve water tanker fleet to establish temporary distribution stations.",
          "Authorize local rapid-repair engineers to reconstruct the primary borehole and pipe fittings.",
          "Distribute emergency high-grade chlorination tablets through local NGO hubs."
        ];
      case "Food Crisis Surge":
        return [
          "Unseal grain storage reserves in collaboration with regional NGO cooperatives.",
          "Deploy emergency nutritional supplements to local clinics for childhood screening.",
          "Implement a targeted conditional micro-grant disbursement via SMS mobile wallets."
        ];
      case "Sanitation Outbreak":
        return [
          "Initiate deep-cleansing chlorine sweeps of central community gather points.",
          "Erect rapid-reconstruct isolated medical triage tents under medical supervision.",
          "Broadcast localized radio and SMS warning bulletins emphasizing boiling precautions."
        ];
      case "Extreme Shelter Stress":
        return [
          "Erect modular heavy-canvas shelter structures for displaced vulnerable families.",
          "Distribute heavy bedding and weatherization packs via community welfare registries.",
          "Coordinate rent supplement micro-subsidies with municipal administrative offices."
        ];
      case "Clinic Supply Deficit":
        return [
          "Reroute life-saving pharmaceutical supplies from central state reserves.",
          "Deploy a mobile clinical team to support pediatric health and vaccination delivery.",
          "Establish an online real-time supply level alert channel for automated requisition."
        ];
      case "Education Disruption":
        return [
          "Mobilize portable open-air community study spaces led by accredited tutors.",
          "Distribute learning packs and solar lamps for individual study continuation.",
          "Establish security protocols for high-priority local classrooms under supervisor patrol."
        ];
      default:
        return [
          "Initiate a detailed neighborhood priority needs survey via local community workers.",
          "Authorize immediate micro-grant assistance through verified local NGO nodes.",
          "Establish a joint advisory council combining civil authorities and medical observers."
        ];
    }
  };

  const localArea = user?.localArea || "Kano Municipal";
  const userAlerts = user && (user.role === 'beneficiary' || user.role === 'contributor')
    ? alerts.filter(alert => 
        alert.areaName.toLowerCase().includes(localArea.toLowerCase()) || 
        localArea.toLowerCase().includes(alert.areaName.toLowerCase())
      )
    : alerts;

  const pendingAlerts = userAlerts.filter(a => a.status !== 'resolved');
  const resolvedAlerts = userAlerts.filter(a => a.status === 'resolved');

  const currentTabAlerts = resolvedFilter === 'pending' ? pendingAlerts : resolvedAlerts;

  // Count items across categories
  const counts = {
    All: currentTabAlerts.length,
    Critical: currentTabAlerts.filter(a => a.severity === 'Critical').length,
    High: currentTabAlerts.filter(a => a.severity === 'High').length,
    Medium: currentTabAlerts.filter(a => a.severity === 'Medium').length,
  };

  // Filter list
  const filteredAlerts = currentTabAlerts.filter((alert) => {
    if (activeTab === 'All') return true;
    return alert.severity === activeTab;
  });

  const handleStateUpdate = async (alertId: string, nextStatus: 'acknowledged' | 'resolved') => {
    try {
      const op = user ? { name: user.name, role: user.role } : undefined;
      await updateAlertStatus(alertId, nextStatus, op);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-150 dark:border-gray-800 p-4 max-w-xl mx-auto transition-colors duration-200">
      
      {/* Title block */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="font-display font-bold text-gray-950 dark:text-gray-100 text-base leading-none">
            Early Warning Alerts
          </h2>
          <span className="font-mono text-[9px] uppercase tracking-wider text-orange-650 mt-1.5 block">
            System monitored threshold breaches
          </span>
        </div>
        <div className="flex items-center space-x-1 font-mono text-[9px] font-bold text-orange-600 bg-orange-55 dark:bg-orange-950/20 px-2 py-0.5 rounded-md uppercase">
          <RefreshCw className="h-3 w-3 animate-spin mr-0.5" />
          <span>REALTIME FEED</span>
        </div>
      </div>

      {/* Tab selectors for separation of unresolved from resolved */}
      <div className="flex bg-gray-50 dark:bg-gray-950 p-1 rounded-xl mb-4.5 border border-gray-150 dark:border-gray-800">
        <button
          type="button"
          onClick={() => {
            setResolvedFilter('pending');
            setActiveTab('All');
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            resolvedFilter === 'pending'
              ? "bg-white dark:bg-gray-900 text-orange-600 dark:text-white shadow-xs font-extrabold border border-orange-100 dark:border-orange-950/20"
              : "text-gray-500 hover:text-gray-850"
          }`}
        >
          <span>Unresolved Alerts</span>
          <span className="ml-1.5 px-2 py-0.5 text-[9.5px] font-mono bg-orange-100 text-orange-700 dark:bg-orange-950/55 rounded-full font-bold">
            {pendingAlerts.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setResolvedFilter('resolved');
            setActiveTab('All');
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
            resolvedFilter === 'resolved'
              ? "bg-white dark:bg-gray-900 text-emerald-600 dark:text-white shadow-xs font-extrabold border border-emerald-100 dark:border-emerald-950/20"
              : "text-gray-500 hover:text-gray-850"
          }`}
        >
          <span>Resolved Alerts</span>
          <span className="ml-1.5 px-2 py-0.5 text-[9.5px] font-mono bg-green-100 text-green-700 dark:bg-green-950/55 rounded-full font-bold">
            {resolvedAlerts.length}
          </span>
        </button>
      </div>

      {/* Screen 3 Tabs selectors (All, Critical, High, Medium) */}
      <div className="flex border-b border-gray-100 dark:border-gray-800 mb-4 overflow-x-auto">
        {(['All', 'Critical', 'High', 'Medium'] as const).map((tab) => {
          const isActive = activeTab === tab;
          const count = counts[tab];
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 min-w-[65px] text-center pb-2.5 text-xs font-semibold border-b-2 transition relative ${
                isActive 
                  ? "border-orange-500 text-orange-600 dark:text-orange-400" 
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              <div className="flex items-center justify-center space-x-1">
                <span>{tab}</span>
                {count > 0 && (
                  <span className={`inline-flex h-4 px-1.5 items-center justify-center rounded-full font-mono text-[9px] font-bold ${
                    isActive 
                      ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400" 
                      : "bg-gray-100 text-gray-500"
                  }`}>
                    {count}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Structured sorting control bar */}
      <div className="flex bg-white dark:bg-gray-950 border border-gray-150 dark:border-gray-850 p-3 rounded-xl items-center justify-between gap-2.5 text-xs mb-3.5 shadow-50 transition-all duration-200">
        <span className="font-bold text-gray-700 dark:text-gray-300 font-sans">
          Sort Alerts By
        </span>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="border border-gray-205 dark:border-gray-850 bg-white dark:bg-gray-950 text-gray-800 dark:text-gray-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold focus:outline-hidden focus:border-orange-500 cursor-pointer min-w-44 select-none"
        >
          <option value="date_desc">Most Recent</option>
          <option value="date_asc">Oldest Date</option>
          <option value="incidentType">Incident Type</option>
          <option value="severity">Severity Level</option>
          <option value="lastAccessed">Last Accessed</option>
          {isLocationSortingAllowed && (
            <option value="location">Location (Privileged)</option>
          )}
        </select>
      </div>

      {/* Content list */}
      <div className="space-y-3">
        {getSortedAlerts(filteredAlerts).length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto opacity-75 mb-2" />
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Clear Risk Margins
            </p>
            <p className="text-xs text-gray-500">
              No active {activeTab.toLowerCase()} anomalies detected at present.
            </p>
          </div>
        ) : (
          getSortedAlerts(filteredAlerts).map((alert) => {
            const isCritical = alert.severity === 'Critical';
            const isHigh = alert.severity === 'High';
            
            // Color mapping per specification
            let badgeBg = "bg-green-55/65 text-green-700 dark:bg-green-950/20 dark:text-green-400";
            if (isCritical) badgeBg = "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900";
            else if (isHigh) badgeBg = "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/20 dark:text-orange-400 dark:border-orange-900";
            else if (alert.severity === 'Medium') badgeBg = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900";

            return (
              <div 
                key={alert.alertId}
                className={`border rounded-xl p-3.5 bg-white dark:bg-gray-950 transition border-gray-150 dark:border-gray-850 hover:shadow-xs hover:border-gray-350 ${
                  alert.status === 'resolved' ? "opacity-60" : ""
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-2">
                    <div className={`p-1.5 rounded-lg ${
                      isCritical ? "bg-red-50 text-red-650" : isHigh ? "bg-orange-50 text-orange-655" : "bg-amber-50 text-amber-655"
                    }`}>
                      <AlertOctagon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-none">
                        {alert.incidentType}
                      </h4>
                      <p className="text-[10px] text-gray-455 mt-1 font-semibold block uppercase font-mono tracking-wide">
                        {alert.areaName} Municipal
                      </p>
                    </div>
                  </div>
                  
                  {/* Badges */}
                  <div className="flex flex-col space-y-1 items-end">
                    <span className={`px-2 py-0.5 rounded-sm text-[9px] border font-bold font-mono tracking-wider uppercase block ${badgeBg}`}>
                      {alert.severity}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded-sm text-[8px] font-mono font-bold uppercase ${
                      alert.status === 'active' 
                        ? "bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30" 
                        : alert.status === 'acknowledged' 
                        ? "bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30" 
                        : "bg-green-100 text-green-700 border border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/30"
                    }`}>
                      {alert.status === 'active' ? "PENDING / ACTIVE" : alert.status === 'acknowledged' ? "ACKNOWLEDGED" : "RESOLVED"}
                    </span>
                    <span className="text-[9px] text-gray-400 font-mono italic font-medium block">
                      Intel score: {alert.score}
                    </span>
                  </div>
                </div>

                {/* Body details text */}
                <p className="text-xs text-gray-655 dark:text-gray-450 mt-2.5 font-sans leading-relaxed">
                  {alert.description}
                </p>



                {/* AI Recommended Actions for Acknowledged alerts (where resolve is now available) - visible to admin, gov analyst, and ngo */}
                {alert.status === 'acknowledged' && user && (user.role === 'admin' || user.role === 'govt_analyst' || user.role === 'analyst') && (
                  <div className="mt-3.5 p-3 rounded-lg border border-orange-200/50 dark:border-orange-900/30 bg-orange-50/20 dark:bg-orange-950/10 shadow-xs">
                    <h5 className="text-[10px] uppercase font-bold tracking-wider text-orange-600 dark:text-orange-400 flex items-center font-mono">
                      <Cpu className="h-3 w-3 mr-1" />
                      <span>AI Recommended Resolution Plan</span>
                    </h5>
                    <ul className="mt-1.5 space-y-1.5 font-sans">
                      {getAIRecommendedActions(alert.incidentType).map((action, index) => (
                        <li key={index} className="text-xs text-gray-750 dark:text-gray-300 flex items-start space-x-1.5 leading-snug">
                          <span className="text-orange-500 font-bold leading-none select-none mt-0.5">•</span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Footer action tools */}
                <div className="flex items-center justify-between border border-gray-100 dark:border-gray-850 pt-2.5 px-3 mt-3 rounded-lg bg-gray-50 dark:bg-gray-900/40 w-full overflow-x-auto">
                  <div className="flex items-center space-x-1.5 text-gray-400 dark:text-gray-500 font-mono text-[9px] font-medium leading-none shrink-0">
                    <Clock className="h-3 w-3" />
                    <span>{formatRelativeTime(alert.createdAt || new Date().toISOString())}</span>
                  </div>

                   {/* Actions buttons */}
                  <div className="flex items-center space-x-1.5 shrink-0">
                    {/* View/map inspect helper to drill-down area factor details */}
                    <button
                      type="button"
                      onClick={() => {
                        recordAccess(alert.alertId);
                        setSelectedTrackAlert(alert);
                      }}
                      className={`inline-flex items-center text-[10px] border rounded-md px-2 py-1 font-bold cursor-pointer transition select-none ${
                        alert.status === "resolved"
                          ? "text-emerald-700 hover:text-white border-emerald-250 bg-emerald-50/40 hover:bg-emerald-600 dark:border-emerald-900/40"
                          : "text-orange-655 hover:text-white border-orange-200 bg-orange-50/50 hover:bg-orange-600 dark:border-orange-900/40"
                      }`}
                    >
                      <Activity className={`h-3 w-3 mr-0.5 ${alert.status === "resolved" ? "" : "animate-pulse"}`} />
                      <span>{alert.status === "resolved" ? "View Intervention" : "Track Intervention"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        recordAccess(alert.alertId);
                        onSelectArea(alert.areaName);
                        onNavigateToHome();
                      }}
                      className="inline-flex items-center text-[10px] text-gray-600 hover:text-gray-950 border border-gray-200 bg-white hover:bg-gray-50 rounded-md px-2 py-1 font-semibold dark:border-gray-850 dark:bg-gray-955/20 dark:text-gray-400 cursor-pointer transition select-none"
                    >
                      <Eye className="h-3 w-3 mr-0.5" />
                      <span>Assess Risk Map</span>
                    </button>

                    {/* Analyst action controllers */}
                    {(user?.role === 'admin' || user?.role === 'govt_analyst' || user?.role === 'analyst') && alert.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleStateUpdate(alert.alertId, 'acknowledged')}
                        className="inline-flex items-center text-[10px] text-orange-600 hover:text-orange-750 border border-orange-200 bg-orange-50 hover:bg-orange-100/50 rounded-md px-2 py-1 font-bold dark:border-orange-900/40 dark:text-orange-400 cursor-pointer transition select-none"
                      >
                        <ShieldCheck className="h-3 w-3 mr-0.5" />
                        <span>Acknowledge</span>
                      </button>
                    )}

                    {(user?.role === 'admin' || user?.role === 'govt_analyst' || user?.role === 'analyst') && alert.status === 'acknowledged' && (
                      <button
                        type="button"
                        onClick={() => handleStateUpdate(alert.alertId, 'resolved')}
                        className="inline-flex items-center text-[10px] text-green-600 hover:text-green-750 border border-green-200 bg-green-50 hover:bg-green-100/50 rounded-md px-2 py-1 font-bold dark:border-green-900/40 dark:text-green-400 cursor-pointer transition select-none"
                      >
                        <CheckCircle className="h-3 w-3 mr-0.5" />
                        <span>Resolve</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
