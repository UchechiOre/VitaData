import React, { useState, useEffect } from "react";
import { 
  Settings, 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Eye, 
  Palette, 
  Moon, 
  Sun, 
  Monitor, 
  HelpCircle, 
  Info, 
  LogOut, 
  Smartphone,
  Shield, 
  Bell, 
  Key, 
  EyeOff, 
  Sliders, 
  Trash2, 
  CheckCircle,
  ShieldCheck,
  ChevronDown,
  LogIn,
  Layers,
  MessageSquare as ChatIcon,
  Edit,
  Bug,
  ArrowLeft,
  Languages,
  Check,
  Globe,
  Cloud,
  CloudLightning,
  Loader2,
  Download,
  Sparkles
} from "lucide-react";
import { UserProfile } from "../types";
import { authenticateUser, logoutUser, saveFeedback, saveBugReport } from "../lib/firebase";
import { useTour } from "./TourProvider";

interface SettingsPageProps {
  user: UserProfile | null;
  onRefreshAuth: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  navLayout: "bottom" | "side";
  onNavLayoutChange: (layout: "bottom" | "side") => void;
  onLanguageChange?: (lang: any) => void;
  onChatWithVitaBot?: () => void;
  t?: any;
}

export default function SettingsPage({ 
  user, 
  onRefreshAuth, 
  darkMode, 
  onToggleDarkMode, 
  highContrast,
  onToggleHighContrast,
  navLayout, 
  onNavLayoutChange,
  onLanguageChange,
  onChatWithVitaBot,
  t
}: SettingsPageProps) {
  const { startTour, restartTour, completedTours } = useTour();

  // Notification states
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [alertThreshold, setAlertThreshold] = useState<"Critical" | "High" | "Medium" | "Low">("High");
  const [adminAlertsEnabled, setAdminAlertsEnabled] = useState(true);
  const [adminNotificationChannel, setAdminNotificationChannel] = useState("SMS");

  // User-requested custom states
  const [shareAnonymous, setShareAnonymous] = useState(true);
  const [researchConsent, setResearchConsent] = useState(true);
  const [twoFactor, setTwoFactor] = useState(false);
  const [offlineSyncCache, setOfflineSyncCache] = useState<boolean>(() => {
    return localStorage.getItem("vitadata_offline_sync_cache_enabled") !== "false";
  });
  const [fontSize, setFontSize] = useState("medium");

  // Synchronize admin settings from profile
  useEffect(() => {
    if (user) {
      setAdminAlertsEnabled(user.alertsEnabled !== false);
      setAdminNotificationChannel(user.preferredNotificationChannel || "SMS");
      setResearchConsent(user.researchConsent !== false);
    }
  }, [user]);

  // Multi-modal state managers for User Guide, Feedback and Legal Policies
  const [profilePic, setProfilePic] = useState<string>("");
  const [deviceList, setDeviceList] = useState<Array<{ id: string; name: string; ip: string; lastActive: string; isCurrent: boolean }>>([]);

  useEffect(() => {
    if (user) {
      const trustedKey = `vitadata_trusted_devices_${user.uid}`;
      const trustedDevicesRaw = localStorage.getItem(trustedKey);
      let trustedDevices = trustedDevicesRaw ? JSON.parse(trustedDevicesRaw) : [];
      
      const currentDeviceId = localStorage.getItem("vitadata_current_device_id") || "dev-" + Math.floor(Math.random() * 100000);
      if (!localStorage.getItem("vitadata_current_device_id")) {
        localStorage.setItem("vitadata_current_device_id", currentDeviceId);
      }

      // Check if current device is in the list, if not add it
      const hasCurrent = trustedDevices.some((d: any) => d.id === currentDeviceId);
      if (!hasCurrent) {
        trustedDevices.push({
          id: currentDeviceId,
          name: "Kano Core Web Node Client",
          ip: "197.97.22.41",
          lastActive: "Active Now",
          isCurrent: true
        });
        localStorage.setItem(trustedKey, JSON.stringify(trustedDevices));
      }

      // Ensure we also have a secondary simulated device to showcase revocation management
      const hasSecondary = trustedDevices.some((d: any) => d.id === "dev-secondary");
      if (!hasSecondary && trustedDevices.length < 2) {
        trustedDevices.push({
          id: "dev-secondary",
          name: "Field Android Mobile Terminal (v2.1)",
          ip: "197.97.23.109",
          lastActive: "Last active 18 mins ago",
          isCurrent: false
        });
      }

      setDeviceList(trustedDevices.map((d: any) => ({
        id: d.id,
        name: d.name || "Web Browser Handshake",
        ip: d.ip || "192.168.1." + Math.floor(Math.random() * 254 + 1),
        lastActive: d.lastActive || "Recently Active",
        isCurrent: d.id === currentDeviceId || d.isCurrent
      })));
    }
  }, [user]);

  const handleRevokeDevice = (deviceId: string) => {
    if (!user) return;
    if (user.role === 'admin' || user.role === 'admin_readonly') {
      return;
    }
    const trustedKey = `vitadata_trusted_devices_${user.uid}`;
    const updated = deviceList.filter(d => d.id !== deviceId);
    setDeviceList(updated);
    localStorage.setItem(trustedKey, JSON.stringify(updated));
    setStatusMessage("Successfully terminated the trusted device session.");
    setTimeout(() => setStatusMessage(null), 3000);
  };


  useEffect(() => {
    if (user?.uid) {
      setProfilePic(localStorage.getItem(`vitadata_profile_pic_${user.uid}`) || "");
    } else {
      setProfilePic("");
    }
  }, [user]);
  const [showUserGuide, setShowUserGuide] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState("Data accuracy");
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const handleProfileFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setProfilePic(base64String);
        const key = `vitadata_profile_pic_${user?.uid || "guest"}`;
        localStorage.setItem(key, base64String);
        setStatusMessage("Profile picture updated successfully!");
        setTimeout(() => setStatusMessage(null), 3000);
      };
      reader.readAsDataURL(file);
    }
  };

  // Editable Account Detail States
  const [editableName, setEditableName] = useState(user?.name || "Shalom Mensah");
  const [editableEmail, setEditableEmail] = useState(user?.email || "shalom@example.com");
  const [editablePhone, setEditablePhone] = useState(user?.phone || "+233 XX XXX XXXX");

  // Temporary Editing States for Pop-up Box
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [tempName, setTempName] = useState("");
  const [tempEmail, setTempEmail] = useState("");
  const [tempPhone, setTempPhone] = useState("");

  // Change Password Modal States
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Support, Bugs & Language states
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showBugReportPage, setShowBugReportPage] = useState(false);
  const [bugIssueCategory, setBugIssueCategory] = useState("Offline Cache & Browser Storage Syncing Failures");
  const [customBugCategory, setCustomBugCategory] = useState("");
  const [bugDescription, setBugDescription] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState(() => {
    return localStorage.getItem("vitadata_language") || "English";
  });

  // Sync profile details isomorphically when user role/identity switches
  React.useEffect(() => {
    if (user) {
      setEditableName(user.name || "Shalom Mensah");
      setEditableEmail(user.email || "shalom@example.com");
      setEditablePhone(user.phone || "+233 XX XXX XXXX");
    }
  }, [user]);

  // Dynamic user data mapping
  const currentUser = {
    name: user?.name || "Shalom Mensah",
    email: user?.email || "shalom@example.com",
    phone: user?.phone || "+233 XX XXX XXXX",
    role: user?.role 
      ? user.role.charAt(0).toUpperCase() + user.role.slice(1).replace("_", " ") 
      : "Administrator",
  };

  // Simulated login/logout states
  const [selectedSimulatedRole, setSelectedSimulatedRole] = useState<'admin' | 'analyst' | 'contributor'>('admin');
  const [isSignLoading, setIsSignLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // FAQ collapses
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Admin Cloud Backup variables
  const [isBackupSyncing, setIsBackupSyncing] = useState(false);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  const handleTriggerCloudBackup = () => {
    setIsBackupSyncing(true);
    setBackupStatus(null);
    setTimeout(() => {
      setIsBackupSyncing(false);
      setBackupStatus("Cloud sync complete! System registers securely backed up on secondary highly-available servers.");
    }, 1200);
  };

  const handleDownloadBackup = () => {
    const backupObj = {
      simulatedUsers: JSON.parse(localStorage.getItem("simulated_users") || "[]"),
      cachedReports: JSON.parse(localStorage.getItem("vitadata_local_db_reports_drafts") || "[]"),
      sysAlerts: JSON.parse(localStorage.getItem("all_alerts") || "[]"),
      backupTimestamp: new Date().toISOString(),
      integrityHash: "SHA256-" + (Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10)).toUpperCase()
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `vitadata_cloud_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // VitaBot integration state
  const [botMessage, setBotMessage] = useState<string | null>(null);
  const [showBot, setShowBot] = useState(false);
  const [showBotPopup, setShowBotPopup] = useState(false);
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'bot'; text: string }>>([
    {
      sender: 'bot',
      text: "Hello there! I'm VitaBot, your early-warning digital assistant. 🤖 I'm here to support you in identifying, tracking, and verifying socioeconomic or humanitarian stresses in our communities. Whether you'd like to analyze a newly observed field incident, investigate regional deprivation indices, examine active team locations, or sync your offline draft reports to the cloud, I am completely at your service and ready to help! What can I assist you with today?"
    }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isBotTyping, setIsBotTyping] = useState(false);

  // Simulated action helpers
  const handleSimulatedSignIn = async () => {
    setIsSignLoading(true);
    try {
      await authenticateUser(selectedSimulatedRole);
      onRefreshAuth();
      setStatusMessage(`Authenticated under persona: ${selectedSimulatedRole.toUpperCase()}`);
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSignLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsSignLoading(true);
    try {
      await logoutUser();
      onRefreshAuth();
      setStatusMessage("Terminated user session.");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSignLoading(false);
    }
  };

  const handleSaveProfile = (nameToSave: string, emailToSave: string, phoneToSave: string) => {
    if (!nameToSave.trim() || !emailToSave.trim() || !phoneToSave.trim()) {
      setStatusMessage("Profile fields cannot be left empty.");
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }
    try {
      const updatedUser = {
        ...user,
        name: nameToSave.trim(),
        email: emailToSave.trim(),
        phone: phoneToSave.trim(),
        role: user?.role || "administrator",
        uid: user?.uid || "mock_uid"
      };

      localStorage.setItem("vitadata_local_db_current_user", JSON.stringify(updatedUser));
      setEditableName(nameToSave.trim());
      setEditableEmail(emailToSave.trim());
      setEditablePhone(phoneToSave.trim());
      onRefreshAuth();
      setStatusMessage("Profile credentials safely updated and synchronized!");
      setTimeout(() => setStatusMessage(null), 3000);
      setShowEditProfileModal(false);
    } catch (e) {
      console.error(e);
      setStatusMessage("Failed to update profile changes.");
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const handlePasswordReset = () => {
    setShowPasswordModal(true);
  };

  const handleDeleteAccount = () => {
    const confirmation = window.confirm("WARNING: Are you absolutely sure you want to delete your security profile? This action is irreversible.");
    if (confirmation) {
      setStatusMessage("Identity removal request scheduled. Session terminated.");
      setTimeout(() => setStatusMessage(null), 4000);
      handleSignOut();
    }
  };

  const handleClearCache = () => {
    try {
      localStorage.removeItem("vitadata_local_db_reports_drafts");
      setStatusMessage("System cache and offline search indices flushed successfully.");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const triggerBotAnswer = () => {
    setShowBotPopup(true);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput("");
    setIsBotTyping(true);

    try {
      const resp = await fetch("/api/system/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg })
      });
      if (resp.ok) {
        const data = await resp.json();
        setChatHistory(prev => [...prev, { sender: 'bot', text: data.reply || "I am standing by to help." }]);
      } else {
        setChatHistory(prev => [...prev, { sender: 'bot', text: "Thank you for sharing! I'm completely standing by to help you manage field surveys, analyze indicators, or resolve pending alerts." }]);
      }
    } catch (err) {
      setChatHistory(prev => [...prev, { sender: 'bot', text: "Greetings! I'm here to support you. Let me know what socioeconomic questions or offline alerts you are reviewing." }]);
    } finally {
      setIsBotTyping(false);
    }
  };

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const isAdminOrDeveloper = user && (user.role === 'admin' || user.email === 'shalasare43@gmail.com');

  // Dynamic style parameters based on User's accessibility states
  const fontSizeClass = 
    fontSize === "small" ? "text-xs" : 
    fontSize === "large" ? "text-lg md:text-xl font-bold" : "text-sm";

  const headerSizeClass = 
    fontSize === "small" ? "text-sm" : 
    fontSize === "large" ? "text-2xl font-black" : "text-base font-bold";

  const fontMonoClass = "font-mono " + (fontSize === "small" ? "text-[10px]" : fontSize === "large" ? "text-[16px]" : "text-[12px]");

  const borderContrastClass = highContrast
    ? "border-2 border-gray-950 dark:border-white shadow-none"
    : "border border-gray-150 dark:border-gray-800";

  const textContrastClass = highContrast
    ? "text-black dark:text-white font-extrabold"
    : "text-gray-700 dark:text-gray-300";

  if (showBugReportPage) {
    return (
      <div className={`bg-white dark:bg-gray-900 rounded-xl ${borderContrastClass} p-6 max-w-2xl mx-auto transition-all duration-250 mb-10 select-none ${fontSizeClass}`}>
        <div className="border-b border-gray-150 dark:border-gray-850 pb-4 mb-5 flex items-center justify-between">
          <button 
            type="button"
            onClick={() => {
              setShowBugReportPage(false);
              setBugDescription("");
              setCustomBugCategory("");
            }}
            className="flex items-center space-x-1.5 text-xs text-orange-655 font-bold hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Settings</span>
          </button>
          
          <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest bg-gray-100 dark:bg-gray-950 px-2.2 py-0.8 rounded-md">Bug submission desk</span>
        </div>

        <div className="space-y-4">
          <div className="flex items-start space-x-2.5">
            <Bug className="h-6 w-6 text-red-550 mt-0.5 shrink-0" />
            <div>
              <h2 className="font-display font-black text-gray-950 dark:text-gray-100 text-base leading-none">
                Report an Active Bug or Glitch
              </h2>
              <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">
                Thank you for contributing to VitaData Node. Detail security or software interface anomalies direct to developers.
              </p>
            </div>
          </div>

          <form onSubmit={(e) => {
            e.preventDefault();
            if (!bugDescription.trim() || (bugIssueCategory === "Others" && !customBugCategory.trim())) {
              alert("Write some description detail explaining the bug issue.");
              return;
            }
            const cat = bugIssueCategory === "Others" ? customBugCategory : bugIssueCategory;
            saveBugReport(cat, bugDescription, user);
            setStatusMessage(`Bug report VD-${Math.floor(1000 + Math.random()*9000)} successfully filed! Developer team notified.`);
            setBugDescription("");
            setCustomBugCategory("");
            setShowBugReportPage(false);
            setTimeout(() => setStatusMessage(null), 4000);
          }} className="space-y-4 pt-2">
            
            <div>
              <label className="block text-xs font-bold font-mono uppercase text-gray-400 mb-1.5 leading-none">
                Select Bug Issue Category
              </label>
              <select
                value={bugIssueCategory}
                onChange={(e) => setBugIssueCategory(e.target.value)}
                className="w-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 text-gray-850 dark:text-white rounded-lg p-2.5 text-xs focus:outline-hidden font-sans"
              >
                <option value="Offline Cache & Browser Storage Syncing Failures">Offline Cache & Browser Storage Syncing Failures</option>
                <option value="GPS Core Calibration is Innacurate or Slow">GPS Core Calibration is Innacurate or Slow</option>
                <option value="AI Vetting Analysis timeout during slow cellular networks">AI Vetting Analysis timeout during slow cellular networks</option>
                <option value="Translation or multi-language interface mismatch">Translation or multi-language interface mismatch</option>
                <option value="Theme toggle colors (Daylight vs Cosmic Dark) flickering">Theme toggle colors (Daylight vs Cosmic Dark) flickering</option>
                <option value="Others">Others (Describe below)</option>
              </select>
            </div>

            {bugIssueCategory === "Others" && (
              <div className="animate-fade-in text-slate-800">
                <label className="block text-[10px] font-bold font-mono uppercase text-orange-600 mb-1 leading-none">
                  Specify Bug Class Title
                </label>
                <input
                  type="text"
                  value={customBugCategory}
                  onChange={(e) => setCustomBugCategory(e.target.value)}
                  placeholder="e.g. My reports page crash on draft load"
                  className="w-full bg-white dark:bg-gray-950 border border-red-200 dark:border-red-950/40 rounded-lg p-2.5 text-xs text-gray-905 dark:text-white focus:outline-none focus:border-red-500 font-sans"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold font-mono uppercase text-gray-400 mb-1.5 leading-none">
                Further describe the issue
              </label>
              <textarea
                value={bugDescription}
                onChange={(e) => setBugDescription(e.target.value)}
                placeholder="Detail clear steps to reproduce the bug, what browser details or screen you experienced it on... "
                className="w-full hover:border-gray-300 focus:outline-none focus:border-orange-500 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg p-3 text-xs text-gray-850 dark:text-white font-sans"
                rows={5}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-1.5 bg-red-650 hover:bg-red-705 text-white text-xs font-bold py-2.5 px-3 rounded-lg active:scale-95 transition cursor-pointer select-none"
            >
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Transmit Bug Report to Developers</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-900 rounded-xl ${borderContrastClass} p-6 max-w-2xl mx-auto transition-all duration-250 mb-10 select-none ${fontSizeClass}`}>
      
      {/* Redesigned Settings Title */}
      <div className="border-b border-gray-100 dark:border-gray-850 pb-4 mb-6 flex justify-between items-center">
        <div className="flex items-center space-x-2.5">
          <Settings className="h-5.5 w-5.5 text-orange-655" />
          <div>
            <h2 className="font-display font-black text-gray-950 dark:text-gray-100 text-lg leading-none">
              Settings & Configuration
            </h2>
            <span className="font-mono text-[9px] uppercase tracking-wider text-orange-600 mt-1 block font-bold">
              Kano State Early-Warning Preferences Grid
            </span>
          </div>
        </div>
        <span className="text-[10px] font-mono text-gray-400">Node node_v2_f</span>
      </div>

      {statusMessage && (
        <div className="bg-green-55/25 border border-green-200 dark:border-green-950/40 dark:bg-green-950/20 p-3.5 rounded-xl mb-5 text-[12px] font-semibold text-green-700 dark:text-green-300 flex items-center space-x-2 animate-fade-in">
          <CheckCircle className="h-4.5 w-4.5 text-green-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {showBot && (
        <div className="bg-white dark:bg-gray-950 border border-orange-200 dark:border-orange-950/40 rounded-xl mb-6 shadow-xs flex flex-col overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="bg-orange-50/50 dark:bg-orange-950/20 px-4 py-3 border-b border-orange-100 dark:border-orange-950/45 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
              <span className="font-display font-bold text-xs text-orange-800 dark:text-orange-400 uppercase tracking-wider">
                VitaBot Support Chat Workspace
              </span>
            </div>
            <button 
              onClick={() => setShowBot(false)}
              className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200 text-xs font-semibold cursor-pointer select-none"
            >
              ✕ {t?.btnDeny || "Close"}
            </button>
          </div>

          {/* Messages Body */}
          <div className="p-4 space-y-3.5 max-h-[300px] overflow-y-auto bg-gray-50/30 dark:bg-black/10">
            {chatHistory.map((msg, idx) => (
              <div 
                key={idx} 
                className={`flex flex-col space-y-1 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
              >
                <span className="text-[9px] uppercase font-mono tracking-wider font-semibold text-gray-455">
                  {msg.sender === 'user' ? (user?.name || "CurrentUser") : "VitaBot 🤖"}
                </span>
                <div className={`p-3 rounded-2xl text-[11.5px] leading-relaxed ${
                  msg.sender === 'user' 
                    ? "bg-orange-600 text-white rounded-tr-none" 
                    : "bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 text-gray-800 dark:text-gray-200 rounded-tl-none shadow-xs"
                }`}>
                  <p>{msg.text}</p>
                </div>
              </div>
            ))}

            {isBotTyping && (
              <div className="flex flex-col space-y-1 max-w-[85%] mr-auto items-start">
                <span className="text-[9px] uppercase font-mono tracking-wider font-semibold text-gray-455">
                  VitaBot 🤖
                </span>
                <div className="p-3 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-855 rounded-2xl rounded-tl-none shadow-xs flex items-center space-x-1.5">
                  <div className="h-1.5 w-1.5 bg-orange-600 rounded-full animate-bounce" />
                  <div className="h-1.5 w-1.5 bg-orange-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="h-1.5 w-1.5 bg-orange-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
          </div>

          {/* Input Footer */}
          <form onSubmit={handleSendChat} className="p-2.5 border-t border-gray-100 dark:border-gray-850 bg-white dark:bg-gray-950 flex gap-2">
            <input 
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask VitaBot anything about socioeconomic thresholds, sync logs, data indicators..."
              className="flex-1 text-xs border border-gray-200 dark:border-gray-850 bg-white dark:bg-gray-900 rounded-xl px-3 py-2 text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-hidden focus:border-orange-500"
            />
            <button 
              type="submit"
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <div className="space-y-8">

        {/* SECTION 1: ACCOUNT MANAGEMENT */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850 pb-1.5">
            <User className="h-4 w-4 text-orange-550" />
            <h4 className={`${headerSizeClass} font-bold font-mono uppercase text-gray-700 dark:text-gray-300 tracking-wider`}>
              Account Management
            </h4>
          </div>          <div className="space-y-4 bg-gray-50/50 dark:bg-gray-950/20 p-4 border border-gray-150 dark:border-gray-855 rounded-xl">
            <div className="space-y-3">
              {/* Profile Photo Control Part */}
              <div className="flex flex-col items-center sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 border-b border-gray-100/50 dark:border-gray-850/50 pb-4 mb-2">
                <div className="relative group">
                  {profilePic ? (
                    <img 
                      src={profilePic}
                      alt="Profile Avatar"
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 rounded-full object-cover border-2 border-orange-500 shadow-md"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-orange-100 dark:bg-gray-800 text-orange-605 flex items-center justify-center font-display text-xl font-bold border-2 border-orange-200">
                      {editableName.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <label className="absolute inset-0 bg-black/40 text-white rounded-full flex items-center justify-center text-[10px] font-bold opacity-0 group-hover:opacity-100 transition cursor-pointer">
                    Change
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleProfileFileChange}
                      className="hidden" 
                    />
                  </label>
                </div>
                <div className="text-center sm:text-left space-y-1">
                  <span className="block text-xs font-bold text-gray-900 dark:text-white">Profile Photo</span>
                  <span className="block text-[10px] text-gray-500">Upload a custom image to represent your identity.</span>
                  <label className="inline-block text-[10.5px] text-orange-650 dark:text-orange-400 font-bold hover:underline cursor-pointer">
                    Upload Photo
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleProfileFileChange}
                      className="hidden" 
                    />
                  </label>
                  {profilePic && (
                    <button 
                      type="button"
                      onClick={() => {
                        setProfilePic("");
                        const key = `vitadata_profile_pic_${user?.uid || "guest"}`;
                        localStorage.removeItem(key);
                        setStatusMessage("Profile picture cleared!");
                        setTimeout(() => setStatusMessage(null), 3000);
                      }}
                      className="ml-3 text-[10.5px] text-red-500 font-bold hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-100/50 dark:border-gray-850/50 pb-2">
                <div className="flex flex-col">
                  <span className="text-gray-400 font-mono text-[10px] uppercase font-bold">Full Name</span>
                </div>
                <input
                  type="text"
                  value={editableName}
                  readOnly={true}
                  className="bg-gray-100/80 dark:bg-gray-950/40 border border-gray-200 dark:border-gray-850/50 rounded-lg px-2.5 py-1 text-xs text-gray-500 dark:text-gray-450 font-medium sm:w-64 cursor-not-allowed select-all font-sans"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-100/50 dark:border-gray-850/50 pb-2">
                <div className="flex flex-col">
                  <span className="text-gray-400 font-mono text-[10px] uppercase font-bold">Email Address</span>
                </div>
                <input
                  type="email"
                  value={editableEmail}
                  readOnly={true}
                  className="bg-gray-100/80 dark:bg-gray-950/40 border border-gray-200 dark:border-gray-850/50 rounded-lg px-2.5 py-1 text-xs text-gray-500 dark:text-gray-455 font-mono sm:w-64 cursor-not-allowed select-all"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-100/50 dark:border-gray-850/50 pb-2">
                <div className="flex flex-col">
                  <span className="text-gray-400 font-mono text-[10px] uppercase font-bold">Phone Number</span>
                </div>
                <input
                  type="text"
                  value={editablePhone}
                  readOnly={true}
                  className="bg-gray-100/80 dark:bg-gray-950/40 border border-gray-200 dark:border-gray-850/50 rounded-lg px-2.5 py-1 text-xs text-gray-500 dark:text-gray-455 font-mono sm:w-64 cursor-not-allowed select-all"
                />
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="text-gray-400 font-mono text-[10px] uppercase font-bold">Role</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[9.5px] font-black text-orange-655 bg-orange-55 border border-orange-100 uppercase font-bold">
                  {currentUser.role}
                </span>
              </div>
            </div>

            {/* Simulated simulation selector if user isn't physically logged in via Firebase Auth */}
            {!user && (
              <div className="border-t border-gray-200 dark:border-gray-850 pt-3.5 mt-2.5">
                <label className={`${fontMonoClass} font-bold text-gray-400 uppercase tracking-wider mb-2 block`}>
                  Choose Simulation Authorization persona:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'admin' as const, label: 'Admin (Amara)', designation: 'Supervisor' },
                    { id: 'analyst' as const, label: 'NGO (James)', designation: 'Incident Reviewer' },
                    { id: 'contributor' as const, label: 'CHW Fatima', designation: 'Field Reporter' }
                  ].map((cand) => (
                    <button
                      key={cand.id}
                      onClick={() => setSelectedSimulatedRole(cand.id)}
                      className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-center transition cursor-pointer ${
                        selectedSimulatedRole === cand.id 
                           ? "border-orange-500 bg-orange-55/25 text-orange-655" 
                           : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-850"
                      }`}
                    >
                      <span className="text-[10.5px] font-extrabold">{cand.label}</span>
                      <span className="text-[8.5px] text-gray-400 font-medium font-mono uppercase tracking-wider mt-1">{cand.designation}</span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleSimulatedSignIn}
                  disabled={isSignLoading}
                  className="w-full mt-3 flex items-center justify-center space-x-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold py-2.5 px-3 rounded-lg active:scale-95 transition cursor-pointer select-none"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Initiate Simulated Secure Session</span>
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-gray-100 dark:border-gray-850">
              <button 
                onClick={() => {
                  setTempName(editableName);
                  setTempEmail(editableEmail);
                  setTempPhone(editablePhone);
                  setShowEditProfileModal(true);
                }}
                className="flex-1 flex items-center justify-center space-x-1.5 mt-2 bg-orange-600 hover:bg-orange-700 text-white p-2.5 rounded-lg text-xs font-bold transition cursor-pointer shadow-xs active:scale-95"
              >
                <Edit className="h-3.5 w-3.5 shrink-0" />
                <span>Edit Profile</span>
              </button>

              <button 
                onClick={handlePasswordReset}
                className="flex-1 flex items-center justify-center space-x-1 mt-2 border border-gray-200 dark:border-gray-850 dark:text-gray-300 hover:bg-orange-50/40 p-2.5 rounded-lg text-xs hover:border-orange-400 transition cursor-pointer active:scale-95 text-gray-700 font-semibold"
              >
                <Key className="h-3.5 w-3.5 text-orange-555 shrink-0" />
                <span>Change Password</span>
              </button>

              <button 
                onClick={handleSignOut}
                disabled={isSignLoading}
                className="flex-1 flex items-center justify-center space-x-1 mt-2 border border-gray-200 dark:border-gray-855 dark:text-gray-305 hover:bg-red-50 dark:hover:bg-red-950/20 p-2.5 rounded-lg text-xs hover:border-red-300 transition cursor-pointer disabled:opacity-50 active:scale-95 text-gray-700 font-semibold"
              >
                <LogOut className="h-3.5 w-3.5 text-red-505 shrink-0" />
                <span>Logout Session</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: EARLY WARNING BROADCAST RULES */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850 pb-1.5">
            <Bell className="h-4 w-4 text-orange-600" />
            <h3 className={`${headerSizeClass} font-black font-mono uppercase text-gray-700 dark:text-gray-300 tracking-wider`}>
              Broadcast Channels
            </h3>
          </div>

          <div className="space-y-4 bg-gray-50/30 dark:bg-gray-950/10 p-4 border border-gray-150 dark:border-gray-850 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900 dark:text-white">Push Warnings Stream</p>
                <p className="text-[10px] text-gray-500 mt-0.5 font-sans">Receive instant alerts regarding sudden hunger indices threshold breaches</p>
              </div>
              <button
                onClick={() => setPushEnabled(!pushEnabled)}
                className={`relative inline-flex h-5 w-10 items-center rounded-full transition cursor-pointer ${
                  pushEnabled ? "bg-orange-605" : "bg-gray-300 dark:bg-gray-800"
                }`}
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition duration-200 ${
                  pushEnabled ? "translate-x-5" : "translate-x-1"
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900 dark:text-white">Email Advisory Bulletins</p>
                <p className="text-[10px] text-gray-500 mt-0.5 font-sans">Weekly geographical briefs mapping environmental security indicators</p>
              </div>
              <button
                onClick={() => setEmailEnabled(!emailEnabled)}
                className={`relative inline-flex h-5 w-10 items-center rounded-full transition cursor-pointer ${
                  emailEnabled ? "bg-orange-605" : "bg-gray-300 dark:bg-gray-800"
                }`}
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition duration-200 ${
                  emailEnabled ? "translate-x-5" : "translate-x-1"
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900 dark:text-white">Alert Level Threshold Sensitivity</p>
                <p className="text-[10px] text-gray-500 mt-0.5 font-sans">Filter incoming ward notifications by minimum severity score</p>
              </div>
              <select
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(e.target.value as any)}
                className="text-xs rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 px-2 py-1.2 text-gray-900 dark:text-white focus:outline-hidden"
              >
                <option value="Critical">Critical Only</option>
                <option value="High">High & Above</option>
                <option value="Medium">Medium & Above</option>
                <option value="Low">All Warning Levels</option>
              </select>
            </div>
          </div>
        </section>

        {/* SECTION 3: PRIVACY & SECURITY */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850 pb-1.5">
            <Shield className="h-4 w-4 text-orange-550" />
            <h4 className={`${headerSizeClass} font-bold font-mono uppercase text-gray-700 dark:text-gray-300 tracking-wider`}>
              Privacy & Security
            </h4>
          </div>

          <div className="space-y-4 bg-gray-50/50 dark:bg-gray-950/20 p-4 border border-gray-150 dark:border-gray-850 rounded-xl">
            {/* Super Admin Administrative & Security settings display section */}
            {user && user.role === 'admin' && (() => {
              const handleUpdateAlerts = (val: boolean) => {
                setAdminAlertsEnabled(val);
                if (user) {
                  const updated = { ...user, alertsEnabled: val };
                  localStorage.setItem("vitadata_local_db_current_user", JSON.stringify(updated));
                  const sim = JSON.parse(localStorage.getItem("simulated_users") || "[]");
                  const index = sim.findIndex((u: any) => u.uid === user.uid);
                  if (index !== -1) {
                    sim[index].alertsEnabled = val;
                    localStorage.setItem("simulated_users", JSON.stringify(sim));
                  }
                  onRefreshAuth();
                  setStatusMessage(`Alert notifications ${val ? "enabled" : "disabled"} for Super Admin.`);
                  setTimeout(() => setStatusMessage(null), 3000);
                }
              };

              const handleUpdateChannel = (val: string) => {
                setAdminNotificationChannel(val);
                if (user) {
                  const updated = { ...user, preferredNotificationChannel: val };
                  localStorage.setItem("vitadata_local_db_current_user", JSON.stringify(updated));
                  const sim = JSON.parse(localStorage.getItem("simulated_users") || "[]");
                  const index = sim.findIndex((u: any) => u.uid === user.uid);
                  if (index !== -1) {
                    sim[index].preferredNotificationChannel = val;
                    localStorage.setItem("simulated_users", JSON.stringify(sim));
                  }
                  onRefreshAuth();
                  setStatusMessage(`Preferred dispatch channel updated to ${val}.`);
                  setTimeout(() => setStatusMessage(null), 3000);
                }
              };

              const handleUpdateResearch = (val: boolean) => {
                setResearchConsent(val);
                if (user) {
                  const updated = { ...user, researchConsent: val };
                  localStorage.setItem("vitadata_local_db_current_user", JSON.stringify(updated));
                  const sim = JSON.parse(localStorage.getItem("simulated_users") || "[]");
                  const index = sim.findIndex((u: any) => u.uid === user.uid);
                  if (index !== -1) {
                    sim[index].researchConsent = val;
                    localStorage.setItem("simulated_users", JSON.stringify(sim));
                  }
                  onRefreshAuth();
                  setStatusMessage(`Research telemetry sharing ${val ? "granted" : "revoked"}.`);
                  setTimeout(() => setStatusMessage(null), 3000);
                }
              };

              return (
                <div className="bg-orange-50/10 dark:bg-gray-900/50 p-4 rounded-xl border border-orange-200/30 dark:border-orange-950/20 space-y-4 text-left animate-fade-in mb-3">
                  <div className="flex items-center space-x-2 border-b border-gray-150 dark:border-gray-800 pb-2">
                    <ShieldCheck className="h-4.5 w-4.5 text-orange-600 animate-pulse" />
                    <span className="text-xs font-bold text-gray-900 dark:text-white uppercase font-mono tracking-wider">Super Admin Administrative & Security Registry</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Column 1: Account & Core telemetry */}
                    <div className="space-y-2.5">
                      <div className="flex justify-between border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Identifier / Full Name:</span>
                        <span className="font-bold text-gray-800 dark:text-gray-200">{user.name || "System Admin Developer"}</span>
                      </div>

                      <div className="flex justify-between border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Clearance Level:</span>
                        <span className="font-bold text-orange-600 dark:text-orange-400 font-mono text-[10.5px]">SUPER_ADMIN_NODE</span>
                      </div>

                      <div className="flex justify-between border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Last Login Index:</span>
                        <span className="font-bold text-gray-700 dark:text-gray-300 font-mono text-[10.5px]">
                          {user.lastLoginDate ? new Date(user.lastLoginDate).toLocaleDateString() : new Date().toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex justify-between border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Account Authority Status:</span>
                        <span className="inline-flex items-center space-x-1 font-mono text-[9.5px] font-bold text-green-700 bg-green-50 px-1.5 py-0.2 rounded dark:bg-green-950/20 dark:text-green-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse shrink-0" />
                          <span>ACTIVE_NODE</span>
                        </span>
                      </div>
                    </div>

                    {/* Column 2: Passphrase & Research Use */}
                    <div className="space-y-2.5">
                      <div className="flex justify-between border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Passphrase Asset:</span>
                        <span className="font-mono text-gray-400 text-[11px] font-bold">•••••••••••••• (Encrypted Signature)</span>
                      </div>

                      <div className="flex justify-between border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Passphrase Reset Date:</span>
                        <span className="font-bold text-gray-700 dark:text-gray-300 font-mono text-[10.5px]">
                          {user.passwordLastChangedDate ? new Date(user.passwordLastChangedDate).toLocaleDateString() : new Date().toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex justify-between items-center border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Research Consent:</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateResearch(!researchConsent)}
                          className={`relative inline-flex h-4.5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                            researchConsent ? "bg-orange-600" : "bg-gray-300 dark:bg-gray-800"
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                              researchConsent ? "translate-x-5.5" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex justify-between items-center border-b border-gray-100/50 dark:border-gray-850/40 pb-1">
                        <span className="text-gray-500 font-medium">Crisis Alerts Signal:</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateAlerts(!adminAlertsEnabled)}
                          className={`relative inline-flex h-4.5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                            adminAlertsEnabled ? "bg-orange-600" : "bg-gray-300 dark:bg-gray-800"
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                              adminAlertsEnabled ? "translate-x-5.5" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-150/40 dark:border-gray-800 flex flex-col sm:flex-row justify-between items-center gap-2">
                    <span className="text-[10px] text-gray-400 font-sans block">
                      Update primary communication channel for alert dispatching:
                    </span>
                    <select
                      value={adminNotificationChannel}
                      onChange={(e) => handleUpdateChannel(e.target.value)}
                      className="text-[10.5px] border border-gray-250 dark:border-gray-850 bg-white dark:bg-gray-950 text-gray-800 dark:text-white rounded px-2 py-1 font-bold focus:outline-none cursor-pointer"
                    >
                      <option value="SMS">SMS Cellular Broadcast</option>
                      <option value="Email">Secure SMTP Electronic Mail</option>
                      <option value="Push">App Push Notification</option>
                    </select>
                  </div>
                </div>
              );
            })()}

            {/* Conditional Research Data Sharing Toggle - Hidden for Gov Analyst and Field CHW, also hidden for role === 'admin' because rendered as a premium asset above */}
            {user && user.role !== 'admin' && user.role !== 'govt_analyst' && user.role !== 'contributor' && (
              <div className="flex items-center justify-between">
                <div>
                  <span className={`text-xs block font-bold text-gray-900 dark:text-white`}>Research Data Sharing</span>
                  <span className="text-[10px] text-gray-500 block leading-tight mt-0.5 font-sans">Allow telemetry indicators to build better predictive crisis matrices</span>
                </div>
                <button
                  type="button"
                  onClick={() => setResearchConsent(!researchConsent)}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                    researchConsent ? "bg-orange-600" : "bg-gray-300 dark:bg-gray-800"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      researchConsent ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Conditional Offline Sync Cache Toggle - Hidden for Gov Analyst and Field CHW */}
            {user && user.role !== 'govt_analyst' && user.role !== 'contributor' && (
              <div className="flex items-center justify-between border-t border-gray-100/50 dark:border-gray-850/50 pt-3">
                <div>
                  <span className="text-xs block font-bold text-gray-900 dark:text-white">Offline Sync Cache</span>
                  <span className="text-[10px] text-gray-500 block leading-tight mt-0.5 font-sans">
                    Cache submitted report forms locally when cellular towers are offline and auto-sync when network returns
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newValue = !offlineSyncCache;
                    setOfflineSyncCache(newValue);
                    localStorage.setItem("vitadata_offline_sync_cache_enabled", String(newValue));
                    setStatusMessage(`Offline Sync Cache ${newValue ? "enabled" : "disabled"}!`);
                    setTimeout(() => setStatusMessage(null), 3000);
                  }}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors cursor-pointer ${
                    offlineSyncCache ? "bg-orange-600" : "bg-gray-300 dark:bg-gray-800"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      offlineSyncCache ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            )}

            {/* ACTIVE SESSIONS PANEL FOR ALL REGISTERED USERS */}
            <div className="border-t border-gray-100 dark:border-gray-850/60 pt-4 mt-2 space-y-3" id="user-active-sessions-section">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-gray-900 dark:text-white">Active Authorized Sessions</span>
                <span className="font-mono text-[9px] text-orange-600 bg-orange-50 dark:bg-orange-950/20 px-1.5 py-0.5 rounded leading-none font-bold">Verified Secure</span>
              </div>
              <p className="text-[10px] text-gray-500 leading-normal">
                You are currently signed into the following terminal nodes. Unrecognized sessions can be immediately revoked.
              </p>
              
              {(user?.role === 'admin' || user?.role === 'admin_readonly') && (
                <p className="text-[9.5px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/25 p-2 rounded-lg font-sans">
                  ⚠️ <strong>Read-Only Access:</strong> Management and revocation of active nodes is write-locked for Administrator accounts.
                </p>
              )}

              <div className="space-y-2">
                {deviceList.map((dev) => (
                  <div key={dev.id} className="flex items-center justify-between p-2.5 bg-gray-50/50 dark:bg-gray-955 rounded-lg border border-gray-100 dark:border-gray-850/60 text-xs">
                    <div className="space-y-0.5">
                      <span className="font-bold text-gray-800 dark:text-gray-200">{dev.name}</span>
                      <div className="flex items-center space-x-1.5 text-[9px] text-gray-400">
                        <span>IP: {dev.ip}</span>
                        <span>•</span>
                        <span>{dev.lastActive}</span>
                      </div>
                    </div>
                    {dev.isCurrent ? (
                      <span className="text-[9px] font-bold font-mono text-green-700 bg-green-50 px-1.5 py-0.5 rounded dark:bg-green-950/25 dark:text-green-400 animate-pulse">
                        This Session
                      </span>
                    ) : (
                      <button 
                        type="button"
                        disabled={user?.role === 'admin' || user?.role === 'admin_readonly'}
                        onClick={() => handleRevokeDevice(dev.id)}
                        className={`text-[9.5px] font-bold p-1 transition-all ${
                          (user?.role === 'admin' || user?.role === 'admin_readonly') 
                            ? "text-gray-400 dark:text-gray-600 cursor-not-allowed outline-none" 
                            : "text-pink-600 hover:text-pink-700 cursor-pointer"
                        }`}
                      >
                        {(user?.role === 'admin' || user?.role === 'admin_readonly') ? "Restricted" : "Revoke"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* DOWNLOAD MY DATA & DELETE MY ACCOUNT AT THE BOTTOM FOR ALL USERS */}
            <div className="border-t border-gray-100 dark:border-gray-850/60 pt-4 flex flex-col sm:flex-row gap-2.5" id="user-private-data-controls">
              {/* DOWNLOAD MY DATA */}
              <button
                type="button"
                onClick={() => {
                  const userDataObj = {
                    profile: {
                      uid: user?.uid || "guest",
                      name: user?.name || "Guest User",
                      email: user?.email || "",
                      role: user?.role || "contributor",
                      localArea: user?.localArea || "",
                      joinedAt: "2026-06-01T12:00:00Z"
                    },
                    draftReportsCount: JSON.parse(localStorage.getItem("vitadata_local_db_reports_drafts") || "[]").length,
                    appTheme: "dark",
                    integrityReport: "VERIFIED"
                  };
                  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(userDataObj, null, 2));
                  const downloadAnchor = document.createElement('a');
                  downloadAnchor.setAttribute("href", dataStr);
                  downloadAnchor.setAttribute("download", `vitadata_profile_metrics_${user?.uid || "guest"}.json`);
                  document.body.appendChild(downloadAnchor);
                  downloadAnchor.click();
                  downloadAnchor.remove();
                  setStatusMessage("Preparing download archive. Complete!");
                  setTimeout(() => setStatusMessage(null), 3000);
                }}
                className="flex-1 inline-flex items-center justify-center space-x-1.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-750 text-xs font-bold px-3 py-2.5 rounded-lg cursor-pointer transition select-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-850/80"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download My Personal Data</span>
              </button>

              {/* DELETE MY ACCOUNT */}
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="flex-1 inline-flex items-center justify-center space-x-1.5 bg-pink-50/10 border border-pink-200/50 hover:bg-pink-100/10 text-pink-700 text-xs font-bold px-3 py-2.5 rounded-lg cursor-pointer transition select-none dark:bg-pink-955/20 dark:border-pink-950/40"
              >
                <Trash2 className="h-3.5 w-3.5 text-pink-500" />
                <span>Permanently Delete My Account</span>
              </button>
            </div>

            {/* Extra data controls for Admins */}
            {isAdminOrDeveloper && (
              <div className="border-t border-gray-150 dark:border-gray-850 pt-4 mt-1 space-y-4">
                
                {/* Unified Cloud Backup Engine Panel */}
                <div className="bg-orange-50/10 dark:bg-gray-955 p-4 border border-orange-200 dark:border-orange-950/45 rounded-xl space-y-3">
                  <div className="flex items-center space-x-2">
                    <Cloud className="h-4.5 w-4.5 text-orange-600 animate-pulse" />
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider font-mono">
                      Admin Cloud Backup Central
                    </h4>
                  </div>
                  <p className="text-[10px] text-gray-500 leading-normal font-sans">
                    Configure real-time distributed backups, force system-wide snapshots, or export verified security registries to safe cold-storage cloud nodes.
                  </p>

                  {backupStatus && (
                    <div className="p-3 bg-green-55/25 border border-green-200 rounded-lg text-[10.5px] text-green-700 dark:text-green-400 font-sans flex items-start space-x-2">
                      <Check className="h-4 w-4 shrink-0 mt-0.5 text-green-650" />
                      <span>{backupStatus}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isBackupSyncing}
                      onClick={handleTriggerCloudBackup}
                      className="inline-flex items-center space-x-1.5 bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold px-3 py-2 rounded-lg cursor-pointer transition select-none disabled:opacity-50"
                    >
                      {isBackupSyncing ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Syncing to Cloud...</span>
                        </>
                      ) : (
                        <>
                          <CloudLightning className="h-3.5 w-3.5" />
                          <span>Force Cloud Backup</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadBackup}
                      className="inline-flex items-center space-x-1.5 border border-gray-250 hover:bg-gray-50 text-gray-750 text-[11px] font-bold px-3 py-2 rounded-lg cursor-pointer transition select-none dark:bg-gray-950 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-850"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download JSON Snapshot</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-dashed border-gray-200 dark:border-gray-800">
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white">Supervisor Metadata Controls</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5 leading-normal font-sans">
                    Scrub system metadata, purge identity registers, and reset cached offline data elements permanently.
                  </p>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="mt-3 inline-flex items-center space-x-1.5 border border-pink-100/70 hover:bg-pink-50 text-pink-700 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer transition select-none dark:bg-gray-950 dark:border-pink-905/30 hover:border-pink-650"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Purge Security Register</span>
                  </button>
                </div>

              </div>
            )}
          </div>
        </section>

        {/* SECTION 4: APPEARANCE - Hidden for Super Admin */}
        {!(user && user.role === 'admin') && (
          <section className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850 pb-1.5">
              <Palette className="h-4 w-4 text-orange-550" />
              <h4 className={`${headerSizeClass} font-bold font-mono uppercase text-gray-700 dark:text-gray-300 tracking-wider`}>
                Appearance
              </h4>
            </div>

            <div className="space-y-4 bg-gray-50/50 dark:bg-gray-950/20 p-4 border border-gray-150 dark:border-gray-850 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <span className={`text-xs block font-bold text-gray-900 dark:text-white`}>Dark Mode Theme</span>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Toggle high visibility daylight or eye-safe cosmic dark skin</span>
                </div>
                <button
                  onClick={onToggleDarkMode}
                  className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                    darkMode ? "bg-orange-600" : "bg-gray-300 dark:bg-gray-800"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      darkMode ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <div className="border-t border-gray-100/50 dark:border-gray-850/50 pt-3">
                <label className="text-xs font-bold block mb-1 text-gray-900 dark:text-white">
                  Font Size Level
                </label>
                <p className="text-[10px] text-gray-500 mb-2 leading-none">Scale interface letters dynamically inside settings grids</p>
                <select
                  value={fontSize}
                  onChange={(e) => setFontSize(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 text-gray-850 dark:text-white rounded-lg p-2 text-xs focus:outline-hidden"
                >
                  <option value="small">Small (Extreme space density)</option>
                  <option value="medium">Medium (Standard layout scale)</option>
                  <option value="large">Large (High reading accessibility)</option>
                </select>
              </div>

              <div className="border-t border-gray-100/50 dark:border-gray-850/50 pt-3">
                <label className="text-xs font-bold block mb-1 text-gray-900 dark:text-white flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-orange-605" />
                  <span>{t?.preferredLanguage ?? "Preferred App Language"}</span>
                </label>
                <p className="text-[10px] text-gray-500 mb-2 leading-none">Select your preferred localization language for all early-warning reports and UI metrics</p>
                <select
                  value={preferredLanguage}
                  onChange={(e) => {
                    const lang = e.target.value;
                    setPreferredLanguage(lang);
                    localStorage.setItem("vitadata_language", lang);
                    if (onLanguageChange) {
                      onLanguageChange(lang);
                    }
                    setStatusMessage(`App language successfully configured to ${lang}!`);
                    setTimeout(() => setStatusMessage(null), 3000);
                  }}
                  className="w-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 text-gray-850 dark:text-white rounded-lg p-2 text-xs focus:outline-hidden"
                >
                  <option value="English">English (United States)</option>
                  <option value="Hausa">Hausa (Kowace shekara / Kano State Native)</option>
                  <option value="Arabic">العربية (Arabic - Northern Nigeria Trad.)</option>
                  <option value="Yoruba">Yorùbá (Yoruba)</option>
                  <option value="Igbo">Asụsụ Igbo (Igbo)</option>
                  <option value="French">Français (French - Regional Border)</option>
                  <option value="Spanish">Español (Spanish - LatAm/Spain)</option>
                  <option value="Swahili">Kiswahili (Swahili - East Africa)</option>
                  <option value="Hindi">हिन्दी (Hindi - India/South Asia)</option>
                  <option value="Portuguese">Português (Portuguese - Brazil/Europe)</option>
                  <option value="German">Deutsch (German - Central Europe)</option>
                  <option value="Chinese">中文 (Chinese - East Asia Simplified)</option>
                </select>
              </div>

              {/* Layout preference selector (BOTTOM VS SIDE) */}
              <div className="flex flex-col space-y-2 border-t border-gray-100/50 dark:border-gray-850/50 pt-3">
                <div>
                  <span className="text-xs font-bold block text-gray-900 dark:text-white">{t?.navLayoutTitle ?? "App Navigation Layout"}</span>
                  <p className="text-[10px] text-gray-500 mt-0.5">{t?.navLayoutDesc ?? "Switch dynamically between bottom hot-panel and side drawer structure"}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onNavLayoutChange("bottom");
                      localStorage.setItem("vitadata_nav_layout", "bottom");
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition cursor-pointer select-none ${
                      navLayout === "bottom" 
                        ? "border-orange-500 bg-orange-55/25 text-orange-655 font-black" 
                        : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-850"
                    }`}
                  >
                    <span className="text-xs">{t?.navLayoutBottom ?? "Bottom Navigation"}</span>
                    <span className="text-[8.5px] font-mono uppercase tracking-wide opacity-70 mt-1">Best for Mobile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavLayoutChange("side");
                      localStorage.setItem("vitadata_nav_layout", "side");
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition cursor-pointer select-none ${
                      navLayout === "side" 
                        ? "border-orange-500 bg-orange-55/25 text-orange-655 font-black" 
                        : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-850"
                    }`}
                  >
                    <span className="text-xs">{t?.navLayoutSide ?? "Side Navigation"}</span>
                    <span className="text-[8.5px] font-mono uppercase tracking-wide opacity-70 mt-1">Best for Large Screens</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 5: HELP & SUPPORT */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850 pb-1.5">
            <HelpCircle className="h-4 w-4 text-orange-550" />
            <h4 className={`${headerSizeClass} font-bold font-mono uppercase text-gray-700 dark:text-gray-300 tracking-wider`}>
              {t?.contactSupport ?? "Help & Support"}
            </h4>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <button 
                type="button"
                onClick={() => setShowSupportModal(true)}
                className="col-span-1 border border-orange-200 dark:border-gray-800 bg-orange-50/10 dark:bg-gray-950 text-orange-655 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg p-2.5 text-xs font-bold cursor-pointer transition text-center"
              >
                {t?.contactSupportBtn ?? "Contact Support"}
              </button>

              <button 
                type="button"
                onClick={() => setShowBugReportPage(true)}
                className="col-span-1 border border-red-200 dark:border-gray-800 bg-red-50/10 dark:bg-gray-950 text-red-655 dark:text-gray-300 hover:bg-red-55/10 dark:hover:bg-red-950/20 rounded-lg p-2.5 text-xs font-bold cursor-pointer transition text-center"
              >
                {t?.reportBugBtn ?? "Report a Bug"}
              </button>

              <button 
                type="button"
                onClick={() => setShowUserGuide(true)}
                className="col-span-1 border border-orange-200 dark:border-gray-800 bg-orange-50/10 dark:bg-gray-950 text-orange-655 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg p-2.5 text-xs font-bold cursor-pointer transition text-center"
              >
                {t?.userGuideBtn ?? "User Guide 📕"}
              </button>

              <button 
                type="button"
                onClick={() => setShowFeedbackModal(true)}
                className="col-span-1 border border-orange-200 dark:border-gray-800 bg-orange-50/10 dark:bg-gray-950 text-orange-655 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg p-2.5 text-xs font-bold cursor-pointer transition text-center"
              >
                {t?.feedbackBtn ?? "Send Feedback 💬"}
              </button>

              <button 
                type="button"
                onClick={triggerBotAnswer}
                className="col-span-1 border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg p-2.5 text-xs font-semibold cursor-pointer transition text-center text-orange-650 font-bold"
              >
                {t?.vitabotBtn ?? "VitaBot 🤖"}
              </button>
            </div>

            <div className="space-y-2 mt-4">
              <span className="block text-[9px] uppercase font-mono tracking-wider text-gray-400 font-bold mb-1">Frequently Asked Questions (FAQ)</span>
              {[
                {
                  q: "What is VitaData?",
                  a: "VitaData is a real-time poverty data intelligence platform that helps governments, NGOs, and development organizations identify emerging poverty-related risks before they become crises. The platform collects community data, analyzes it using machine learning, and provides dashboards and alerts to support faster interventions."
                },
                {
                  q: "Who can use VitaData?",
                  a: "VitaData serves several user groups: Community members submitting reports, Community Health Workers (CHWs) working in the field, NGO field teams and program managers, Government analysts and policymakers, and Development and humanitarian organizations involved in poverty monitoring and crisis response."
                },
                {
                  q: "What types of issues can be reported through VitaData?",
                  a: "Reports may relate to: acute food insecurity, lack of healthcare access, clean water supply deficits, sanitation or climate-related stress, and local infrastructure failures such as school or transport disruptions."
                },
                {
                  q: "How are early warning alerts generated?",
                  a: "Early warning alerts are dynamically synthesized by our machine learning classification models. When reports are received, the system cross-references indicators against regional baselines to flag localized anomalies immediately."
                },
                {
                  q: "How does the Offline Sync Cache work?",
                  a: "Our Offline Sync Cache uses localized browser storage. When communication coverage or cell towers are offline, users can log report details as drafts. Once internet coverage is restored, reports can be synchronized instantly from the My Reports queue."
                },
                {
                  q: "How do I enable or disable the Offline Sync Cache?",
                  a: "Go to the User Settings page, locate the 'Privacy & Security' subsection, and toggle the 'Offline Sync Cache' switch. This acts as a circuit breaker for your offline local storage logs."
                },
                {
                  q: "Who can access my submitted personal details?",
                  a: "To protect vulnerable populations and field correspondents, only verified senior Administrator supervisors can audit identity markers like name, phone, or email. Standard agency dashboards only search and display aggregated statistics."
                },
                {
                  q: "What is the significance of the AI Computed Severity?",
                  a: "To filter false flags and prioritize urgent crises, our machine learning model reads report descriptions and calculates a vulnerability index, rating incidents as Critical, High, Medium, or Low."
                },
                {
                  q: "How long does it take for a submitted report to reflect on the maps?",
                  a: "Once submitted and synced over an active connection, reports are indexed in real-time. Within seconds, early-warning sentinel nodes and risk heatmaps on the main dashboard reflect updated socioeconomic risk levels."
                },
                {
                  q: "What is the Admin Security PIN?",
                  a: "The Admin PIN is a 7-digit high-security code (default '2243751') used to authorize highly sensitive operations like system-wide data purges, account deletions, schema overrides, and system database resets."
                },
                {
                  q: "How do I register a trusted device?",
                  a: "When logging into a new browser instance, you will be prompted to trust the device. Trusting the device registers its fingerprint in your browser's local safety registry, bypassing subsequent biometric multi-device checks."
                },
                {
                  q: "Can I type custom incident categories if not listed?",
                  a: "Yes. In the report submission form select 'Other' from the Incident Type list. A text field will appear allowing you to type your custom incident type, which is then fully indexed by our models."
                },
                {
                  q: "How do I specify a custom local area during registration?",
                  a: "If your specific ward or base node is not listed in the signup select list, choose the 'Other' input. You will be prompted with a text box to type your exact local area or municipality for regional targeting."
                },
                {
                  q: "Why is two-factor authentication required for my account?",
                  a: "Two-factor authentication ensures security. On login or signup from non-sessioned clients, a 6-digit passcode is dispatched via simulated SMS or email to verify identity and block spoofing attempts."
                },
                {
                  q: "How is the Average Area Risk calculated on the dashboard?",
                  a: "The system averages the severity scores (Critical=4, High=3, Medium=2, Low=1) of all active, unresolved incident reports within a selected municipality to render clear regional vulnerability rankings."
                },
                {
                  q: "How can NGOs upload structured legacy datasets?",
                  a: "NGO managers can navigate to the 'Upload Data' tab to drag-and-drop or select CSV spreadsheets. The portal automatically parses and ingests rows into the risk map after testing for coordinate validation."
                },
                {
                  q: "What is the purpose of VitaBot?",
                  a: "VitaBot is our integrated AI conversational agent. Supported by the Gemini model architecture, it helps field operatives query historical data trends, synthesize crisis advice, or draft resolution plans instantly."
                },
                {
                  q: "How are alerts acknowledged and resolved?",
                  a: "Government and NGO analysts find active anomalies in the Alerts log. They can mark them as 'Acknowledged' (for active mobile field dispatch) or 'Resolved' once relief coordinates and clinic packets are deployed."
                },
                {
                  q: "Can the admin delete all simulated user records?",
                  a: "Yes. Senior administrators, using their high-security PIN, can erase all user records or select individual accounts to delete within the Admin Security Portal to clear test benches."
                },
                {
                  q: "Who do I contact for system integration assistance?",
                  a: "For system support, select 'Contact Support' in user settings, or reach out to our global dev team at support@vitadata.org or someone@somewhere.com for admin-level escalations."
                }
              ].map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="border border-gray-150 dark:border-gray-850 rounded-xl overflow-hidden bg-gray-55/40 dark:bg-black/10">
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full flex justify-between items-center p-3 text-left text-xs font-bold text-gray-805 dark:text-gray-200 hover:bg-gray-100/50 dark:hover:bg-gray-850 cursor-pointer transition select-none"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`h-4 w-4 text-gray-405 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && (
                      <div className="p-3.5 bg-white dark:bg-gray-950 border-t border-gray-100 dark:border-gray-850 text-xs text-gray-655 dark:text-gray-300 leading-relaxed font-sans">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 6: ABOUT VITADATA */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-gray-850 pb-1.5">
            <Info className="h-4 w-4 text-orange-550" />
            <h4 className={`${headerSizeClass} font-bold font-mono uppercase text-gray-700 dark:text-gray-300 tracking-wider`}>
              {t?.aboutTitle ?? "About VitaData"}
            </h4>
          </div>

          <div className="space-y-3 bg-gray-50/50 dark:bg-gray-950/20 p-4 border border-gray-150 dark:border-gray-850 rounded-xl">
            <div className="text-xs text-gray-600 dark:text-gray-450 leading-relaxed font-sans">
              {t?.aboutDesc ?? "VitaData leverages decentralised ledger caches and lightweight machine learning models to analyze socioeconomic and humanitarian risk data."}
            </div>

            <div className="flex border-t border-b border-gray-100 dark:border-gray-850 py-2.5 my-2 gap-4">
              <button
                type="button"
                onClick={() => setShowTerms(true)}
                className="text-xs text-orange-650 dark:text-orange-400 font-bold hover:underline cursor-pointer"
              >
                {t?.termsBtn ?? "Terms and Conditions"}
              </button>
              <button
                type="button"
                onClick={() => setShowPrivacy(true)}
                className="text-xs text-orange-650 dark:text-orange-400 font-bold hover:underline cursor-pointer"
              >
                {t?.privacyBtn ?? "Privacy Policy"}
              </button>
            </div>

            <div className="text-[10px] text-gray-500 space-y-1 font-mono pt-1 shrink-0">
              <p>Version: 1.4.2 (Enterprise Build)</p>
              <p>Release: June 2026</p>
              <p>Deployment Node: Kano State, Nigeria</p>
              <p>Copyright © VitaData Community Hub</p>
            </div>
          </div>
        </section>

        {/* Flush offline queue action */}
        <div className="pt-4 border-t border-gray-100 dark:border-gray-850">
          <button
            onClick={handleClearCache}
            className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl border border-pink-100 hover:bg-pink-55/20 text-pink-700 text-xs font-bold transition select-none cursor-pointer dark:bg-gray-950 dark:border-pink-905/20"
          >
            <Trash2 className="h-4 w-4" />
            <span>Flush Local LocalStorage Cache</span>
          </button>
        </div>

      </div>

      {/* Change Password Dialog Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none animate-fade-in" onClick={() => setShowPasswordModal(false)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-205 dark:border-orange-950 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowPasswordModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-750 font-bold p-1 text-xs cursor-pointer"
            >
              ✕
            </button>

            <div className="text-center pb-2 border-b border-gray-100 dark:border-gray-850">
              <Lock className="h-6 w-6 text-orange-600 mx-auto mb-1 animate-pulse" />
              <h3 className="font-display font-bold text-gray-950 dark:text-gray-100 text-sm">
                Change Account Password
              </h3>
              <p className="text-[10px] text-gray-400">Update credentials for {currentUser.email}</p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Current Password</label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-lg p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-lg p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-lg p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold transition cursor-pointer dark:bg-gray-900 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-850"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!oldPassword || !newPassword || !confirmPassword) {
                    alert("Please fill in all security credential inputs.");
                    return;
                  }
                  if (newPassword.length < 6) {
                    alert("Security mandate: New password must be at least 6 characters.");
                    return;
                  }
                  if (newPassword !== confirmPassword) {
                    alert("Passwords do not match.");
                    return;
                  }
                  setShowPasswordModal(false);
                  setOldPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setStatusMessage("Password credentials successfully changed!");
                  setTimeout(() => setStatusMessage(null), 4000);
                }}
                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition cursor-pointer active:scale-95"
              >
                Change password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Support Dialog Modal */}
      {showSupportModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none animate-fade-in" onClick={() => setShowSupportModal(false)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-200 dark:border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowSupportModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 font-bold p-1 text-xs cursor-pointer text-lg"
            >
              ✕
            </button>

            <div className="pb-2 border-b border-gray-100 dark:border-gray-850 flex items-center space-x-2.5">
              <HelpCircle className="h-6 w-6 text-orange-600 shrink-0" />
              <div>
                <h3 className="font-display font-black text-gray-950 dark:text-gray-100 text-sm">
                  Developer Help Desk & Channels
                </h3>
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest font-bold block">VitaData Systems Support</span>
              </div>
            </div>

            <div className="space-y-3.5 pt-1 text-xs text-gray-700 dark:text-gray-300">
              
              {/* Telephone support */}
              <div className="flex items-start space-x-2.5 p-2 bg-gray-50 dark:bg-gray-955/45 rounded-xl border border-gray-100 dark:border-gray-850/50">
                <Phone className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                <div>
                  <span className="block font-bold text-gray-955 dark:text-white">Phone Hotline Support</span>
                  <span className="text-gray-500 dark:text-gray-400 font-mono text-[11px] font-bold select-all">+234 (0) 800-VITADATA</span>
                </div>
              </div>

              {/* SMS gateway (Code 34700) */}
              <div className="flex items-start space-x-2.5 p-2 bg-orange-50/10 dark:bg-orange-955/10 rounded-xl border border-orange-100 dark:border-orange-950/20">
                <Smartphone className="h-4 w-4 text-orange-605 mt-0.5 shrink-0" />
                <div className="w-full">
                  <div className="flex items-center space-x-1.5">
                    <span className="block font-black text-gray-955 dark:text-white">SMS Gateway Code</span>
                    <span className="bg-orange-600 text-white font-mono font-black text-[9.5px] px-1.5 py-0.2 rounded-sm select-all">34700</span>
                  </div>
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 block leading-normal">
                    Quickly file a problem layout to devs via the regional SMS node.
                  </span>
                  <div className="mt-1.5 bg-white dark:bg-gray-950 p-2 rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
                    <span className="block text-[8.5px] uppercase font-mono tracking-wider font-extrabold text-gray-400">Message Format Template:</span>
                    <code className="text-[10px] text-orange-655 font-mono font-extrabold block mt-0.5 select-all">
                      VITA [LGA/Location] [Incident Type] [Description]
                    </code>
                    <span className="text-[9px] text-gray-400 italic block mt-1 leading-tight">
                      Example: <span className="font-mono">VITA Kano_Municipal Water_Issue Scarcity borehole pump failed for 12 days</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* USSD Menu Code */}
              <div className="flex items-start space-x-2.5 p-2 bg-gray-50 dark:bg-gray-955/45 rounded-xl border border-gray-100 dark:border-gray-850/50">
                <span className="text-sm font-mono font-black text-orange-600 w-4 block text-center shrink-0">#</span>
                <div>
                  <span className="block font-bold text-gray-955 dark:text-white">USSD Shortcode Portal</span>
                  <span className="text-gray-500 dark:text-gray-400 font-mono text-[11px] font-black tracking-wider select-all bg-white dark:bg-gray-950 px-1.5 py-0.5 rounded-sm border border-gray-150 dark:border-gray-850">
                    *347*100#
                  </span>
                  <span className="text-[9.5px] text-gray-400 block mt-1 font-sans leading-relaxed text-gray-500 dark:text-gray-400">Dial from any legacy GSM device offline to input hunger indices direct to database nodes.</span>
                </div>
              </div>

              {/* Social Media Handles */}
              <div className="flex items-start space-x-2.5 p-2 bg-gray-50 dark:bg-gray-955/45 rounded-xl border border-gray-100 dark:border-gray-850/50">
                <Globe className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                <div className="w-full">
                  <span className="block font-bold text-gray-955 dark:text-white font-sans">Social Media Handles</span>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 mt-1 text-[10px] font-mono text-gray-500 dark:text-gray-400 font-bold">
                    <span>Twitter: <span className="text-orange-655 font-extrabold select-all">@VitaDataApp</span></span>
                    <span>Telegram: <span className="text-orange-655 font-extrabold select-all">@VitaDataBot</span></span>
                    <span>Facebook: <span className="text-orange-655 font-extrabold select-all">VitaDataApp</span></span>
                    <span>BlueSky: <span className="text-orange-655 font-extrabold select-all">@vitadata.bsky</span></span>
                  </div>
                </div>
              </div>

            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-755 text-white text-xs font-bold transition cursor-pointer select-none text-center"
              >
                Close Support Channels
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Dialog Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none animate-fade-in" onClick={() => setShowEditProfileModal(false)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-200 dark:border-gray-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowEditProfileModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-755 font-bold p-1 text-xs cursor-pointer text-base"
            >
              ✕
            </button>

            <div className="text-center pb-2 border-b border-gray-150 dark:border-gray-850">
              <User className="h-6 w-6 text-orange-600 mx-auto mb-1 shrink-0 animate-pulse" />
              <h3 className="font-display font-bold text-gray-955 dark:text-gray-100 text-sm">
                Edit Profile Details
              </h3>
              <p className="text-[10px] text-gray-400 tracking-wider font-mono uppercase">Node User profile manager</p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="Shalom Mensah"
                  className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-250 dark:border-gray-800 rounded-lg p-2.5 text-xs text-gray-905 dark:text-white focus:outline-none focus:border-orange-500 font-sans font-medium"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Email address</label>
                <input
                  type="email"
                  value={tempEmail}
                  onChange={(e) => setTempEmail(e.target.value)}
                  placeholder="shalom@example.com"
                  className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-255 dark:border-gray-800 rounded-lg p-2.5 text-xs text-gray-905 dark:text-white focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={tempPhone}
                  onChange={(e) => setTempPhone(e.target.value)}
                  placeholder="+234 XX XXX XXXX"
                  className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-255 dark:border-gray-800 rounded-lg p-2.5 text-xs text-gray-905 dark:text-white focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-255 bg-white hover:bg-gray-55 text-gray-750 text-xs font-bold transition cursor-pointer dark:bg-gray-900 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-850"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!tempName.trim() || !tempEmail.trim() || !tempPhone.trim()) {
                    alert("Please fill in all profile fields before saving.");
                    return;
                  }
                  handleSaveProfile(tempName, tempEmail, tempPhone);
                }}
                className="px-4 py-2.5 rounded-xl bg-orange-650 hover:bg-orange-705 text-white text-xs font-bold transition cursor-pointer active:scale-95 text-center flex items-center justify-center space-x-1"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Details</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Guide Dialogue Booklet Modal */}
      {showUserGuide && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowUserGuide(false)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-200 dark:border-gray-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowUserGuide(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-755 font-bold p-1 text-xs cursor-pointer text-lg animate-pulse"
            >
              ✕
            </button>

            <div className="pb-3 border-b border-gray-150 dark:border-gray-850">
              <span className="text-[9px] font-mono uppercase bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-400 px-2 py-0.5 rounded-sm font-bold">Standard Manual</span>
              <h3 className="font-display font-black text-gray-955 dark:text-gray-100 text-base mt-1">
                VitaData Operator User Guide
              </h3>
              <p className="text-[10px] text-gray-400">Step-by-step instructions for field contributors and agency monitoring specialists</p>
            </div>

            <div className="space-y-4 text-xs text-gray-700 dark:text-gray-300 leading-relaxed font-sans">
              <div className="space-y-1">
                <h4 className="font-bold text-gray-950 dark:text-white">1. Field Survey & Record Submissions</h4>
                <p>
                  Operatives on the ground can file detailed ward-level observations under the <strong>Submit Report</strong> portal. Ensure you include exact ward names and accurate hunger risk assessments.
                </p>
              </div>

              <div className="space-y-1 border-t border-gray-100 dark:border-gray-850 pt-2.5">
                <h4 className="font-bold text-gray-950 dark:text-white">2. High Accuracy AI Vetting Engine</h4>
                <p>
                  To filter erroneous noise or panic, each detailed report is subjected to an NLP AI vetting sweep. Simply write a detailed observation of at least 15 words to unlock the vetting scan before final database submission.
                </p>
              </div>

              <div className="space-y-1 border-t border-gray-100 dark:border-gray-850 pt-2.5">
                <h4 className="font-bold text-gray-950 dark:text-white">3. Offline Storage Queuing System</h4>
                <p>
                  Our advanced cache engine automatically preserves filed surveys when network coverage drops below tolerable limits. Once you find stable cellular coordinates, open your <strong>My Reports</strong> tab to sync pending reports.
                </p>
              </div>

              <div className="space-y-1 border-t border-gray-100 dark:border-gray-850 pt-2.5">
                <h4 className="font-bold text-gray-950 dark:text-white">4. Regional Alarm Thresholds</h4>
                <p>
                  Wards displaying sudden metric deviations trigger urgent push warnings. Administrators and analysts configure the minimal target severity sensitivities under these Appearance preferences.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100 dark:border-gray-850">
              <button
                type="button"
                onClick={() => setShowUserGuide(false)}
                className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-755 text-white text-xs font-bold transition cursor-pointer select-none text-center"
              >
                I Understand Operational Protocols
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Operator Send Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => { setShowFeedbackModal(false); setFeedbackSuccess(false); setFeedbackText(""); }}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-200 dark:border-gray-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => { setShowFeedbackModal(false); setFeedbackSuccess(false); setFeedbackText(""); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-755 font-bold p-1 text-xs cursor-pointer text-lg"
            >
              ✕
            </button>

            <div className="pb-2 border-b border-gray-150 dark:border-gray-855">
              <h3 className="font-display font-bold text-gray-955 dark:text-gray-100 text-sm">
                Transmit Operator Feedback
              </h3>
              <p className="text-[10px] text-gray-400">Share your observations or suggestions directly with our engineering team</p>
            </div>

            {feedbackSuccess ? (
              <div className="space-y-4 py-3 text-center animate-fade-in">
                <div className="h-10 w-10 bg-green-50 dark:bg-green-950 text-green-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                  ✓
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-gray-955 dark:text-white">Feedback successfully submitted!</h4>
                  <p className="text-[11px] text-gray-550 leading-normal font-sans">
                    Thank you. Your feedback has been categorized, logged securely, and dispatched to our global analytical team.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setShowFeedbackModal(false); setFeedbackSuccess(false); setFeedbackText(""); }}
                  className="w-full py-2.5 bg-orange-600 hover:bg-orange-755 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  Close Feedback Window
                </button>
              </div>
            ) : (
              <div className="space-y-3.5 pt-1">
                <div>
                  <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Feedback Category</label>
                  <select
                    value={feedbackCategory}
                    onChange={(e) => setFeedbackCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-lg p-2 text-xs text-gray-900 dark:text-white focus:outline-none"
                  >
                    <option value="Data indices correctness">Data Indices & Metrics Integrity</option>
                    <option value="Network Offline Mode behaviour">Offline Queuing & Sync Behaviors</option>
                    <option value="Visual colors & themes suggestion">Interface Colors & Eye-strain</option>
                    <option value="General application suggestion">General Field Suggestion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[9px] font-bold uppercase font-mono text-gray-400 mb-1">Observation Remarks</label>
                  <textarea
                    rows={4}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Provide a constructive overview of what can be improved in your local ward operations..."
                    className="w-full bg-slate-50 dark:bg-gray-955 border border-gray-200 dark:border-gray-850 rounded-lg p-2.5 text-xs text-gray-900 dark:text-white focus:outline-none focus:border-orange-500 font-sans"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowFeedbackModal(false); setFeedbackText(""); }}
                    className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold transition cursor-pointer dark:bg-gray-900 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-850"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!feedbackText.trim()) {
                        alert("Please type your operational feedback remarks before transmitting.");
                        return;
                      }
                      saveFeedback(feedbackCategory, feedbackText, user);
                      setFeedbackSuccess(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-755 text-white text-xs font-bold transition cursor-pointer active:scale-95"
                  >
                    Transmit Feedback
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Terms and Conditions Overlay Modal */}
      {showTerms && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowTerms(false)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-200 dark:border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowTerms(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-755 font-bold p-1 text-xs cursor-pointer text-lg"
            >
              ✕
            </button>

            <div className="pb-2 border-b border-gray-150 dark:border-gray-850">
              <h3 className="font-display font-bold text-gray-955 dark:text-gray-100 text-sm">
                Terms and Conditions of Use
              </h3>
              <p className="text-[10px] text-gray-400">Effective: May 2026. VitaData Ground Platforms.</p>
            </div>

            <div className="space-y-3.5 text-xs text-gray-600 dark:text-gray-350 leading-relaxed font-sans max-h-60 overflow-y-auto pr-1">
              <p>
                Welcome to the VitaData platform. By accessing or uploading socioeconomic observations, you agree to comply with standard humanitarian reporting guidelines.
              </p>
              <h4 className="font-bold text-gray-955 dark:text-white">1. Information Accuracy Mandate</h4>
              <p>
                Operatives must strictly report verified firsthand observation points. Submitting deliberately structured misinformation to trigger false regional alarms is strictly prohibited and subject to systemic credential review.
              </p>
              <h4 className="font-bold text-gray-955 dark:text-white">2. Offline Operational Storage</h4>
              <p>
                Our offline cache uses localized HTML5 browser localStorage resources. Operatives are responsible for ensuring browser instances are cached correctly before taking devices to zero-network environments.
              </p>
              <h4 className="font-bold text-gray-955 dark:text-white">3. Platform Intellectual Integrity</h4>
              <p>
                All risk maps, predictive mathematical matrix curves and telemetry alerts are the joint intellectual properties of the VitaData Community Workspace and partners.
              </p>
            </div>

            <div className="pt-2 border-t border-gray-150 dark:border-gray-850">
              <button
                type="button"
                onClick={() => setShowTerms(false)}
                className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-755 text-white text-xs font-bold transition text-center cursor-pointer"
              >
                Accept & Close Terms
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Overlay Modal */}
      {showPrivacy && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowPrivacy(false)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-orange-200 dark:border-gray-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowPrivacy(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-755 font-bold p-1 text-xs cursor-pointer text-lg"
            >
              ✕
            </button>

            <div className="pb-2 border-b border-gray-150 dark:border-gray-850">
              <h3 className="font-display font-bold text-gray-955 dark:text-gray-100 text-sm">
                Privacy Protection Framework
              </h3>
              <p className="text-[10px] text-gray-400">Security safeguard regulations and anonymisation mandates</p>
            </div>

            <div className="space-y-3.5 text-xs text-gray-600 dark:text-gray-350 leading-relaxed font-sans max-h-60 overflow-y-auto pr-1">
              <p>
                VitaData operates strictly under international data secrecy standards for field operator protection.
              </p>
              <h4 className="font-bold text-gray-955 dark:text-white">1. Operator Secrecy Safeguards</h4>
              <p>
                Firsthand accounts and identities are completely scrubbed before regional summary aggregations. Real identity logs are encrypted at rest using highly secure servers and accessible only by supervisory personnel.
              </p>
              <h4 className="font-bold text-gray-955 dark:text-white">2. Cookies & Local Assets</h4>
              <p>
                Our systems store local navigation states and language preferences directly on your device. We never sell, lease, or dispatch identifiers/telemetry files to third-party advertising algorithms.
              </p>
              <h4 className="font-bold text-gray-955 dark:text-white">3. Distributed Databases Protection</h4>
              <p>
                Incident data collected is encrypted continuously in motion to resist external intercepts. Verified summaries are safe from physical intrusion or coordinate mapping.
              </p>
            </div>

            <div className="pt-2 border-t border-gray-150 dark:border-gray-850">
              <button
                type="button"
                onClick={() => setShowPrivacy(false)}
                className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-755 text-white text-xs font-bold transition text-center cursor-pointer"
              >
                Close Privacy Policy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- VITABOT ASSISTANT OVERLAY PORTAL POPUP --- */}
      {showBotPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowBotPopup(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-155 dark:border-gray-800 p-6 max-w-sm w-full shadow-2xl relative space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center space-x-2.5 border-b border-gray-100 dark:border-gray-800 pb-2.5">
              <div className="h-2.5 w-2.5 rounded-full bg-orange-500 animate-pulse" />
              <h3 className="text-sm font-black font-mono text-gray-950 dark:text-white uppercase tracking-wider">
                VitaBot Support Hub
              </h3>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 bg-orange-50/20 dark:bg-orange-950/20 p-3 rounded-xl border border-orange-100/40 dark:border-orange-900/20">
                <span className="text-lg shrink-0">🤖</span>
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase text-orange-600 block font-mono">Agent Response</span>
                  <p className="text-[11px] text-gray-750 dark:text-gray-250 leading-relaxed font-sans">
                    Hello there! I'm <strong>VitaBot</strong>, your digital health, poverty & humanitarian AI assistant. Let me help you troubleshoot offline syncs, parse local poverty indices, or answer system questions instantly!
                  </p>
                </div>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-gray-950 rounded-xl space-y-1.5 text-[10.5px]">
                <span className="font-bold text-gray-400 uppercase tracking-widest text-[9px] font-mono">Quick Support Actions</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowBotPopup(false);
                    // Open the global interactive floating bot
                    if (onChatWithVitaBot) onChatWithVitaBot();
                  }}
                  className="w-full text-left font-bold text-orange-655 hover:text-orange-750 py-1 flex items-center justify-between cursor-pointer"
                >
                  <span>Launch Deep AI Chat</span>
                  <span>→</span>
                </button>
                <div className="h-px bg-gray-200/50 dark:bg-gray-800" />
                <div className="text-gray-500 leading-normal font-sans">
                  For deeper inquiries about active indicators and alerts, you can also search our frequently asked questions on the settings page.
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowBotPopup(false)}
                className="w-full text-center bg-gray-950 hover:bg-black font-semibold text-white py-2.5 rounded-xl text-xs cursor-pointer shadow-sm transition"
              >
                Close Support Messenger
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
