import React from "react";
import { Sun, Moon, Bell, Shield, User, AlertTriangle } from "lucide-react";
import { TabType, UserProfile } from "../types";
import VitaLogo from "./VitaLogo";

interface HeaderProps {
  user: UserProfile | null;
  darkMode: boolean;
  toggleDarkMode: () => void;
  onNavigate: (tab: TabType) => void;
  criticalAlertCount: number;
  isSideNavActive?: boolean;
  currentTab?: TabType;
}

export default function Header({ user, darkMode, toggleDarkMode, onNavigate, criticalAlertCount, isSideNavActive, currentTab }: HeaderProps) {
  
  // Read localized unread notifications from local storage if available to display a count
  const unreadNotificationsCount = React.useMemo(() => {
    if (!user) return 0;
    try {
      const cacheKey = `vitadata_notifications_${user.uid}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        return Array.isArray(parsed) ? parsed.filter((n: any) => !n.read).length : 0;
      }
    } catch (e) {
      // safe fallback
    }
    return 3; // default initial unread
  }, [user, currentTab]); // re-evaluate when tab updates in case user read notifications

  return (
    <header className="sticky top-0 z-40 flex h-[calc(4rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)] w-full items-center justify-between border-b border-gray-200 bg-white px-4 shadow-xs dark:border-gray-800 dark:bg-gray-900 transition-colors duration-200">
      {/* Brand Logo and Platform Title */}
      {!isSideNavActive ? (
        <div className="flex items-center space-x-2 cursor-pointer select-none" onClick={() => onNavigate('home')}>
          <VitaLogo showText={false} size="sm" />
          <h1 className="font-display text-lg font-bold tracking-tight text-gray-900 dark:text-white leading-none">
            VitaData
          </h1>
        </div>
      ) : (
        <div />
      )}

      {/* Emergency Warnings Ribbon Badge - aligns exactly with items list size in alerts page */}
      {criticalAlertCount > 0 && (
        <button 
          onClick={() => onNavigate('alerts')}
          className="hidden md:flex items-center space-x-2 rounded-full bg-red-50 hover:bg-red-100 border border-red-200 px-4 py-1.5 text-xs text-red-700 font-semibold animate-pulse transition dark:bg-red-950/20 dark:border-red-900/40 dark:text-red-400 font-sans"
          title="See current warnings on the emergency alerts page"
        >
          <AlertTriangle className="h-4 w-4 mr-0.5 text-red-650 dark:text-red-400" />
          <span>{criticalAlertCount} Active Alerts</span>
        </button>
      )}

      {/* Header Utilities */}
      <div className="flex items-center space-x-3">
        {/* Labeled Notifications Center Button */}
        <button
          onClick={() => onNavigate('notifications')}
          className={`flex h-9 items-center justify-center space-x-1.5 px-3 rounded-lg border transition cursor-pointer select-none ${
            currentTab === 'notifications'
              ? 'border-orange-500 bg-orange-600 text-white dark:border-orange-600 font-bold'
              : 'border-orange-200 bg-orange-50/75 hover:bg-orange-100 text-[#EA580C] dark:border-orange-950/50 dark:bg-orange-950/20 dark:text-orange-400'
          }`}
          title="Open Notifications Center for account updates"
          id="btn-trigger-page-notif"
        >
          <Bell className="h-4 w-4 shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">Updates Hub</span>
          {unreadNotificationsCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-650 text-[9px] font-black text-white px-1 leading-none animate-pulse dark:bg-orange-500">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* Toggle Dark/Light Mode */}
        <button
          onClick={toggleDarkMode}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-900 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:text-white transition duration-200 cursor-pointer"
          title="Toggle Screen Theme"
          id="btn-toggle-theme"
        >
          {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>

        {/* Notifications Trigger Icon - routes to notifications tab */}
        <button 
          onClick={() => onNavigate('notifications')}
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-900 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:text-white transition duration-200 cursor-pointer"
          title="Account / System Updates Center"
        >
          <Bell className="h-4.5 w-4.5" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-orange-600">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75"></span>
            </span>
          )}
        </button>

        {/* User Identity pill */}
        {(() => {
          const userProfilePic = user?.uid ? localStorage.getItem(`vitadata_profile_pic_${user.uid}`) : null;
          return (
            <div 
              onClick={() => onNavigate('settings')}
              className="flex items-center space-x-2 cursor-pointer border border-gray-200 rounded-lg p-0.5 pr-2 bg-gray-50 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800 dark:hover:bg-gray-750 transition"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-md overflow-hidden bg-gray-200 text-gray-650 dark:bg-gray-700 dark:text-gray-300">
                {userProfilePic ? (
                  <img 
                    src={userProfilePic} 
                    alt="Pill Avatar" 
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : user ? (
                  <Shield className="h-4 w-4 text-orange-600" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
              <div className="hidden lg:block text-left font-sans">
                <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate max-w-28 leading-none">
                  {user ? user.name || user.email.split("@")[0] : "Guest Contributor"}
                </p>
                <p className="text-[10px] font-mono text-gray-500 uppercase leading-none mt-0.5">
                  {user ? user.role : "Offline"}
                </p>
              </div>
            </div>
          );
        })()}
      </div>
    </header>
  );
}
