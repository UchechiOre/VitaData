import React from "react";
import { Home, FileText, Camera, Bell, Upload, Settings, Shield, Map } from "lucide-react";
import { TabType, UserProfile } from "../types";
import VitaLogo from "./VitaLogo";

interface SideNavProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  activeAlertCount: number;
  user: UserProfile | null;
  t?: any;
}

export default function SideNav({ currentTab, onTabChange, activeAlertCount, user, t }: SideNavProps) {
  const isOfficerPrivileged = user && (user.role === 'admin' || user.role === 'admin_readonly' || user.role === 'analyst' || user.role === 'govt_analyst' || user.role === 'intl_agency');
  const isGovOrIntl = user && (user.role === 'govt_analyst' || user.role === 'intl_agency');
  const isLocalUser = user && (user.role === 'beneficiary' || user.role === 'contributor');

  // Define tabs dynamically based on user privilege and roles
  const items = [
    { id: 'home' as TabType, label: t?.dashboard || 'Dashboard', icon: Home, badge: 0 },
    { id: 'map' as TabType, label: 'Indicator Map', icon: Map, badge: 0 },
    { id: 'reports' as TabType, label: isLocalUser ? (t?.myReports || 'My Reports') : (t?.reports || 'Reports'), icon: FileText, badge: 0 },
    ...(!isGovOrIntl ? [{ id: 'field' as TabType, label: t?.submitReport || 'Submit Report', icon: Camera, badge: 0 }] : []),
    ...(isOfficerPrivileged ? [{ id: 'upload' as TabType, label: t?.uploadData || 'Upload Data', icon: Upload, badge: 0 }] : []),
    { id: 'alerts' as TabType, label: t?.alerts || 'Alerts', icon: Bell, badge: activeAlertCount },
    ...(user && user.role === 'admin' ? [{ id: 'admin' as TabType, label: 'Admin Portal', icon: Shield, badge: 0 }] : []),
    { id: 'settings' as TabType, label: t?.settings || 'Settings', icon: Settings, badge: 0 }
  ];

  return (
    <aside className="w-64 bg-white dark:bg-gray-950 border-r border-gray-250 dark:border-gray-850 flex-col flex shrink-0 h-screen transition-all duration-300 select-none">
      {/* Brand space */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-850 flex items-center space-x-2">
        <VitaLogo showText={false} size="sm" />
        <div>
          <h2 className="font-display font-bold text-gray-950 dark:text-gray-100 text-base leading-none">
            VitaData
          </h2>
          <span className="font-mono text-[9px] uppercase tracking-wider text-orange-600 mt-1 block">
            Socioeconomic Engine
          </span>
        </div>
      </div>

      {/* User profile capsule */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-850 bg-gray-50/50 dark:bg-gray-950/20">
        <div className="flex items-center space-x-3 p-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-black/20">
          <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-955/30 text-orange-600">
            <Shield className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-gray-900 dark:text-gray-200 truncate leading-none">
              {user ? user.name || user.email.split("@")[0] : "Guest Contributor"}
            </p>
            <span className="inline-block mt-1 font-mono text-[9px] font-bold text-orange-655 uppercase tracking-wide leading-none">
              {user ? user.role : "Offline"}
            </span>
          </div>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {items.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          
          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center justify-between w-full py-3 px-4 rounded-xl text-left transition-all duration-200 group cursor-pointer ${
                isActive 
                  ? "bg-orange-50/70 text-orange-700 dark:bg-orange-952/30 dark:text-orange-400 font-bold" 
                  : "text-gray-500 hover:text-gray-950 dark:text-gray-400 dark:hover:text-white hover:bg-gray-50/70 dark:hover:bg-gray-900/30"
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`h-5 w-5 transition-transform duration-205 group-hover:scale-105 ${
                  isActive ? "stroke-[2]" : "stroke-[1.6]"
                }`} />
                <span className="text-xs font-semibold tracking-wide">
                  {tab.label}
                </span>
              </div>
              
              {tab.badge > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-650 px-1.5 font-mono text-[9px] font-black text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Client Node context info */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-850 text-center">
        <p className="text-[9px] font-mono text-gray-400">
          VitaData Client Node v2.1.0
        </p>
      </div>
    </aside>
  );
}
