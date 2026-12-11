import React, { useState, useEffect } from "react";
import { 
  Users, 
  ShieldAlert, 
  Database, 
  Download, 
  Upload, 
  Trash2, 
  RotateCcw, 
  Lock, 
  Activity, 
  FileCheck, 
  Layers, 
  UserX, 
  Play, 
  ShieldCheck, 
  Cpu, 
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  FileDown
} from "lucide-react";
import { 
  getSimulatedUsers, 
  updateSimulatedUser, 
  deleteSimulatedUser, 
  getAuditLogs, 
  getCloudBackups, 
  restoreFromBackup, 
  restoreFromJsonData, 
  resetSystemDatabase,
  triggerAutoCloudBackup,
  logUserAction,
  getCurrentSessionUser,
  getFeedbacks,
  getBugReports
} from "../lib/firebase";
import { UserProfile } from "../types";

export default function AdminPortal() {
  const activeSessionUser = getCurrentSessionUser();
  const isSuperAdmin = activeSessionUser?.role === 'admin';
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [bugReports, setBugReports] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [localAreaFilter, setLocalAreaFilter] = useState("all");
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<'users' | 'logs' | 'monitoring' | 'backups' | 'support'>('users');

  // Device Trust Check Status
  const [isDeviceTrusted, setIsDeviceTrusted] = useState(false);
  const [currentDeviceId, setCurrentDeviceId] = useState("");
  const [selectedUserUids, setSelectedUserUids] = useState<string[]>([]);

  // PIN Override States
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [pendingAction, setPendingAction] = useState<{ type: string; payload: any } | null>(null);

  // User editing states
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [inspectingUser, setInspectingUser] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<UserProfile['role']>('contributor');
  const [editLocalArea, setEditLocalArea] = useState("");
  const [editIsDeactivated, setEditIsDeactivated] = useState(false);

  // Toast message states
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'refused' } | null>(null);

  // File drag & drop file state
  const [isDragging, setIsDragging] = useState(false);

  // Dynamic system metric states
  const [simulatedMetrics, setSimulatedMetrics] = useState({
    cpuLoad: 31,
    ramLoad: 58,
    dbQuota: 1.4, // MB
    linkedNodes: 18,
    uptimeS: 12040,
    syncSuccess: true
  });

  const showToast = (text: string, type: 'success' | 'refused' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadAllData = () => {
    setUsers(getSimulatedUsers());
    setLogs(getAuditLogs());
    setBackups(getCloudBackups());
    setFeedbacks(getFeedbacks());
    setBugReports(getBugReports());
  };

  useEffect(() => {
    loadAllData();
    
    // Initialize admin device trust checker
    const devId = localStorage.getItem("vitadata_current_device_id") || "dev-" + Math.floor(100000 + Math.random() * 900000);
    localStorage.setItem("vitadata_current_device_id", devId);
    setCurrentDeviceId(devId);
    
    const trustedKey = `vitadata_trusted_devices_usr-admin-1`;
    const trustedDevices = JSON.parse(localStorage.getItem(trustedKey) || "[]");
    setIsDeviceTrusted(trustedDevices.some((d: any) => d.id === devId));

    // Keep logs updated and slightly animate monitoring values
    const interval = setInterval(() => {
      setSimulatedMetrics(prev => ({
        ...prev,
        cpuLoad: Math.min(100, Math.max(10, prev.cpuLoad + (Math.floor(Math.random() * 11) - 5))),
        ramLoad: Math.min(100, Math.max(45, prev.ramLoad + (Math.floor(Math.random() * 5) - 2))),
        uptimeS: prev.uptimeS + 3,
        dbQuota: Number((1.4 + (getSimulatedUsers().length * 0.02) + (getAuditLogs().length * 0.005)).toFixed(3))
      }));
      setLogs(getAuditLogs());
      setBackups(getCloudBackups());
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleTrustDevice = () => {
    const trustedKey = `vitadata_trusted_devices_usr-admin-1`;
    const trustedDevices = JSON.parse(localStorage.getItem(trustedKey) || "[]");
    if (!trustedDevices.some((d: any) => d.id === currentDeviceId)) {
      const newDevice = {
        id: currentDeviceId,
        name: "Browser Client Host (Kano Administrative Node)",
        timestamp: new Date().toISOString()
      };
      const updated = [...trustedDevices, newDevice];
      localStorage.setItem(trustedKey, JSON.stringify(updated));
      setIsDeviceTrusted(true);
      showToast("Current browser node marked as trusted.");
      logUserAction("Trusted Device Registered", { uid: "usr-admin-1", name: "System Admin Developer", role: "admin", email: "vitadataadmin@gmail.com", createdAt: "" } as UserProfile, { deviceId: currentDeviceId, deviceName: newDevice.name });
    }
  };

  const handleRevokeDevice = () => {
    const trustedKey = `vitadata_trusted_devices_usr-admin-1`;
    const trustedDevices = JSON.parse(localStorage.getItem(trustedKey) || "[]");
    const updated = trustedDevices.filter((d: any) => d.id !== currentDeviceId);
    localStorage.setItem(trustedKey, JSON.stringify(updated));
    setIsDeviceTrusted(false);
    showToast("Browser trust revoked.", "refused");
    logUserAction("Trusted Device Trust Revoked", { uid: "usr-admin-1", name: "System Admin Developer", role: "admin", email: "vitadataadmin@gmail.com", createdAt: "" } as UserProfile, { deviceId: currentDeviceId });
  };

  // Secure PIN verifier check
  const handleTriggerSensitiveAction = (actionType: string, payload: any) => {
    setPendingAction({ type: actionType, payload });
    setPinInput("");
    setPinError("");
    setShowPinModal(true);
  };

  const verifyAdminPinAndExecute = () => {
    if (pinInput !== "2243751") {
      setPinError("Invalid PIN credentials verification. Access Denied.");
      return;
    }

    if (!pendingAction) return;

    const { type, payload } = pendingAction;
    try {
      if (type === "delete_user") {
        deleteSimulatedUser(payload.uid);
        showToast(`User ${payload.name || payload.email} removed permanently.`);
      } else if (type === "delete_selected_users") {
        selectedUserUids.forEach((uid) => deleteSimulatedUser(uid));
        showToast(`${selectedUserUids.length} selected user account records deleted permanently.`);
        setSelectedUserUids([]);
      } else if (type === "delete_all_users") {
        const allUsers = getSimulatedUsers();
        allUsers.forEach((u: any) => deleteSimulatedUser(u.uid));
        showToast("All simulated user account records deleted permanently.");
        setSelectedUserUids([]);
      } else if (type === "change_role") {
        updateSimulatedUser(payload.uid, { role: payload.newRole });
        showToast(`User role updated to ${payload.newRole}.`);
      } else if (type === "deactivate_user") {
        updateSimulatedUser(payload.uid, { isDeactivated: payload.deactivate });
        showToast(`User ${payload.deactivate ? 'deactivated' : 'reactivated'} successfully.`);
      } else if (type === "reset_db") {
        resetSystemDatabase();
        showToast("System database reset successfully to factory defaults.");
      } else if (type === "restore_backup") {
        restoreFromBackup(payload.backupId);
        showToast("System data restored successfully from backup.");
      } else if (type === "restore_json") {
        restoreFromJsonData(payload.jsonData);
        showToast("JSON database restore uploaded successfully.");
      } else if (type === "export_data") {
        triggerDataExportDownload();
        showToast("System export container ready. Starting download.");
      }

      loadAllData();
      setShowPinModal(false);
      setPendingAction(null);
    } catch (err: any) {
      showToast(err.message || "Action override failed.", 'refused');
    }
  };

  // Automated Export Data Downloader JSON
  const triggerDataExportDownload = () => {
    const exportNode = {
      exportedAt: new Date().toISOString(),
      nodesCount: users.length,
      logsCount: logs.length,
      data: {
        users,
        logs: getAuditLogs(),
        backups: getCloudBackups()
      }
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportNode, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `vitadata_secure_export_${Date.now()}.json`);
    dlAnchorElem.click();
    
    logUserAction("Central Sensitive Export Triggered", getCurrentSessionUser());
  };

  // Drag & drop configuration updates
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      readUploadedJsonBackup(file);
    }
  };

  const handleManualFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      readUploadedJsonBackup(file);
    }
  };

  const readUploadedJsonBackup = (file: File) => {
    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      showToast("Uploaded file must be a valid system backup JSON container format.", 'refused');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        // Sensitive action check
        handleTriggerSensitiveAction("restore_json", { jsonData: parsed.data || parsed });
      } catch {
        showToast("JSON schema format is corrupted. Upload parsed successfully", 'refused');
      }
    };
    reader.readAsText(file);
  };

  // Users Filters search matches
  const filteredUsers = users.filter(usr => {
    const matchQuery = 
      usr.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      usr.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usr.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usr.uid.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchRole = roleFilter === 'all' || usr.role === roleFilter;
    const matchLocalArea = localAreaFilter === 'all' || usr.localArea === localAreaFilter;
    return matchQuery && matchRole && matchLocalArea;
  });

  const filteredLogs = logs.filter(lg => {
    return lg.actionName.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
           lg.actorName.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
           lg.actorEmail.toLowerCase().includes(logSearchQuery.toLowerCase()) ||
           lg.actorRole.toLowerCase().includes(logSearchQuery.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-slate-50 text-gray-950 p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Security Badge */}
      {toastMessage && (
        <div className={`fixed top-6 right-6 z-50 flex items-center space-x-2 px-4 py-3 rounded-xl shadow-2xl border text-xs font-mono font-bold animate-slide-in ${
          toastMessage.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
            : 'bg-red-50 text-red-800 border-red-200'
        }`}>
          <div className={`h-2.5 w-2.5 rounded-full ${toastMessage.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`}></div>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Admin header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-gray-200 pb-5 space-y-3 md:space-y-0">
        <div>
          <div className="flex items-center space-x-2">
            <span className="bg-red-50 text-red-700 text-[10px] font-mono tracking-widest uppercase font-bold py-1 px-2.5 rounded-md border border-red-200">
              Auditor View Mode
            </span>
            <span className="bg-orange-50 text-orange-700 text-[10px] font-mono tracking-widest uppercase font-bold py-1 px-2.5 rounded-md border border-orange-200">
              PIN-Gate Enabled
            </span>
          </div>
          <h1 className="text-2xl font-bold font-display text-gray-950 tracking-tight mt-2 flex items-center space-x-2">
            <Lock className="h-6 w-6 text-orange-655" />
            <span>Central Node Admin Portal</span>
          </h1>
          <p className="text-xs text-gray-500 font-mono tracking-wide mt-1">
            Secure configuration panel mapped directly to active Cloud Run node engines.
          </p>
        </div>

        <div className="flex space-x-2 text-xs font-bold font-mono">
          <button
            onClick={() => handleTriggerSensitiveAction("export_data", null)}
            className="flex items-center space-x-1.5 px-3 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg transition shadow-xs cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>Export Sensitive Data</span>
          </button>
          <button
            onClick={() => handleTriggerSensitiveAction("reset_db", null)}
            className="flex items-center space-x-1.5 px-3 py-2.5 bg-red-650 hover:bg-red-700 text-white rounded-lg transition shadow-xs cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset Database Engine</span>
          </button>
        </div>
      </div>

      {/* A Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Column (3/4 width) for Sub-navigation and Active Tab Views */}
        <div className="lg:col-span-3 space-y-6">
          {/* Grid Sub-navigation */}
          <div className="flex items-center space-x-1 overflow-x-auto bg-white dark:bg-gray-900 p-1 rounded-xl border border-gray-200 dark:border-gray-800">
        {[
          { id: 'users', label: 'User Provisioning Accounts', icon: Users },
          { id: 'logs', label: 'Security Audit Logs Trail', icon: FileCheck },
          { id: 'monitoring', label: 'System Monitoring Logs', icon: Activity },
          { id: 'backups', label: 'Cloud Configuration Backups', icon: Database },
          ...(isSuperAdmin ? [{ id: 'support', label: 'Feedbacks & Bug Reports', icon: ShieldAlert }] : [])
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`admin-subtab-${tab.id}`}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                isActive 
                  ? 'bg-orange-50 dark:bg-orange-950/20 text-[#EA580C] dark:text-orange-400 font-bold shadow-xs' 
                  : 'text-gray-500 hover:text-gray-950 hover:bg-slate-50 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-850'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* --- Tab 1: Users --- */}
      {activeSubTab === 'users' && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs overflow-hidden space-y-4 p-4 md:p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-3 sm:space-y-0">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white font-sans">User Account Records</h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">Simulated database profiles registered through the authorization gateway.</p>
            </div>
            <span className="bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-200 text-[10.5px] font-mono py-1 px-2.5 rounded-lg border border-transparent dark:border-gray-700">
              Total Users: {users.length}
            </span>
          </div>

          {/* Filters shelf */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search database users by name, email, role ID, or unique key metadata..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg text-xs text-gray-900 dark:text-white focus:outline-[#EA580C]"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400 shrink-0" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg text-xs py-2 px-3 text-gray-700 dark:text-gray-300 outline-none focus:outline-[#EA580C]"
              >
                <option value="all">List All Roles</option>
                <option value="govt_analyst">Government Analysts</option>
                <option value="intl_agency">International Agencies</option>
                <option value="analyst">NGO Analysts</option>
                <option value="contributor">Field CHWs</option>
                <option value="beneficiary">Local Beneficiaries</option>
              </select>
              <select
                value={localAreaFilter}
                onChange={(e) => setLocalAreaFilter(e.target.value)}
                className="bg-slate-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-lg text-xs py-2 px-3 text-gray-700 dark:text-gray-300 outline-none focus:outline-[#EA580C]"
              >
                <option value="all">All Wards / Local Areas</option>
                {Array.from(new Set(users.map(u => u.localArea).filter(Boolean))).map(area => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk actions bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-gray-900 rounded-xl border border-gray-150 dark:border-gray-800">
            <div className="flex items-center space-x-2 text-[11px] font-medium text-gray-550 dark:text-gray-400">
              <div className="h-2 w-2 rounded-full bg-orange-500 animate-pulse"></div>
              <span>Bulk Administrative Controls</span>
              {selectedUserUids.length > 0 && (
                <span className="bg-orange-100 dark:bg-orange-955 text-orange-850 dark:text-orange-400 font-mono font-bold px-2 py-0.5 rounded border border-orange-200 dark:border-orange-900/50">
                  {selectedUserUids.length} selected
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                disabled={selectedUserUids.length === 0}
                onClick={() => handleTriggerSensitiveAction("delete_selected_users", {})}
                className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${
                  selectedUserUids.length > 0
                    ? "bg-red-50 hover:bg-red-100 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 select-none"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-400 border-gray-200 dark:border-gray-700 cursor-not-allowed select-none"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Selected ({selectedUserUids.length})</span>
              </button>
              <button
                type="button"
                disabled={users.length === 0}
                onClick={() => handleTriggerSensitiveAction("delete_all_users", {})}
                className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${
                  users.length > 0
                    ? "bg-red-600 text-white border-red-700 hover:bg-red-700 select-none"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-400 border-gray-200 dark:border-gray-700 cursor-not-allowed select-none"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete All User Accounts</span>
              </button>
            </div>
          </div>

          {/* User Table Grid */}
          <div className="overflow-x-auto border border-gray-150 dark:border-gray-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 uppercase font-mono tracking-wider border-b border-gray-150 dark:border-gray-805">
                <tr>
                  <th className="p-3.5 w-12 text-center select-none">
                    <input
                      type="checkbox"
                      checked={filteredUsers.length > 0 && filteredUsers.every(u => selectedUserUids.includes(u.uid))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const allUids = filteredUsers.map(u => u.uid);
                          const uniqueMerged = Array.from(new Set([...selectedUserUids, ...allUids]));
                          setSelectedUserUids(uniqueMerged);
                        } else {
                          const allUids = filteredUsers.map(u => u.uid);
                          setSelectedUserUids(selectedUserUids.filter(id => !allUids.includes(id)));
                        }
                      }}
                      className="rounded border-gray-305 text-orange-600 focus:ring-orange-550 h-3.5 w-3.5"
                    />
                  </th>
                  <th className="p-3.5">UserProfile Identifiers</th>
                  <th className="p-3.5">Membership Role</th>
                  <th className="p-3.5">AddressNode</th>
                  {isSuperAdmin && <th className="p-3.5">Broadcast Settings</th>}
                  <th className="p-3.5">Status Check</th>
                  <th className="p-3.5 text-right">Auditor Modifiers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={isSuperAdmin ? 7 : 6} className="p-8 text-center text-gray-550 dark:text-gray-400 font-mono">
                      No matching user records detected in database. Create custom users at auth entrypoint.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((usr) => (
                    <tr key={usr.uid} className="hover:bg-slate-50/70 dark:hover:bg-gray-850/30 transition">
                      <td className="p-3.5 w-12 text-center select-none">
                        <input
                          type="checkbox"
                          checked={selectedUserUids.includes(usr.uid)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedUserUids([...selectedUserUids, usr.uid]);
                            } else {
                              setSelectedUserUids(selectedUserUids.filter(id => id !== usr.uid));
                            }
                          }}
                          className="rounded border-gray-305 text-orange-600 focus:ring-orange-550 h-3.5 w-3.5"
                        />
                      </td>
                       <td className="p-3.5">
                        <div>
                          <div className="flex items-center">
                            <p 
                              onClick={() => setInspectingUser(usr)}
                              className="font-bold text-gray-900 dark:text-white text-sm hover:text-orange-600 hover:underline cursor-pointer transition"
                            >
                              {usr.name || 'Anonymous UserNode'}
                            </p>
                            <button
                              type="button"
                              onClick={() => setInspectingUser(usr)}
                              className="ml-2 inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-100 dark:bg-gray-805 hover:bg-orange-100/50 dark:hover:bg-orange-950/40 border border-slate-200 dark:border-gray-700 transition cursor-pointer text-slate-700 dark:text-gray-300 whitespace-nowrap"
                              title="Audit administrative and security credentials"
                            >
                              <ShieldCheck className="h-2.5 w-2.5 text-orange-600" />
                              <span>Security</span>
                            </button>
                          </div>
                          <span className="text-gray-500 dark:text-gray-400 font-mono text-[10px] block leading-relaxed">{usr.email || usr.phone}</span>
                          <span className="text-gray-400 font-mono text-[9px] block">ID: {usr.uid}</span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="inline-block bg-orange-50 dark:bg-orange-950/20 text-[#EA580C] dark:text-orange-400 font-mono text-[9.5px] uppercase font-bold py-0.5 px-2 rounded border border-orange-100 dark:border-orange-900/40">
                          {usr.role}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="text-gray-500 dark:text-gray-400 font-mono text-[11px]">
                          {usr.localArea || 'Main Central Node'}
                        </span>
                      </td>
                      {isSuperAdmin && (
                        <td className="p-3.5">
                          <div className="space-y-0.5">
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-bold font-mono ${
                              usr.alertsEnabled !== false 
                                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400' 
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                            }`}>
                              🔔 {usr.alertsEnabled !== false ? 'Enabled' : 'Muted'}
                            </span>
                            <span className="text-gray-400 font-mono text-[10px] block">
                              Channel: <strong className="text-gray-700 dark:text-gray-200">{usr.preferredNotificationChannel || 'SMS'}</strong>
                            </span>
                          </div>
                        </td>
                      )}
                      <td className="p-3.5">
                        <span className={`inline-flex items-center gap-1 font-semibold text-[10.5px] ${
                          usr.isDeactivated 
                            ? 'text-red-650 bg-red-50 border border-red-100 py-0.5 px-2 rounded-lg dark:bg-red-950/20 dark:border-red-900/40 dark:text-red-400' 
                            : 'text-emerald-700 bg-emerald-50 border border-emerald-100 py-0.5 px-2 rounded-lg dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-400'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${usr.isDeactivated ? 'bg-red-500 anim-blink' : 'bg-emerald-500'}`}></span>
                          <span>{usr.isDeactivated ? 'Deactivated' : 'Active'}</span>
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                        <select
                          value={usr.role}
                          onChange={(e) => {
                            const newRole = e.target.value as UserProfile['role'];
                            handleTriggerSensitiveAction("change_role", { uid: usr.uid, newRole });
                          }}
                          className="bg-white dark:bg-gray-950 border border-gray-250 dark:border-gray-800 py-1 px-1.5 rounded text-[11px] font-semibold text-gray-800 dark:text-gray-200 focus:outline-[#EA580C]"
                        >
                          <option value="govt_analyst">Gov Analyst</option>
                          <option value="intl_agency">Intl Agency</option>
                          <option value="analyst">NGO Analyst</option>
                          <option value="contributor">Field CHW</option>
                          <option value="beneficiary">Beneficiary</option>
                        </select>

                        <button
                          onClick={() => {
                            handleTriggerSensitiveAction("deactivate_user", { uid: usr.uid, deactivate: !usr.isDeactivated });
                          }}
                          className={`py-1 px-2.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                            usr.isDeactivated 
                              ? 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-250 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400' 
                              : 'bg-amber-50 hover:bg-amber-100 border border-amber-250 text-amber-805 dark:bg-amber-950/20 dark:border-amber-900/50 dark:text-amber-400'
                          }`}
                        >
                          {usr.isDeactivated ? 'Activate' : 'Deactivate'}
                        </button>

                        <button
                          onClick={() => handleTriggerSensitiveAction("delete_user", { uid: usr.uid, name: usr.name || usr.email })}
                          className="py-1 px-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400 transition rounded shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- Tab 2: Audit Logs (Visible to Admin ONLY) --- */}
      {activeSubTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 md:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-3 sm:space-y-0 border-b border-gray-150 pb-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">Security Audit Logs Trails</h2>
              <p className="text-[11px] text-gray-500 font-mono">Cryptographically sequential operations recorded dynamically across client workspaces.</p>
            </div>
            <span className="bg-slate-100 text-slate-800 text-[10px] font-mono py-1.5 px-3 rounded-lg border border-gray-200 flex items-center space-x-1.5 select-none">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Visible Only To Verified Admin Authorities</span>
            </span>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={logSearchQuery}
              onChange={(e) => setLogSearchQuery(e.target.value)}
              placeholder="Filter audit entries by action name, actor name, actor email address, or specific metadata payload..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-gray-200 rounded-lg text-xs focus:outline-[#EA580C]"
            />
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-gray-550 font-mono text-xs border border-dashed border-gray-200 rounded-xl bg-slate-50/50">
                No security audit logs match search characteristics inside active system storage.
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div key={log.logId} className="p-3.5 bg-slate-50 hover:bg-slate-100 border border-gray-150 rounded-xl transition flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="bg-[#1319c9]/10 text-[#1319c9] font-mono text-[10px] font-black py-0.5 px-2 rounded uppercase tracking-wide">
                        {log.actionName}
                      </span>
                      <span className="text-[9px] font-mono text-gray-400">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-700 leading-normal font-medium font-sans">
                      Actor: <span className="text-gray-900 font-bold">{log.actorName}</span> ({log.actorEmail}) — Privilege: <span className="font-mono text-[10px] text-orange-655 uppercase font-bold">{log.actorRole}</span>
                    </p>
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div className="p-1 px-2.5 bg-white border border-gray-150 rounded-md text-[9.5px] font-mono text-gray-500 overflow-x-auto max-w-2xl">
                        JSON Meta: {JSON.stringify(log.metadata)}
                      </div>
                    )}
                  </div>

                  <span className="text-[9px] font-mono text-gray-400 font-semibold select-none">
                    Log: {log.logId}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --- Tab 3: System Monitoring --- */}
      {activeSubTab === 'monitoring' && (
        <div className="space-y-6">
          {/* Key health statistics boxes */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">Client Node CPU Load</span>
              <p className="text-2xl font-bold font-mono text-gray-900">
                {simulatedMetrics.cpuLoad}%
              </p>
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    simulatedMetrics.cpuLoad > 80 ? 'bg-red-600' : simulatedMetrics.cpuLoad > 60 ? 'bg-orange-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${simulatedMetrics.cpuLoad}%` }}
                />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">Heap Node RAM Load</span>
              <p className="text-2xl font-bold font-mono text-gray-900">
                {simulatedMetrics.ramLoad}%
              </p>
              <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-sky-500 transition-all duration-1000" 
                  style={{ width: `${simulatedMetrics.ramLoad}%` }}
                />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-250 dark:border-gray-850 shadow-xs space-y-2">
              <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest font-mono font-mono">Current Storage Clout</span>
              <p className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
                {simulatedMetrics.dbQuota} MB
              </p>
              <span className="text-[9px] text-gray-400 dark:text-gray-500 font-sans block">Of 50MB Local DB Sandbox Allocation quota</span>
            </div>

            <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-850 shadow-xs space-y-2">
              <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest font-mono">Platform Uptime</span>
              <p className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
                {Math.floor(simulatedMetrics.uptimeS / 3600)}h {Math.floor((simulatedMetrics.uptimeS % 3600) / 60)}m {simulatedMetrics.uptimeS % 60}s
              </p>
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold block flex items-center space-x-1">
                <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full inline-block animate-pulse"></span>
                <span>Active Link Connection Established</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Realtime API Sync status board */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs p-5 space-y-4">
              <h3 className="text-sm font-bold text-gray-950 dark:text-white uppercase font-mono tracking-widest border-b border-gray-100 dark:border-gray-805 pb-2 flex items-center space-x-1.5">
                <Layers className="h-4.5 w-4.5 text-orange-655" />
                <span>Central Integration Channels</span>
              </h3>

              <div className="space-y-2.5 text-xs font-semibold">
                <div className="flex justify-between items-center bg-slate-50 dark:bg-gray-950 p-2.5 rounded-lg border border-transparent dark:border-gray-850">
                  <span className="text-gray-655 dark:text-gray-300">Google Cloud Platform Ingress Gateway</span>
                  <span className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 py-0.5 px-2 rounded-md font-mono text-[9px] font-bold border border-emerald-100">● STABLE</span>
                </div>
                <div className="flex justify-between items-center bg-slate-50 dark:bg-gray-950 p-2.5 rounded-lg border border-transparent dark:border-gray-850">
                  <span className="text-gray-655 dark:text-gray-300">Firebase Security Policies Engine</span>
                  <span className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 py-0.5 px-2 rounded-md font-mono text-[9px] font-bold border border-emerald-100">● COMPLIANT</span>
                </div>
                <div className="flex justify-between items-center bg-slate-50 dark:bg-gray-950 p-2.5 rounded-lg border border-transparent dark:border-gray-850">
                  <span className="text-gray-655 dark:text-gray-300">Gemini Pro AI Verification Services</span>
                  <span className="text-emerald-700 bg-emerald-50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/40 py-0.5 px-2 rounded-md font-mono text-[9px] font-bold border border-emerald-100">● DISPATCH_HEARD</span>
                </div>
                <div className="flex justify-between items-center bg-slate-50 dark:bg-gray-950 p-2.5 rounded-lg border border-transparent dark:border-gray-850">
                  <span className="text-gray-655 dark:text-gray-300">Kano Field CHW Network WebSockets</span>
                  <span className="text-sky-700 bg-sky-50 dark:bg-sky-950/20 dark:text-sky-400 dark:border-sky-900/40 py-0.5 px-2 rounded-md font-mono text-[9px] font-bold border border-sky-100">● 18 ACTIVE NODES</span>
                </div>
              </div>
            </div>

            {/* Simulated telemetry tracking console */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs p-5 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-950 dark:text-white uppercase font-mono tracking-widest border-b border-gray-100 dark:border-gray-805 pb-2 flex items-center space-x-1.5">
                  <ShieldAlert className="h-4.5 w-4.5 text-orange-655 animate-bounce" />
                  <span>Interactive Diagnostics</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-normal mt-2 font-sans">
                  Use this debugger module to run local integration sanity checks to make sure websocket endpoints are working under heavy telemetry flows.
                </p>
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => {
                    logUserAction("Diagnostics Diagnostics Check Triggered", getCurrentSessionUser());
                    showToast("System Diagnostics Check: All telemetry parameters are compliant.");
                  }}
                  className="w-full text-center bg-gray-950 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 font-semibold text-white py-2.5 rounded-xl text-xs flex justify-center items-center space-x-1.5 select-none transition"
                >
                  <Play className="h-4 w-4 text-emerald-400 stroke-[3]" />
                  <span>Execute Telemetry Diagnostic Sweep</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Tab 4: Cloud Backups & restore --- */}
      {activeSubTab === 'backups' && (
        <div className="space-y-6">
          {/* Snapshots log table */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center space-y-2 sm:space-y-0">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">Automatic Database Snapshots (Cloud Backups)</h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-sans mt-1">Every input or modification automatically triggers a real-time system state snapshot.</p>
              </div>
              <button
                onClick={() => {
                  triggerAutoCloudBackup("Manual system snapshot requested from Admin console panel");
                  loadAllData();
                  showToast("Manual system state snapshot generated.");
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center space-x-1 shadow-xs cursor-pointer transition active:scale-95"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Backup Now</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-gray-150 dark:border-gray-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 uppercase font-mono tracking-wider border-b border-gray-150 dark:border-gray-805">
                  <tr>
                    <th className="p-3">Backup Reference</th>
                    <th className="p-3">Trigger Reason (Mutation Incident Input)</th>
                    <th className="p-3">Payload Data Structure</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-850 font-medium">
                  {backups.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-gray-550 dark:text-gray-400 font-mono">
                        No state backups saved. Trigger modifications to build snapshots automatically.
                      </td>
                    </tr>
                  ) : (
                    backups.map((bk) => (
                      <tr key={bk.backupId} className="hover:bg-slate-50/70 dark:hover:bg-gray-855/35 transition">
                        <td className="p-3 font-mono text-[10.5px]">
                          <div>
                            <span className="text-gray-900 dark:text-white font-bold">{bk.backupId}</span>
                            <span className="text-gray-400 dark:text-gray-500 text-[9px] block">{new Date(bk.backupId.split("-")[1] ? Number(bk.backupId.split("-")[1]) : Date.now()).toLocaleString()}</span>
                          </div>
                        </td>
                        <td className="p-3 text-gray-700 dark:text-gray-300 leading-relaxed max-w-sm font-sans font-medium text-[11px]">
                          {bk.reason}
                        </td>
                        <td className="p-3">
                          <span className="bg-slate-100 dark:bg-gray-800 text-slate-800 dark:text-gray-300 text-[9px] font-mono py-0.5 px-2 rounded-md">
                            Reps: {bk.data?.reports?.length || 0} | Alts: {bk.data?.alerts?.length || 0} | Usrs: {bk.data?.users?.length || 0}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => {
                              // sensitive action trigger
                              handleTriggerSensitiveAction("restore_backup", { backupId: bk.backupId });
                            }}
                            className="bg-orange-50 dark:bg-orange-950/20 hover:bg-orange-100 dark:hover:bg-orange-950/40 border border-orange-255 dark:border-orange-900 text-orange-700 dark:text-orange-400 py-1 px-2 rounded text-[11px] font-semibold transition cursor-pointer"
                          >
                            Restore Snapshot
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Usability Patterns: Drag and drop manual JSON backup restorer */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Upload & Restore from Manual Backup Container</h2>
              <p className="text-[11px] text-gray-550 dark:text-gray-400 font-sans mt-0.5">Provide an exporting JSON file container generated earlier with active node logs schemas.</p>
            </div>

            {/* Drag & Drop Canvas */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition flex flex-col items-center justify-center space-y-2 select-none ${
                isDragging 
                  ? 'border-[#EA580C] bg-orange-50/20' 
                  : 'border-gray-250 dark:border-gray-700 hover:border-orange-350 bg-slate-50/50 dark:bg-gray-950/20'
              }`}
            >
              <Upload className={`h-10 w-10 ${isDragging ? 'text-[#EA580C] animate-bounce' : 'text-gray-400'}`} />
              <div className="space-y-1">
                <p className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  Drag and drop backup json container here
                </p>
                <p className="text-[10px] text-slate-500 dark:text-gray-400 font-mono">
                  Or click search to manually input files
                </p>
              </div>

              <div className="relative pt-2">
                <button
                  type="button"
                  className="bg-white dark:bg-gray-800 border border-gray-250 dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 py-1.5 px-4 rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                >
                  Browse Device Schema Files
                </button>
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleManualFileSelect}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'support' && isSuperAdmin && (
        <div className="space-y-6 animate-fade-in">
          {/* Feedbacks Section */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">User Opinions & Administrative Feedback Logs</h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">Collected feedback evaluations submitted by contributors, community heads and beneficiaries.</p>
            </div>

            <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 uppercase font-mono tracking-wider border-b border-gray-150 dark:border-gray-805">
                  <tr>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Feedback Narrative Remarks</th>
                    <th className="p-3.5">Author Identity</th>
                    <th className="p-3.5">Node Class</th>
                    <th className="p-3.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-850">
                  {feedbacks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-gray-400 dark:text-gray-500 font-mono">
                        No persistent user support feedbacks received at current central node.
                      </td>
                    </tr>
                  ) : (
                    feedbacks.map((fb) => (
                      <tr key={fb.id} className="hover:bg-slate-50/70 dark:hover:bg-gray-855/35 transition">
                        <td className="p-3.5 font-semibold text-gray-950 dark:text-white font-mono text-[11px] whitespace-nowrap">
                          {fb.category}
                        </td>
                        <td className="p-3.5 text-gray-700 dark:text-gray-300 font-sans leading-relaxed text-xs min-w-[200px]">
                          {fb.text}
                        </td>
                        <td className="p-3.5 font-medium text-gray-900 dark:text-white font-sans text-xs whitespace-nowrap">
                          {fb.submittedBy}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span className="inline-block bg-orange-50 text-[#EA580C] dark:bg-orange-950/20 dark:text-orange-400 font-mono text-[9px] uppercase font-bold py-0.5 px-2 rounded border border-orange-100 dark:border-orange-900/30">
                            {fb.userRole}
                          </span>
                        </td>
                        <td className="p-3.5 text-gray-400 dark:text-gray-500 font-mono text-[10px] whitespace-nowrap">
                          {new Date(fb.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bug Reports Section */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">System Defect Reports & Diagnostic Tickets</h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">Live tracker for exceptions, edge-cases, and device sync bugs lodged by field workers or agents.</p>
            </div>

            <div className="overflow-x-auto border border-gray-100 dark:border-gray-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-gray-950 text-gray-500 dark:text-gray-400 uppercase font-mono tracking-wider border-b border-gray-150 dark:border-gray-805">
                  <tr>
                    <th className="p-3.5">Exception Category</th>
                    <th className="p-3.5">Diagnostic Description</th>
                    <th className="p-3.5">Lodged By</th>
                    <th className="p-3.5">Node Class</th>
                    <th className="p-3.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-850">
                  {bugReports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-gray-400 dark:text-gray-500 font-mono">
                        No active system bug records detected on administrative trail.
                      </td>
                    </tr>
                  ) : (
                    bugReports.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-gray-855/35 transition">
                        <td className="p-3.5 font-semibold text-red-700 dark:text-red-400 font-mono text-[11px] bg-red-50/45 dark:bg-red-950/20 rounded whitespace-nowrap">
                          ❌ {b.category}
                        </td>
                        <td className="p-3.5 text-gray-700 dark:text-gray-300 font-sans leading-relaxed text-xs min-w-[200px]">
                          {b.description}
                        </td>
                        <td className="p-3.5 font-medium text-gray-900 dark:text-white font-sans text-xs whitespace-nowrap">
                          {b.submittedBy}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span className="inline-block bg-orange-50 text-[#EA580C] dark:bg-orange-950/20 dark:text-orange-400 font-mono text-[9px] uppercase font-bold py-0.5 px-2 rounded border border-orange-100 dark:border-orange-900/30">
                            {b.userRole}
                          </span>
                        </td>
                        <td className="p-3.5 text-gray-400 dark:text-gray-500 font-mono text-[10px] whitespace-nowrap">
                          {new Date(b.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>

        {/* Right Column (1/4 width) for Device Security & Trust Widget */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-4">
            <h3 className="text-xs font-bold text-gray-900 border-b border-gray-100 pb-2 flex items-center space-x-1.5 select-none font-mono tracking-wider">
              <ShieldCheck className="h-4.5 w-4.5 text-orange-600 shrink-0" />
              <span>Device Security Node</span>
            </h3>

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className={`h-2 rounded-full ${isDeviceTrusted ? 'bg-emerald-500 animate-pulse w-2 h-2' : 'bg-amber-500 w-2 h-2'}`} />
                <span className="text-[10px] font-mono font-bold uppercase text-gray-600 block">
                  {isDeviceTrusted ? 'Trusted Node Verified' : 'Untrusted Browser Node'}
                </span>
              </div>

              <p className="text-[11px] text-gray-500 leading-normal font-sans">
                {isDeviceTrusted 
                  ? "This device's secure browser handshake is added to your admin portfolio. Quick-access credentials bypass is active."
                  : "We detected that this browser instance is unregistered. Security audits require validation before automatic bypass activation."}
              </p>

              <div className="bg-slate-50 border border-gray-150 rounded-xl p-2.5 space-y-1 font-mono text-[9px] text-gray-500">
                <div><span className="font-bold text-gray-400">Node ID:</span> {currentDeviceId ? currentDeviceId.slice(0, 14) : "Unknown"}</div>
                <div><span className="font-bold text-gray-400">Roster Limit:</span> 1 device quota</div>
                <div><span className="font-bold text-gray-400">Cipher Key:</span> AES-256 AuthN</div>
              </div>

              {isDeviceTrusted ? (
                <button
                  type="button"
                  onClick={handleRevokeDevice}
                  className="w-full bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold py-2 rounded-lg transition text-center cursor-pointer font-mono"
                >
                  Revoke Device Trust
                </button>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[10px] text-amber-700 font-bold leading-normal font-mono">
                    Would you like to register and trust this device?
                  </p>
                  <div className="grid grid-cols-2 gap-1 px-0.5">
                    <button
                      type="button"
                      onClick={handleTrustDevice}
                      className="bg-[#EA580C] hover:bg-orange-700 text-white rounded-lg py-1.5 text-center transition cursor-pointer text-[10px] font-bold"
                    >
                      Trust Device
                    </button>
                    <button
                      type="button"
                      className="bg-gray-100 hover:bg-gray-200 text-gray-650 rounded-lg py-1.5 text-center transition cursor-pointer text-[10px]"
                    >
                      Ignore Node
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* --- PIN CHECK MODAL OVERLAY (PIN: 2243751) --- */}
      {showPinModal && pendingAction && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-sm w-full shadow-2xl relative space-y-4 animate-fade-in text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700 border border-red-200">
              <Lock className="h-6 w-6 stroke-[2.5]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">
                Sensitive Admin Authentication Needed
              </h3>
              <p className="text-[11px] text-gray-500 leading-normal font-sans">
                You are executing a sensitive administrative action: <strong>{pendingAction.type.toUpperCase().replace("_", " ")}</strong>. To proceed, specify the secure developer <strong>Admin PIN Code</strong>.
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="password"
                maxLength={7}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="Specify 7-digit Admin PIN Code"
                className="w-full text-center tracking-[0.25em] text-lg font-mono font-black border border-gray-200 rounded-lg py-2.5 bg-gray-50 focus:outline-[#EA580C] focus:bg-white"
              />

              {pinError && (
                <div className="text-[10px] font-mono text-red-650 bg-red-50 p-2 rounded-md">
                  {pinError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs font-bold pt-1">
                <button
                  type="button"
                  onClick={verifyAdminPinAndExecute}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg transition cursor-pointer"
                >
                  Confirm PIN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPinModal(false);
                    setPendingAction(null);
                    setPinInput("");
                    setPinError("");
                  }}
                  className="bg-white border border-gray-255 hover:bg-slate-50 text-gray-700 py-2.5 rounded-lg transition cursor-pointer"
                >
                  Cancel Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- USER SECURITY & ADMINISTRATIVE DETAILS MODAL --- */}
      {inspectingUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setInspectingUser(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-150 dark:border-gray-800 p-6 max-w-md w-full shadow-2xl relative space-y-4 text-left" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-150 dark:border-gray-800 pb-2.5">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="h-5 w-5 text-orange-600" />
                <h3 className="text-sm font-black font-mono text-gray-950 dark:text-white uppercase tracking-wider">
                  Admin & Security Registry
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingUser(null)}
                className="text-gray-400 hover:text-gray-650 dark:hover:text-gray-200 text-xs font-bold leading-none p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-[10.5px] text-gray-500 leading-normal">
              Viewing secure system metadata and access configuration records. Personal preference attributes (e.g., appearance theme, chosen languages, accessibility scales) are excluded to preserve user client container isolation.
            </p>

            <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs space-y-2.5 pt-1">
              {/* Account Information */}
              <div className="space-y-2 pb-2.5 text-gray-800 dark:text-gray-200">
                <span className="text-[9.5px] font-bold text-orange-600 font-mono uppercase tracking-wide block">Account Information</span>
                <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                  <span className="text-gray-400 font-medium font-sans">Full Name:</span>
                  <span className="font-bold text-right">{inspectingUser.name || "Anonymous UserNode"}</span>
                  
                  <span className="text-gray-400 font-medium font-sans">User UID:</span>
                  <span className="font-mono text-[10px] text-right">{inspectingUser.uid}</span>

                  <span className="text-gray-400 font-medium font-sans">Email Address:</span>
                  <span className="font-mono text-[10px] text-right">{inspectingUser.email || "N/A"}</span>

                  <span className="text-gray-400 font-medium font-sans">Phone Number:</span>
                  <span className="font-mono text-[10px] text-right">{inspectingUser.phone || "N/A"}</span>

                  <span className="text-gray-400 font-medium font-sans">Assigned Role:</span>
                  <span className="font-mono text-[10px] text-right font-black uppercase text-orange-600">{inspectingUser.role}</span>

                  <span className="text-gray-400 font-medium font-sans">Creation Date:</span>
                  <span className="font-mono text-[10px] text-right">
                    {inspectingUser.createdAt ? new Date(inspectingUser.createdAt).toLocaleDateString() + ' ' + new Date(inspectingUser.createdAt).toLocaleTimeString() : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Communication & Alerts */}
              <div className="space-y-2 py-2.5 text-gray-800 dark:text-gray-200">
                <span className="text-[9.5px] font-bold text-orange-600 font-mono uppercase tracking-wide block">Alerts & Dispatches</span>
                <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                  <span className="text-gray-400 font-medium font-sans">Alerts Enabled:</span>
                  <span className={`font-bold text-right ${inspectingUser.alertsEnabled !== false ? "text-green-605" : "text-gray-400"}`}>
                    {inspectingUser.alertsEnabled !== false ? "YES (Active Monitor)" : "NO (Muted)"}
                  </span>

                  <span className="text-gray-400 font-medium font-sans">Notification Channel:</span>
                  <span className="font-mono text-[10px] text-right">
                    {inspectingUser.preferredNotificationChannel || "SMS Cellular Broadcast"}
                  </span>
                </div>
              </div>

              {/* Session security */}
              <div className="space-y-2 py-2.5 text-gray-800 dark:text-gray-200">
                <span className="text-[9.5px] font-bold text-orange-600 font-mono uppercase tracking-wide block">Session & Trust Audits</span>
                <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                  <span className="text-gray-400 font-medium font-sans font-sans">Last Login Date:</span>
                  <span className="font-mono text-[10px] text-right">
                    {inspectingUser.lastLoginDate ? new Date(inspectingUser.lastLoginDate).toLocaleDateString() + ' ' + new Date(inspectingUser.lastLoginDate).toLocaleTimeString() : "N/A"}
                  </span>

                  <span className="text-gray-400 font-medium font-sans">Account Status:</span>
                  <span className={`text-[10px] font-mono font-bold text-right ${inspectingUser.isDeactivated ? "text-red-600" : "text-green-605"}`}>
                    {inspectingUser.isDeactivated ? "SUSPENDED (System Lockout)" : "ACTIVE_NODE"}
                  </span>

                  <span className="text-gray-400 font-medium font-sans">Research Data Consent:</span>
                  <span className={`font-bold text-right ${inspectingUser.researchConsent !== false ? "text-green-605" : "text-red-500"}`}>
                    {inspectingUser.researchConsent !== false ? "GRANTED (Approved)" : "REVOKED"}
                  </span>
                </div>
              </div>

              {/* Password credentials */}
              <div className="space-y-2 py-2.5 text-gray-800 dark:text-gray-200">
                <span className="text-[9.5px] font-bold text-orange-600 font-mono uppercase tracking-wide block">Credential Cipher Signatures</span>
                <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                  <span className="text-gray-400 font-medium font-sans">Obfuscated Password:</span>
                  <span className="font-mono text-[10.5px] text-gray-400 text-right tracking-widest font-black">
                    {inspectingUser.password ? "•".repeat(Math.min(12, inspectingUser.password.length)) + " (Obfuscated)" : "•••••••• (Obfuscated Encrypted)"}
                  </span>

                  <span className="text-gray-400 font-medium font-sans font-sans">Last Changed Date:</span>
                  <span className="font-mono text-[10px] text-right">
                    {inspectingUser.passwordLastChangedDate ? new Date(inspectingUser.passwordLastChangedDate).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-150 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setInspectingUser(null)}
                className="w-full text-center bg-gray-950 hover:bg-black font-semibold text-white py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Close Audit Security Registry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
