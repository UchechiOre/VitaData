import React, { useState, useEffect } from "react";
import Header from "./components/Header";
import BottomNav from "./components/BottomNav";
import SideNav from "./components/SideNav";
import { TourProvider } from "./components/TourProvider";
import WidgetCards from "./components/WidgetCards";
import AreaRiskMap from "./components/AreaRiskMap";
import RiskBarChart from "./components/RiskBarChart";
import FieldReportModule from "./components/FieldReportModule";
import AlertNotificationList from "./components/AlertNotificationList";
import AuthGateway from "./components/AuthGateway";
import NGODataUpload from "./components/NGODataUpload";
import MyReportsPage from "./components/MyReportsPage";
import SettingsPage from "./components/SettingsPage";
import GlobalVitaBot from "./components/GlobalVitaBot";
import AdminPortal from "./components/AdminPortal";
import LocalUserDashboard from "./components/LocalUserDashboard";
import InteractiveMapPage from "./components/InteractiveMapPage";
import UssdSimulator from "./components/UssdSimulator";
import NotificationsCenter from "./components/NotificationsCenter";
import { translations, SupportedLanguage } from "./lib/translations";

import { 
  subscribeToAuth, 
  subscribeToAlerts, 
  subscribeToReports, 
  handleFirestoreError,
  isRealFirebase,
  deleteFieldReport,
  recoverFieldReport
} from "./lib/firebase";
import { TabType, UserProfile, RiskAlert, FieldReport, DashboardStats } from "./types";
import { ShieldAlert, RefreshCw, Cpu, Award, Trash2, Undo } from "lucide-react";

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>("home");
  const [user, setUser] = useState<UserProfile | null>(null);
  
  const [langCode, setLangCode] = useState<SupportedLanguage>(() => {
    return (localStorage.getItem("vitadata_language") as SupportedLanguage) || "English";
  });
  const t = translations[langCode] || translations.English;

  const [navLayout, setNavLayout] = useState<"bottom" | "side">(() => {
    return (localStorage.getItem("vitadata_nav_layout") as "bottom" | "side") || "bottom";
  });
  
  // Real-time collections states
  const [alerts, setAlerts] = useState<RiskAlert[]>([]);
  const [reports, setReports] = useState<FieldReport[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>("Kano North");
  const [reportsView, setReportsView] = useState<'active' | 'trash'>('active');
  const [showGlobalBot, setShowGlobalBot] = useState(false);
  const [showUssdSim, setShowUssdSim] = useState(false);
  const [adminView, setAdminView] = useState<'general' | 'regional'>('general');

  // Dashboard Aggregates Stats state
  const [stats, setStats] = useState<DashboardStats>({
    avgRiskScore: 69,
    avgRiskScoreDelta: 6,
    areasMonitoredCount: 24,
    activeAlertsCount: 8,
    criticalAlertsCount: 3,
    reportsTodayCount: 42,
    reportsTodayDelta: 12,
    aiVerifiedCount: 31,
    aiVerifiedPercent: 74,
    freshnessPercent: 92
  });

  // Dark mode setting state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("vitadata_theme") === "dark";
  });

  // High contrast setting state
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    return localStorage.getItem("vitadata_contrast") === "high";
  });

  // Toggle stylesheet classes
  const handleThemeChange = () => {
    setDarkMode(prev => {
      const mode = !prev;
      localStorage.setItem("vitadata_theme", mode ? "dark" : "light");
      return mode;
    });
  };

  const handleContrastChange = () => {
    setHighContrast(prev => {
      const mode = !prev;
      localStorage.setItem("vitadata_contrast", mode ? "high" : "normal");
      return mode;
    });
  };

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (highContrast) {
      root.classList.add("high-contrast");
    } else {
      root.classList.remove("high-contrast");
    }
  }, [highContrast]);

  // Auth Subscription
  useEffect(() => {
    const unsub = subscribeToAuth((profile) => {
      setUser(profile);
      if (profile) {
        if (profile.role === 'admin') {
          setCurrentTab('admin');
        } else if (profile.role === 'beneficiary' || profile.role === 'contributor') {
          setCurrentTab('home');
        }
      }
    });
    return () => unsub();
  }, []);

  // Redirect roles to authorized tabs
  useEffect(() => {
    if (!user) return;
    const role = user.role;
    if (role === 'govt_analyst' || role === 'intl_agency') {
      if (currentTab === 'field') {
        setCurrentTab('home');
      }
    } else if (role === 'beneficiary' || role === 'contributor') {
      if (currentTab === 'upload') {
        setCurrentTab('home');
      }
    }
  }, [user, currentTab]);

  // Sync Alerts Feed
  useEffect(() => {
    const unsub = subscribeToAlerts((alertsData) => {
      setAlerts(alertsData);
    });
    return () => unsub();
  }, [user]);

  // Sync Reports Feed
  useEffect(() => {
    const unsub = subscribeToReports((reportsData) => {
      setReports(reportsData);
    });
    return () => unsub();
  }, [user]);

  // Dynamically compute/aggregate metrics based on live alerts & reports collections
  useEffect(() => {
    const isOverridden = localStorage.getItem("vitadata_custom_stats_override") === "true";
    if (isOverridden) {
      // Load custom overrides
      const stored = localStorage.getItem("vitadata_custom_dashboard_stats");
      if (stored) {
        setStats(JSON.parse(stored));
        return;
      }
    }

    const localArea = user?.localArea || "Kano Municipal";
    const userAlerts = user && (user.role === 'beneficiary' || user.role === 'contributor')
      ? alerts.filter(alert => 
          alert.areaName.toLowerCase().includes(localArea.toLowerCase()) || 
          localArea.toLowerCase().includes(alert.areaName.toLowerCase())
        )
      : alerts;

    const active = userAlerts.filter(a => a.status !== 'resolved');
    const critical = active.filter(a => a.severity === 'Critical');
    
    // Calculate simulated overall score mean or use a base index
    const baseRisk = active.length > 0 
      ? Math.round(active.reduce((acc, curr) => acc + curr.score, 0) / active.length)
      : 55;

    // Filter out deleted reports for statistics calculation
    const activeReports = reports.filter(r => !r.isDeleted);

    // AI verified percentage
    const aiCount = activeReports.filter(r => r.verifiedByAI).length;
    const aiPercent = activeReports.length > 0 ? Math.round((aiCount / activeReports.length) * 100) : 74;

    const computed = {
      avgRiskScore: baseRisk || 69,
      avgRiskScoreDelta: active.length > 0 ? active.length - 2 : 6,
      areasMonitoredCount: 24, // Consistent ward tracking
      activeAlertsCount: active.length,
      criticalAlertsCount: critical.length,
      reportsTodayCount: activeReports.length + 12, // baseline community reports offset
      reportsTodayDelta: activeReports.length > 0 ? activeReports.length : 12,
      aiVerifiedCount: aiCount || 31,
      aiVerifiedPercent: aiPercent,
      freshnessPercent: 92
    };

    setStats(computed);
  }, [alerts, reports]);

  // Dynamically compile wards list including any custom local area signed up by beneficiaries or contributors
  const getWardsList = () => {
    const baseWards = ["Kano North", "Kano South", "Kano East", "Kano West", "Kano Central", "Kano Municipal", "Ungogo", "Gwale", "Fagge", "Tarauni", "Dala"];
    try {
      const allUsers = JSON.parse(localStorage.getItem("simulated_users") || "[]");
      const customWards: string[] = allUsers
        .filter((u: any) => (u.role === 'beneficiary' || u.role === 'contributor') && u.localArea && !baseWards.includes(u.localArea))
        .map((u: any) => u.localArea);
      // Filter unique values and ensure non-empty
      const uniqueWards = Array.from(new Set(customWards)).filter(w => w && w.trim() !== "");
      return [...baseWards, ...uniqueWards];
    } catch {
      return baseWards;
    }
  };

  // Synchronous and unified alert badge count to match alerts in alerts page
  const alertsBadgeCount = React.useMemo(() => {
    if (!user) return 0;
    const localArea = user.localArea || "Kano Municipal";
    const userAlerts = (user.role === 'beneficiary' || user.role === 'contributor')
      ? alerts.filter(alert => 
          alert.areaName.toLowerCase().includes(localArea.toLowerCase()) || 
          localArea.toLowerCase().includes(alert.areaName.toLowerCase())
        )
      : alerts;
    return userAlerts.filter(a => a.status !== 'resolved').length;
  }, [user, alerts]);

  return (
    <div className={`min-h-screen w-full flex bg-slate-50 text-slate-900 dark:bg-[#080d1a] dark:text-gray-150 transition-colors duration-300 ${darkMode ? "dark" : "light"}`}>
      
      {!user ? (
        <div className={`w-full min-h-screen flex items-center justify-center bg-slate-900 relative ${darkMode ? "dark" : "light"}`}>
          <AuthGateway onAuthSuccess={() => setCurrentTab('home')} t={t} />
        </div>
      ) : (
        <TourProvider
          userId={user?.uid}
          userRole={user?.role}
          currentTab={currentTab}
          onTabChange={setCurrentTab}
        >
          <div className={`w-full min-h-screen flex relative overflow-hidden ${darkMode ? "dark" : "light"}`}>
          
          {navLayout === "side" && (
            <SideNav 
              currentTab={currentTab}
              onTabChange={setCurrentTab}
              activeAlertCount={alertsBadgeCount}
              user={user}
              t={t}
            />
          )}

          {/* Core scrollable content flow area */}
          <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
            
            {/* Top navigation hub bar */}
            <Header 
              user={user} 
              darkMode={darkMode} 
              toggleDarkMode={handleThemeChange} 
              onNavigate={setCurrentTab}
              criticalAlertCount={alertsBadgeCount}
              isSideNavActive={navLayout === "side"}
              currentTab={currentTab}
            />

            {/* Scrollable viewport */}
            <main className="flex-1 overflow-y-auto px-4 md:px-8 py-5 pb-24 md:pb-8 relative select-none">
              <div className="max-w-6xl mx-auto space-y-6">

            {/* TAB-HOME: PRIMARY STATE RISK DASHBOARD */}
            {currentTab === "home" && (
              user && (user.role === 'beneficiary' || user.role === 'contributor') ? (
                <LocalUserDashboard 
                  user={user}
                  reports={reports}
                  alerts={alerts}
                  t={t}
                />
              ) : (
                <div className="space-y-6">
                  
                  {/* Admin toggle for regional view */}
                  {user && (user.role === 'admin' || user.role === 'admin_readonly') && (
                    <div className="flex items-center justify-between border border-orange-200/40 bg-orange-50/10 p-3 rounded-xl dark:border-orange-950/40 dark:bg-orange-950/10 shadow-xs">
                      <div className="space-y-0.5">
                        <span className="block text-xs font-bold text-gray-800 dark:text-gray-200">🔍 Admin Portal Inspector</span>
                        <span className="block text-[10px] text-gray-400">View overall telemetry or preview the localized regional nodes dashboard.</span>
                      </div>
                      <div className="flex items-center space-x-1.5 bg-gray-150/50 dark:bg-gray-950 p-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() => setAdminView('general')}
                          className={`text-[10px] font-bold px-2.5 py-1.5 rounded-md transition cursor-pointer ${
                            adminView === 'general' 
                              ? 'bg-white text-orange-650 shadow-xs dark:bg-gray-900 dark:text-orange-400' 
                              : 'text-gray-400 hover:text-gray-805'
                          }`}
                        >
                          Overall Operations
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdminView('regional')}
                          className={`text-[10px] font-bold px-2.5 py-1.5 rounded-md transition cursor-pointer ${
                            adminView === 'regional' 
                              ? 'bg-white text-orange-655 shadow-xs dark:bg-gray-900 dark:text-orange-400' 
                              : 'text-gray-400 hover:text-gray-805'
                          }`}
                        >
                          Regional Micro-Dashboard
                        </button>
                      </div>
                    </div>
                  )}

                  {adminView === 'regional' && (user?.role === 'admin' || user?.role === 'admin_readonly') ? (
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-805 p-3 rounded-xl max-w-sm">
                        <span className="text-xs font-semibold text-gray-500">Pick Ward:</span>
                        <select
                          value={selectedArea}
                          onChange={(e) => setSelectedArea(e.target.value)}
                          className="text-xs rounded-lg border border-gray-200 bg-white px-2 py-1 focus:outline-hidden dark:bg-gray-950 dark:border-gray-855 text-gray-900 dark:text-white font-semibold cursor-pointer"
                        >
                          {getWardsList().map(ward => (
                            <option key={ward} value={ward}>{ward}</option>
                          ))}
                        </select>
                      </div>
                      <LocalUserDashboard 
                        user={{ ...user, localArea: selectedArea }}
                        reports={reports}
                        alerts={alerts}
                        t={t}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Active Alerts ribbon if Critical warning exists */}
                      {stats.criticalAlertsCount > 0 && (
                        <div 
                          onClick={() => setCurrentTab('alerts')}
                          className="flex items-center justify-between cursor-pointer border border-red-200 bg-red-50/75 hover:bg-red-100/80 p-3.5 rounded-xl animate-pulse dark:border-red-900/30 dark:bg-red-950/20 shadow-xs"
                        >
                          <div className="flex items-center space-x-2">
                            <ShieldAlert className="h-5 w-5 text-red-600 dark:text-red-400" />
                            <div>
                              <h4 className="text-xs font-bold text-red-800 dark:text-red-300">
                                {stats.criticalAlertsCount} Critical Early Warnings Flagged
                              </h4>
                              <p className="text-[10px] text-red-600 dark:text-red-400 mt-0.5">
                                Localized threshold breach. Immediate administrative resources response recommended.
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[9px] font-bold text-red-600 uppercase">RESPOND &gt;</span>
                        </div>
                      )}

                {/* Editable admin stats panel for authorized roles (Admin, Government Analyst) */}
                {user && (user.role === 'admin' || user.role === 'admin_readonly' || user.role === 'govt_analyst') && (
                  <div className="bg-amber-50/70 border border-amber-205 dark:bg-amber-950/20 dark:border-amber-900/40 p-3.5 rounded-xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center pb-2 border-b border-amber-100 dark:border-amber-900/20 gap-2">
                       <div className="flex items-center space-x-2">
                         <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                         <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                           Data Metrics & Indicators Configuration Interface
                         </h4>
                       </div>
                       <button 
                         type="button"
                         onClick={() => {
                           const isOverridden = localStorage.getItem("vitadata_custom_stats_override") === "true";
                           if (isOverridden) {
                             localStorage.removeItem("vitadata_custom_stats_override");
                             localStorage.removeItem("vitadata_custom_dashboard_stats");
                             window.location.reload();
                           } else {
                             localStorage.setItem("vitadata_custom_stats_override", "true");
                             localStorage.setItem("vitadata_custom_dashboard_stats", JSON.stringify(stats));
                             window.location.reload();
                           }
                         }}
                         className="text-[10px] uppercase font-bold text-amber-800 dark:text-orange-400 bg-amber-100 dark:bg-amber-950 px-2 py-1 rounded-sm hover:underline self-start sm:self-auto cursor-pointer"
                       >
                         {localStorage.getItem("vitadata_custom_stats_override") === "true" ? "🔐 Reset & Sync Auto Metrics" : "🔓 Edit Manual Figures"}
                       </button>
                    </div>

                    {localStorage.getItem("vitadata_custom_stats_override") === "true" && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 pt-1">
                        <div>
                          <label className="block text-[9px] font-bold text-gray-500 font-mono uppercase tracking-wider">Deprivation Index</label>
                          <input 
                            type="number" 
                            value={stats.avgRiskScore}
                            onChange={(e) => {
                              const next = { ...stats, avgRiskScore: Number(e.target.value) };
                              setStats(next);
                              localStorage.setItem("vitadata_custom_dashboard_stats", JSON.stringify(next));
                            }}
                            className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 mt-1 dark:bg-gray-950 dark:border-gray-855 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-gray-500 font-mono uppercase tracking-wider">Areas Monitored</label>
                          <input 
                            type="number" 
                            value={stats.areasMonitoredCount}
                            onChange={(e) => {
                              const next = { ...stats, areasMonitoredCount: Number(e.target.value) };
                              setStats(next);
                              localStorage.setItem("vitadata_custom_dashboard_stats", JSON.stringify(next));
                            }}
                            className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 mt-1 dark:bg-gray-950 dark:border-gray-855 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-gray-500 font-mono uppercase tracking-wider">Acute Shortages</label>
                          <input 
                            type="number" 
                            value={stats.activeAlertsCount}
                            onChange={(e) => {
                              const next = { ...stats, activeAlertsCount: Number(e.target.value) };
                              setStats(next);
                              localStorage.setItem("vitadata_custom_dashboard_stats", JSON.stringify(next));
                            }}
                            className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 mt-1 dark:bg-gray-950 dark:border-gray-855 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-gray-500 font-mono uppercase tracking-wider">Daily Surveys</label>
                          <input 
                            type="number" 
                            value={stats.reportsTodayCount}
                            onChange={(e) => {
                              const next = { ...stats, reportsTodayCount: Number(e.target.value) };
                              setStats(next);
                              localStorage.setItem("vitadata_custom_dashboard_stats", JSON.stringify(next));
                            }}
                            className="w-full text-xs rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 mt-1 dark:bg-gray-950 dark:border-gray-855 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-gray-500 font-mono uppercase tracking-wider">Audited Records</label>
                          <input 
                            type="number" 
                            value={stats.aiVerifiedCount}
                            onChange={(e) => {
                              const next = { ...stats, aiVerifiedCount: Number(e.target.value) };
                              setStats(next);
                              localStorage.setItem("vitadata_custom_dashboard_stats", JSON.stringify(next));
                            }}
                            className="w-full text-xs rounded-lg border border-gray-150 bg-white px-2.5 py-1.5 mt-1 dark:bg-gray-955 text-gray-900 dark:text-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Overviews widgets numeric grids */}
                <WidgetCards stats={stats} />

                {/* Secondary layout grids: (Map & rechart charts breakdown) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <div className="xl:col-span-4">
                    <AreaRiskMap 
                      onAreaSelect={setSelectedArea} 
                      selectedArea={selectedArea} 
                    />
                  </div>
                  <div className="xl:col-span-8 flex flex-col justify-between">
                    <RiskBarChart selectedAreaName={selectedArea} />
                  </div>
                </div>

                {/* Grid layout for Recent Activity Reports summary */}
                <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-4 rounded-xl">
                  <div className="flex justify-between items-center mb-4 border-b border-gray-100 dark:border-gray-855 pb-2">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        Recent Certified Ward Activities
                      </h3>
                      <p className="text-[10px] text-gray-450 mt-0.5 font-mono uppercase">
                        Real-time community reporting validations
                      </p>
                    </div>
                    <button 
                      onClick={() => setCurrentTab('reports')}
                      className="text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-55 dark:bg-orange-950/20 px-3 py-1.5 rounded-lg transition"
                    >
                      Browse All Reports
                    </button>
                  </div>

                  {/* Summary Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {reports
                      .filter(r => !r.isDeleted)
                      .filter(report => {
                        // Admin, Developer, Contributor can see unverified, but analysts/NGO/intl_agency can ONLY see AI verified
                        if (user && (user.role === 'analyst' || user.role === 'govt_analyst' || user.role === 'intl_agency' || user.role === 'ngo')) {
                          return report.verifiedByAI;
                        }
                        return true;
                      })
                      .slice(0, 4)
                      .map((report) => (
                      <div 
                        key={report.reportId}
                        className="p-3 border rounded-xl bg-gray-50/50 dark:bg-gray-950/40 border-gray-150 dark:border-gray-850 hover:border-gray-300 transition"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-bold text-orange-655 uppercase tracking-wide font-mono block">
                              {report.incidentType}
                            </span>
                            <span className="text-xs font-bold text-gray-900 dark:text-gray-200 mt-1 block truncate">
                              {report.location}
                            </span>
                          </div>
                          <span className="text-[9px] font-semibold text-gray-400 font-mono">
                            {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-450 mt-2 line-clamp-2 leading-relaxed">
                          {report.description}
                        </p>
                        
                        {/* Validation badges - visible to admin or dev only */}
                        {user && (user.role === 'admin' || user.role === 'admin_readonly' || user.email === 'shalasare43@gmail.com') && (
                          <div className="flex items-center space-x-1.5 mt-3 border-t border-gray-100 dark:border-gray-850/50 pt-2 text-[10px]">
                            <Cpu className="h-3.5 w-3.5 text-violet-500 animate-pulse" />
                            <span className="font-semibold text-gray-650 dark:text-gray-400 truncate">
                              {report.aiAnalysis ? `AI Audit: ${report.aiAnalysis}` : "Vetting Complete"}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                    </>
                  )}
                </div>
              )
            )}

            {/* TAB-MAP: GEOGRAPHICAL VULNERABILITY ANALYTICS */}
            {currentTab === "map" && (
              <div className="max-w-7xl mx-auto space-y-6">
                <InteractiveMapPage 
                  user={user} 
                  reports={reports} 
                />
              </div>
            )}

            {/* TAB-REPORTS: HISTORICAL COMPILATION AND FEED */}
            {currentTab === "reports" && (
              <div className="max-w-4xl mx-auto space-y-4 px-2">
                <MyReportsPage 
                  user={user} 
                  onNavigateToSubmit={() => setCurrentTab('field')} 
                />
              </div>
            )}

            {/* TAB-FIELD: ACTIONABLE REPORTERS FORM */}
            {currentTab === "field" && (
              <FieldReportModule 
                user={user} 
                onSuccessSubmit={() => {
                  setCurrentTab("reports");
                }} 
                t={t}
              />
            )}

            {/* TAB-ALERTS: ACTIVE ALERTS FEED */}
            {currentTab === "alerts" && (
              <div className="max-w-4xl mx-auto space-y-4 px-2">
                <AlertNotificationList 
                  alerts={alerts} 
                  user={user} 
                  onSelectArea={setSelectedArea} 
                  onNavigateToHome={() => setCurrentTab('home')}
                />
              </div>
            )}

            {/* TAB-PROFILE: IDENTITY ACCESS PORTAL (integrated to settings) */}
            {currentTab === "profile" && (
              <SettingsPage 
                user={user}
                onRefreshAuth={() => {
                  const currentStored = localStorage.getItem("vitadata_local_db_current_user");
                  if (currentStored) {
                    setUser(JSON.parse(currentStored));
                  } else {
                    setUser(null);
                  }
                }}
                darkMode={darkMode}
                onToggleDarkMode={handleThemeChange}
                highContrast={highContrast}
                onToggleHighContrast={handleContrastChange}
                navLayout={navLayout}
                onNavLayoutChange={setNavLayout}
                onLanguageChange={(lang) => {
                  setLangCode(lang);
                }}
                t={t}
                onChatWithVitaBot={() => setShowGlobalBot(true)}
              />
            )}

            {/* TAB-UPLOAD: NGO DATA UPLOAD PORTAL */}
            {currentTab === "upload" && (
              <NGODataUpload user={user} onSuccessUpload={() => {}} />
            )}

            {/* TAB-SETTINGS: SYSTEM SETTINGS PORTAL */}
            {currentTab === "settings" && (
              <SettingsPage 
                user={user}
                onRefreshAuth={() => {
                  const currentStored = localStorage.getItem("vitadata_local_db_current_user");
                  if (currentStored) {
                    setUser(JSON.parse(currentStored));
                  } else {
                    setUser(null);
                  }
                }}
                darkMode={darkMode}
                onToggleDarkMode={handleThemeChange}
                highContrast={highContrast}
                onToggleHighContrast={handleContrastChange}
                navLayout={navLayout}
                onNavLayoutChange={setNavLayout}
                onLanguageChange={(lang) => {
                  setLangCode(lang);
                }}
                t={t}
                onChatWithVitaBot={() => setShowGlobalBot(true)}
              />
            )}

            {/* TAB-ADMIN: CENTRAL NODE SECTOR ADMIN PORTAL */}
            {currentTab === "admin" && user && user.role === 'admin' && (
              <AdminPortal />
            )}

            {/* TAB-NOTIFICATIONS: NOTIFICATIONS & SYSTEM UPDATES PORTAL */}
            {currentTab === "notifications" && (
              <NotificationsCenter 
                user={user} 
                onNavigateToTab={setCurrentTab}
              />
            )}

              </div>
            </main>

            {/* Universal premium docked horizontal navigation bar */}
            {navLayout === "bottom" && (
               <BottomNav 
                 currentTab={currentTab} 
                 onTabChange={setCurrentTab} 
                 activeAlertCount={alertsBadgeCount}
                 user={user}
                 t={t}
               />
            )}

            {/* Global Interactive floating VitaBot Workspace */}
            <GlobalVitaBot 
              isOpen={showGlobalBot}
              onClose={() => setShowGlobalBot(!showGlobalBot)}
              user={user}
              t={t}
            />

            {/* Offline USSD Mobile Simulator Widget Portal */}
            <UssdSimulator 
              isOpen={showUssdSim}
              onClose={() => setShowUssdSim(!showUssdSim)}
              currentUser={user}
            />

          </div>
        </div>
      </TourProvider>
      )}
    </div>
  );
}