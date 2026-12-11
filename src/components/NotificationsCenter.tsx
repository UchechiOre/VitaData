import React, { useState, useEffect, useMemo } from "react";
import { 
  Bell, Check, Trash2, Filter, AlertTriangle, Cpu, Upload, HelpCircle, User, Shield, Eye, Layers, PlusCircle, Sparkles, LayoutGrid, Calendar
} from "lucide-react";
import { UserProfile } from "../types";

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: "Reports" | "AI Insights" | "Alerts" | "Interventions" | "Account" | "System" | "Uploads" | "Community" | "Collaboration";
  priority: "Critical" | "High" | "Medium" | "Informational";
  read: boolean;
  timeLabel: "Today" | "Yesterday" | "Last Week";
  createdAt: string;
}

interface NotificationsCenterProps {
  user: UserProfile | null;
  onNavigateToTab?: (tab: string) => void;
}

export default function NotificationsCenter({ user, onNavigateToTab }: NotificationsCenterProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("All"); // All, Unread, Reports, AI Insights, Alerts, Interventions, Account, System
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);

  // Get active roles for custom role-specific display badge
  const activeRoleName = useMemo(() => {
    if (!user) return "Guest";
    switch (user.role) {
      case "beneficiary": return "Community Beneficiary";
      case "contributor": return "Community Health Worker (CHW)";
      case "analyst": return "NGO Analyst";
      case "govt_analyst": return "Government Analyst";
      case "intl_agency": return "International Agency";
      case "admin": return "Super Administrator";
      default: return user.role;
    }
  }, [user]);

  // Load / Initialize notifications
  useEffect(() => {
    if (!user) return;
    const cacheKey = `vitadata_notifications_${user.uid}`;
    const cached = localStorage.getItem(cacheKey);
    
    if (cached) {
      try {
        setNotifications(JSON.parse(cached));
      } catch (e) {
        initDefaultNotifications();
      }
    } else {
      initDefaultNotifications();
    }
  }, [user]);

  const saveToCache = (items: NotificationItem[]) => {
    if (!user) return;
    const cacheKey = `vitadata_notifications_${user.uid}`;
    localStorage.setItem(cacheKey, JSON.stringify(items));
    setNotifications(items);
  };

  const initDefaultNotifications = () => {
    if (!user) return;
    const role = user.role;
    const items: NotificationItem[] = [];

    // --- Role-Specific Custom Notifications Initial Seeding ---
    if (role === 'beneficiary') {
      items.push(
        {
          id: "notif-ben-1",
          title: "New Early Warning Generated",
          description: "High flood probability detected for your district. Please ensure your household alert channels are active and caches are loaded for zero-network conditions.",
          category: "Alerts",
          priority: "Critical",
          read: false,
          timeLabel: "Today",
          createdAt: new Date().toISOString()
        },
        {
          id: "notif-ben-2",
          title: "AI Analysis Completed",
          description: "Your food insecurity risk report (VD-2456) has been automatically classified as HIGH severity after matching regional satellite vegetation indices.",
          category: "AI Insights",
          priority: "High",
          read: false,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 3600000).toISOString()
        },
        {
          id: "notif-ben-3",
          title: "Report Submitted",
          description: "Your report VD-2456 was successfully submitted. Regional health coordinators have been automatically alerted.",
          category: "Reports",
          priority: "Informational",
          read: true,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 14400000).toISOString()
        },
        {
          id: "notif-ben-4",
          title: "Report Verified",
          description: "Your biological & sanitation hazard report has been manual-verified by assigned NGO ground partners.",
          category: "Reports",
          priority: "High",
          read: false,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: "notif-ben-5",
          title: "Intervention Planned",
          description: "Food distribution exercise is scheduled for your local ward on June 15. Stand by for location dispatch notes.",
          category: "Interventions",
          priority: "Medium",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 120000000).toISOString()
        },
        {
          id: "notif-ben-6",
          title: "Profile Updated Successfully",
          description: "Your biometric identifier profile and localized device verification credentials were safe saved.",
          category: "Account",
          priority: "Informational",
          read: true,
          timeLabel: "Last Week",
          createdAt: new Date(Date.now() - 600000000).toISOString()
        }
      );
    } else if (role === 'contributor') {
      // CHW Alerts
      items.push(
        {
          id: "notif-chw-1",
          title: "Sanitation Outbreak Alert",
          description: "Immediate cholera hazard warning issued for Ungogo Ward. Prepare standard screening matrices and diagnostic records.",
          category: "Alerts",
          priority: "Critical",
          read: false,
          timeLabel: "Today",
          createdAt: new Date().toISOString()
        },
        {
          id: "notif-chw-2",
          title: "AI Analysis: Credibility Score",
          description: "Your crop dampness report received an automated credibility rating of 87% based on temporal regression metrics.",
          category: "AI Insights",
          priority: "High",
          read: false,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 5400000).toISOString()
        },
        {
          id: "notif-chw-3",
          title: "Report Submitted",
          description: "Field survey response ID CS-8812 was successfully logged to cloud-reconstruction server pipelines.",
          category: "Reports",
          priority: "Informational",
          read: true,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 18000000).toISOString()
        },
        {
          id: "notif-chw-4",
          title: "New community assessment available",
          description: "Interactive child nutritional indexes summary has been published for your Active Service Ward.",
          category: "Community",
          priority: "Medium",
          read: false,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 90000000).toISOString()
        },
        {
          id: "notif-chw-5",
          title: "Vulnerability update published",
          description: "New spatial hazard mapping charts have been saved to your offline browser synchronization cache.",
          category: "Community",
          priority: "Informational",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 130000000).toISOString()
        },
        {
          id: "notif-chw-6",
          title: "Security Credentials Configured",
          description: "Your device fingerprint registrations have been registered successfully.",
          category: "Account",
          priority: "Informational",
          read: true,
          timeLabel: "Last Week",
          createdAt: new Date(Date.now() - 604000000).toISOString()
        }
      );
    } else if (role === 'analyst') {
      items.push(
        {
          id: "notif-ngo-1",
          title: "Dataset Ingested Successfully",
          description: "Bulk survey CSV uploaded by Gwale ward coordinators has been processed into the primary database grids.",
          category: "Uploads",
          priority: "Informational",
          read: false,
          timeLabel: "Today",
          createdAt: new Date().toISOString()
        },
        {
          id: "notif-ngo-2",
          title: "Intervention Team Deployed",
          description: "A secure food distribution asset team has been launched to complete community aid milestones.",
          category: "Interventions",
          priority: "High",
          read: false,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 4000000).toISOString()
        },
        {
          id: "notif-ngo-3",
          title: "AI Analysis: Duplicate Report Detected",
          description: "Warning: High similarity detected between survey report #VD-3051 and neighboring #VD-3044 in Dala Ward.",
          category: "AI Insights",
          priority: "Medium",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 95000000).toISOString()
        },
        {
          id: "notif-ngo-4",
          title: "Collaboration Notice: Dataset Shared",
          description: "Kano Health Board has shared a food insecurity trend dataset with your analyst circle.",
          category: "Collaboration",
          priority: "Informational",
          read: false,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 110000000).toISOString()
        },
        {
          id: "notif-ngo-5",
          title: "Regional report assigned",
          description: "You have been assigned as the lead supervisor for Gwale Ward community health reports tracking.",
          category: "Collaboration",
          priority: "Medium",
          read: true,
          timeLabel: "Last Week",
          createdAt: new Date(Date.now() - 580000000).toISOString()
        }
      );
    } else if (role === 'govt_analyst') {
      items.push(
        {
          id: "notif-govt-1",
          title: "National Risk Updates Published",
          description: "Extreme drought model predictions for Northern Kano has been computed.",
          category: "Alerts",
          priority: "Critical",
          read: false,
          timeLabel: "Today",
          createdAt: new Date().toISOString()
        },
        {
          id: "notif-govt-2",
          title: "National Alarm Escalation Notice",
          description: "Critical: Cumulative food deficit indicators in Kano West have increased by 25% over the past month.",
          category: "Alerts",
          priority: "High",
          read: false,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 9000000).toISOString()
        },
        {
          id: "notif-govt-3",
          title: "Dataset Validation Complete",
          description: "Ingestion of 5,420 regional census data points processed with zero fatal structure conflicts.",
          category: "Uploads",
          priority: "Informational",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 100000000).toISOString()
        },
        {
          id: "notif-govt-4",
          title: "Database Backup Cycle Verified",
          description: "Automated government data infrastructure backup finished. Recovery logs and schemas audited.",
          category: "System",
          priority: "Medium",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 140000000).toISOString()
        },
        {
          id: "notif-govt-5",
          title: "Scheduled Maintenance Notification",
          description: "Regional warning forecasting node core updates scheduled for June 15. The applet will undergo structural reindexing.",
          category: "System",
          priority: "Informational",
          read: true,
          timeLabel: "Last Week",
          createdAt: new Date(Date.now() - 610000000).toISOString()
        }
      );
    } else if (role === 'intl_agency') {
      items.push(
        {
          id: "notif-intl-1",
          title: "Regional Crisis Update Issued",
          description: "Multilateral food supply disruptions mapped at regional border checks. Food vulnerability projections updated.",
          category: "Collaboration",
          priority: "Critical",
          read: false,
          timeLabel: "Today",
          createdAt: new Date().toISOString()
        },
        {
          id: "notif-intl-2",
          title: "Vulnerability Index Impact Report",
          description: "Kano Municipal integrated poverty assessment study finalized and exported. Risk indicators classified.",
          category: "Collaboration",
          priority: "High",
          read: false,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 8000000).toISOString()
        },
        {
          id: "notif-intl-3",
          title: "New AI Forecasting Module Launched",
          description: "Release update: AI temporal forecasting capabilities enabled for NGO and multilateral agency partners.",
          category: "System",
          priority: "Informational",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 98000000).toISOString()
        },
        {
          id: "notif-intl-4",
          title: "Dataset Shared by Local Authorities",
          description: "Municipal poverty mapping spatial grids made available for multilateral strategic planning.",
          category: "Uploads",
          priority: "Informational",
          read: true,
          timeLabel: "Last Week",
          createdAt: new Date(Date.now() - 620000000).toISOString()
        }
      );
    } else {
      // Super Admin Default Alerts
      items.push(
        {
          id: "notif-adm-1",
          title: "Security Threat Blocked",
          description: "Critical: Multiple failed administration login passwords detected from IP 182.13.4.15 targeting superuser accounts.",
          category: "System",
          priority: "Critical",
          read: false,
          timeLabel: "Today",
          createdAt: new Date().toISOString()
        },
        {
          id: "notif-adm-2",
          title: "System Diagnostics Warning",
          description: "Memory heap utilization exceeded 85% safety threshold during bulk analytical reindexing sequences.",
          category: "System",
          priority: "High",
          read: false,
          timeLabel: "Today",
          createdAt: new Date(Date.now() - 3000000).toISOString()
        },
        {
          id: "notif-adm-3",
          title: "User Authorization Escalated",
          description: "Access privileges matrix updated: Contributor account clearance elevated for community healthcare node.",
          category: "Account",
          priority: "Medium",
          read: true,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 92000000).toISOString()
        },
        {
          id: "notif-adm-4",
          title: "Bulk Dataset Upload Errors Found",
          description: "Poverty metrics spreadsheet ingest failed: 28 records contain negative household parameters.",
          category: "Uploads",
          priority: "High",
          read: false,
          timeLabel: "Yesterday",
          createdAt: new Date(Date.now() - 115000000).toISOString()
        },
        {
          id: "notif-adm-5",
          title: "Version release deployed",
          description: "Revision version 2.4.1 code changes fully validated and compiled to Cloud Run environment.",
          category: "System",
          priority: "Informational",
          read: true,
          timeLabel: "Last Week",
          createdAt: new Date(Date.now() - 600000000).toISOString()
        }
      );
    }

    saveToCache(items);
  };

  // Mark all notifications as read
  const markAllAsRead = () => {
    const updated = notifications.map(notif => ({ ...notif, read: true }));
    saveToCache(updated);
  };

  // Toggle single notification read/unread
  const toggleReadStatus = (id: string) => {
    const updated = notifications.map(notif => 
      notif.id === id ? { ...notif, read: !notif.read } : notif
    );
    saveToCache(updated);
  };

  // Delete single notification
  const deleteNotification = (id: string) => {
    const updated = notifications.filter(notif => notif.id !== id);
    if (selectedNotification?.id === id) {
      setSelectedNotification(null);
    }
    saveToCache(updated);
  };

  // Trigger simulated notification
  const handleTriggerSimulatedNotification = () => {
    if (!user) return;
    
    // Choose list based on role
    const titles = [
      "New App Version 2.5 Released",
      "AI Verification Scan Complete",
      "Intervention Status: Dispatched",
      "Critical Warning Flag Elevated",
      "Security Registry Checklist Audited",
      "Analytical indices re-aligned successfully"
    ];
    const details = [
      "A new system patch has deployed, streamlining deep telemetry layers and localized offline state mechanisms.",
      "VITA automated diagnostic algorithms have cross-referenced localized GPS fields with satellite indexes successfully.",
      "Emergency aid supplies have left the central hub and are currently in transit to municipal storage centers.",
      "Localized risk metrics suggest immediate coordination is required. Emergency responders are on active standby.",
      "Security audit finished safely. Device session keys, fingerprint records, and access tokens are pristine.",
      "Geospatial poverty mapping nodes completed spatial reindexing for this administrative area."
    ];
    const categories: NotificationItem["category"][] = ["System", "AI Insights", "Interventions", "Alerts", "Account", "Reports"];
    const priorities: NotificationItem["priority"][] = ["Informational", "Medium", "High", "Critical"];

    const randomIndex = Math.floor(Math.random() * titles.length);
    const randPriority = priorities[Math.floor(Math.random() * priorities.length)];
    
    const newNotif: NotificationItem = {
      id: `sim-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: titles[randomIndex],
      description: details[randomIndex],
      category: categories[randomIndex % categories.length],
      priority: randPriority,
      read: false,
      timeLabel: "Today",
      createdAt: new Date().toISOString()
    };

    const updated = [newNotif, ...notifications];
    saveToCache(updated);
  };

  // Filters computed
  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      if (activeFilter === "All") return true;
      if (activeFilter === "Unread") return !n.read;
      if (activeFilter === "Reports") return n.category === "Reports" || n.category === "Uploads";
      if (activeFilter === "AI Insights") return n.category === "AI Insights";
      if (activeFilter === "Alerts") return n.category === "Alerts";
      if (activeFilter === "Interventions") return n.category === "Interventions" || n.category === "Collaboration";
      if (activeFilter === "Account") return n.category === "Account";
      if (activeFilter === "System") return n.category === "System";
      return true;
    });
  }, [notifications, activeFilter]);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  // Grouped by timeline categories: Today, Yesterday, Last Week
  const groupedNotifications = useMemo(() => {
    return {
      Today: filteredNotifications.filter(n => n.timeLabel === "Today"),
      Yesterday: filteredNotifications.filter(n => n.timeLabel === "Yesterday"),
      "Last Week": filteredNotifications.filter(n => n.timeLabel === "Last Week")
    };
  }, [filteredNotifications]);

  // Get color profiles for priority tags
  const getPriorityStyle = (priority: NotificationItem["priority"]) => {
    switch (priority) {
      case "Critical":
        return {
          bg: "bg-red-50 dark:bg-red-950/20",
          text: "text-red-700 dark:text-red-400",
          border: "border-red-200 dark:border-red-900/40",
          badge: "🔴 Critical"
        };
      case "High":
        return {
          bg: "bg-orange-50 dark:bg-orange-950/20",
          text: "text-orange-700 dark:text-orange-400",
          border: "border-orange-200 dark:border-orange-900/40",
          badge: "🟠 High"
        };
      case "Medium":
        return {
          bg: "bg-amber-50 dark:bg-amber-950/20",
          text: "text-amber-700 dark:text-amber-400",
          border: "border-amber-200 dark:border-amber-900/40",
          badge: "🟡 Medium"
        };
      case "Informational":
      default:
        return {
          bg: "bg-emerald-50 dark:bg-emerald-950/20",
          text: "text-emerald-700 dark:text-emerald-400",
          border: "border-emerald-200 dark:border-emerald-900/40",
          badge: "🟢 Informational"
        };
    }
  };

  // Header tabs array
  const filterTabs = [
    { id: "All", label: "All" },
    { id: "Unread", label: `Unread (${unreadCount})` },
    { id: "Reports", label: "Reports & Uploads" },
    { id: "AI Insights", label: "AI Insights" },
    { id: "Alerts", label: "Alerts" },
    { id: "Interventions", label: "Interventions" },
    { id: "Account", label: "Account" },
    { id: "System", label: "System" }
  ];

  return (
    <div className="w-full flex flex-col space-y-6 animate-fade-in" id="notifications-center-view">
      
      {/* 1. COMPACT PAGE TITLE HEADER BANNER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-gray-150 dark:border-gray-800 pb-4 gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400">
              <Bell className="h-5 w-5 animate-pulse" />
            </span>
            <h2 className="text-xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
              Notifications & Update Hub
            </h2>
          </div>
          <p className="text-xs text-gray-450 mt-1.5 font-sans leading-relaxed">
            Real-time update logs across system processes, AI validations, and intervention milestones customized for your <span className="font-semibold text-orange-655 font-mono">{activeRoleName}</span> role.
          </p>
        </div>

        {/* UTILITY BUTTON TRIGGERS */}
        <div className="flex items-center space-x-2.5 self-start md:self-auto shrink-0">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center space-x-1 px-3 py-2 bg-slate-900 text-white dark:bg-gray-800 hover:bg-slate-800 rounded-lg text-xs font-bold shadow-xs cursor-pointer transition select-none"
              title="Mark all unread items as read ready"
            >
              <Check className="h-4 w-4" />
              <span>Mark All Read</span>
            </button>
          )}

          <button
            onClick={initDefaultNotifications}
            className="p-2 border border-gray-250 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-300 rounded-lg transition"
            title="Reset to default context notifications state"
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </button>
        </div>
      </div>

      {/* 2. CAPSULE TABS BAR FILTERS */}
      <div className="flex items-center w-full overflow-x-auto pb-1 style-scroll-none gap-1.5 select-none" style={{ scrollbarWidth: "none" }}>
        {filterTabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3.5 py-1.5 text-[11px] font-bold tracking-tight rounded-full transition-all duration-150 whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-orange-600 text-white shadow-xs"
                  : "bg-white border border-gray-150 dark:border-gray-850 text-gray-600 hover:text-gray-900 dark:bg-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. CORE NOTIFICATIONS BODY WORKSPACE */}
      {filteredNotifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-855 rounded-2xl text-center">
          <Bell className="h-10 w-10 text-gray-300 dark:text-gray-700 mb-3 animate-bounce" />
          <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">
            No updates in this filter
          </h4>
          <p className="text-xs text-gray-450 mt-1 max-w-[280px] leading-relaxed font-sans">
            There are no unresolved updates corresponding to the "{activeFilter}" filter category. Please select another filter or reset the notifications list using the reset button above.
          </p>
        </div>
      ) : (
        <div className="flex flex-col space-y-6">
          {(["Today", "Yesterday", "Last Week"] as const).map((timeline) => {
            const list = groupedNotifications[timeline];
            if (list.length === 0) return null;

            return (
              <div key={timeline} className="space-y-3">
                {/* Timeline Header label */}
                <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850/50 pb-1.5">
                  <Calendar className="h-3.5 w-3.5 text-gray-400" />
                  <h3 className="text-[10px] font-bold uppercase text-gray-400 dark:text-gray-505 tracking-widest font-mono">
                    {timeline}
                  </h3>
                  <span className="text-[9px] bg-gray-100 dark:bg-gray-850/60 text-gray-500 font-mono px-2 py-0.5 rounded-full font-bold">
                    {list.length} {list.length === 1 ? "Update" : "Updates"}
                  </span>
                </div>

                {/* Grid Lists for timelines */}
                <div className="grid grid-cols-1 gap-2.5">
                  {list.map((item) => {
                    const prof = getPriorityStyle(item.priority);
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedNotification(item)}
                        className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer text-left relative overflow-hidden group hover:shadow-xs ${
                          item.read 
                            ? "bg-white dark:bg-gray-900 border-gray-150 dark:border-gray-850 hover:border-gray-350 dark:hover:border-gray-700" 
                            : "bg-orange-50/15 dark:bg-orange-950/5 border-orange-100 dark:border-orange-950/25 hover:border-orange-300 hover:bg-orange-55/15"
                        }`}
                      >
                        {/* Unread Indicator Bar */}
                        {!item.read && (
                          <div className="absolute top-0 bottom-0 left-0 w-[4px] bg-orange-600" />
                        )}

                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1.5 flex-1 min-w-0">
                            {/* Tags and Metadata Row */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {/* Severity Badge */}
                              <span className={`text-[8px] font-mono px-2 py-0.5 rounded-md font-bold uppercase border ${prof.bg} ${prof.text} ${prof.border}`}>
                                {prof.badge}
                              </span>

                              {/* Category Badge */}
                              <span className="text-[8px] font-mono px-2 py-0.5 bg-gray-105 text-gray-500 dark:bg-gray-850 dark:text-gray-400 border border-transparent rounded-md font-bold uppercase">
                                {item.category}
                              </span>

                              {/* Unread circle badge */}
                              {!item.read && (
                                <span className="text-[8px] font-mono font-black text-orange-600 bg-orange-100 dark:bg-orange-950/40 px-1.5 py-0.5 rounded mr-1">
                                  NEW
                                </span>
                              )}
                            </div>

                            {/* Title */}
                            <h4 className={`text-xs font-bold leading-tight truncate ${
                              item.read ? "text-gray-850 dark:text-gray-200" : "text-gray-950 dark:text-white"
                            }`}>
                              {item.title}
                            </h4>

                            {/* Brief Body snippet */}
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed font-sans line-clamp-2 max-w-full">
                              {item.description}
                            </p>
                          </div>

                          {/* Controls column */}
                          <div className="flex items-center space-x-1 shrink-0 select-none">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleReadStatus(item.id);
                              }}
                              className={`p-1.5 rounded-lg border transition ${
                                item.read
                                  ? "bg-gray-50 hover:bg-gray-100 border-gray-200 dark:bg-gray-850 dark:border-gray-800 text-gray-400 hover:text-gray-600"
                                  : "bg-orange-100/50 hover:bg-orange-100 border-orange-100 dark:bg-orange-950/30 dark:border-orange-900/35 text-orange-700 dark:text-orange-430"
                              }`}
                              title={item.read ? "Mark as unread" : "Mark as read"}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNotification(item.id);
                              }}
                              className="p-1.5 rounded-lg bg-gray-50 hover:bg-red-50 hover:border-red-150 text-gray-400 hover:text-red-500 border border-gray-200 dark:bg-gray-850 dark:border-gray-800 dark:hover:bg-red-950/20 dark:hover:border-red-900/40 transition"
                              title="Delete notification log entry"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. DETAIL READING MODAL MODAL */}
      {selectedNotification && (() => {
        const prof = getPriorityStyle(selectedNotification.priority);
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-55 animate-fade-in pointer-events-auto">
            <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl relative">
              <div className="flex items-start justify-between">
                <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${prof.bg} ${prof.text} ${prof.border}`}>
                  {prof.badge}
                </span>
                
                <button
                  onClick={() => setSelectedNotification(null)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-105 hover:dark:bg-gray-800 transition cursor-pointer"
                  title="Close display details"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-[9px] font-mono text-gray-405 font-semibold uppercase flex items-center gap-1.5 leading-none">
                  <span>Category: {selectedNotification.category}</span>
                  <span>•</span>
                  <span>Timeline: {selectedNotification.timeLabel}</span>
                </div>
                
                <h3 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tight leading-snug">
                  {selectedNotification.title}
                </h3>
                
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed font-sans pt-1">
                  {selectedNotification.description}
                </p>
              </div>

              {/* Action response */}
              <div className="border-t border-gray-100 dark:border-gray-850 pt-3.5 flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    toggleReadStatus(selectedNotification.id);
                    setSelectedNotification(prev => prev ? { ...prev, read: !prev.read } : null);
                  }}
                  className="px-3.5 py-1.5 border border-gray-200 dark:border-gray-800 hover:bg-gray-50 hover:dark:bg-gray-800 text-[11px] font-bold rounded-lg transition dark:text-gray-300 cursor-pointer flex-1"
                >
                  {selectedNotification.read ? "Mark as Unread" : "Mark as Read"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    deleteNotification(selectedNotification.id);
                    setSelectedNotification(null);
                  }}
                  className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold rounded-lg transition cursor-pointer flex-1"
                >
                  Delete Record
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
