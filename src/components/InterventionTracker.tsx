import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  MapPin, 
  ShieldAlert, 
  Cpu, 
  Upload, 
  Check, 
  FileText, 
  FileCheck, 
  User, 
  ChevronRight, 
  AlertCircle,
  TrendingUp,
  Activity,
  Calendar,
  Loader2,
  Edit2,
  Trash2
} from "lucide-react";
import { RiskAlert, UserProfile } from "../types";

interface InterventionStep {
  id: string;
  title: string;
  description: string;
  status: "pending" | "active" | "completed";
  updatedAt: string;
}

interface ResolutionReport {
  text: string;
  documentName?: string;
  documentSize?: string;
  submittedBy: string;
  submittedByRole: string;
  submittedAt: string;
}

interface AuditTrailEntry {
  action: string;
  user: string;
  role: string;
  timestamp: string;
}

interface InterventionState {
  alertId: string;
  status: "planning" | "deploying" | "completed";
  steps: InterventionStep[];
  resolutionReport?: ResolutionReport;
  auditTrail?: AuditTrailEntry[];
}

interface InterventionTrackerProps {
  alert: RiskAlert;
  user: UserProfile | null;
  onClose: () => void;
  onResolveAlert?: (alertId: string) => void;
}

export default function InterventionTracker({ alert, user, onClose, onResolveAlert }: InterventionTrackerProps) {
  const [intervention, setIntervention] = useState<InterventionState | null>(null);
  const [reportText, setReportText] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [isEditingReport, setIsEditingReport] = useState(false);
  const [editText, setEditText] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const localKey = `vitadata_intervention_${alert.alertId}`;

  const getCompiledAuditLogs = () => {
    const logs: Array<{ action: string; user: string; role: string; timestamp: string }> = [];
    
    // 1. Add acknowledgment if present
    if (alert.acknowledgedBy) {
      logs.push({
        action: "Alert Acknowledged",
        user: alert.acknowledgedBy,
        role: alert.acknowledgedByRole || "NGO Specialist",
        timestamp: alert.acknowledgedAt || alert.createdAt
      });
    }

    // 2. Add resolution if present
    if (alert.resolvedBy) {
      logs.push({
        action: "Alert Marked Resolved",
        user: alert.resolvedBy,
        role: alert.resolvedByRole || "Official Coordinator",
        timestamp: alert.resolvedAt || alert.createdAt
      });
    }

    // 3. Add local audit log entries if present
    if (intervention && intervention.auditTrail) {
      intervention.auditTrail.forEach(entry => {
        logs.push(entry);
      });
    }

    // Sort by timestamp descending so newest logs show on top
    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const handleStartEditing = () => {
    if (!intervention?.resolutionReport) return;
    setEditText(intervention.resolutionReport.text);
    setIsEditingReport(true);
  };

  const handleSaveEdit = () => {
    if (!intervention || !intervention.resolutionReport) return;
    const updatedReport = {
      ...intervention.resolutionReport,
      text: editText,
      submittedAt: new Date().toISOString()
    };
    const updated = {
      ...intervention,
      resolutionReport: updatedReport
    };
    saveIntervention(updated);
    setIsEditingReport(false);
  };

  const handleDeleteReport = () => {
    if (!intervention) return;
    const { resolutionReport, ...rest } = intervention;
    const updated = {
      ...rest,
      status: "planning" as const
    };
    saveIntervention(updated);
    setIsEditingReport(false);
    setShowDeleteConfirm(false);
  };

  // Privileged check: Admin, Gov Analyst, NGO (analyst)
  const isPrivilegedWriter = user && (user.role === 'admin' || user.role === 'govt_analyst' || user.role === 'analyst');

  // Initialize intervention details
  useEffect(() => {
    const saved = localStorage.getItem(localKey);
    if (saved) {
      try {
        setIntervention(JSON.parse(saved));
      } catch (e) {
        initializeNew();
      }
    } else {
      initializeNew();
    }
  }, [alert.alertId]);

  const initializeNew = () => {
    const defaultSteps: InterventionStep[] = getStepsForIncident(alert.incidentType);
    const initial: InterventionState = {
      alertId: alert.alertId,
      status: "planning",
      steps: defaultSteps
    };
    localStorage.setItem(localKey, JSON.stringify(initial));
    setIntervention(initial);
  };

  const getStepsForIncident = (type: string): InterventionStep[] => {
    const nowStr = new Date().toISOString();
    switch (type) {
      case "Water Access Failure":
        return [
          { id: "step-1", title: "Reserve Fleet Mobilization", description: "Deploy municipal reverse-osmosis tankers to primary square nodes.", status: "completed", updatedAt: nowStr },
          { id: "step-2", title: "Borehole Diagnostics", description: "Dispatched rapid-repair engineers to review structural borehole motor failures.", status: "active", updatedAt: nowStr },
          { id: "step-3", title: "Emergency Tablet Distribution", description: "Allocate high-grade chlorination water-purifying packets to community heads.", status: "pending", updatedAt: nowStr }
        ];
      case "Food Crisis Surge":
        return [
          { id: "step-1", title: "Unseal Emergency Grain Res.", description: "Open structural cereal reserves at coordinate cooperative sectors.", status: "completed", updatedAt: nowStr },
          { id: "step-2", title: "Nutrition Screening Desks", description: "Establish temporary nutrition auditing stations in localized health nodes.", status: "active", updatedAt: nowStr },
          { id: "step-3", title: "Mobile Wallet Disbursements", description: "Deploy conditional food-supplement micro-grants directly via SMS tokens.", status: "pending", updatedAt: nowStr }
        ];
      default:
        return [
          { id: "step-1", title: "Rapid Needs Assessment", description: "Mobilize sentinels to gather structured priorities and household counts.", status: "completed", updatedAt: nowStr },
          { id: "step-2", title: "Joint Field Action Coordinating", description: "Form advisory council combining NGO leaders and healthcare officers.", status: "active", updatedAt: nowStr },
          { id: "step-3", title: "Socioeconomic Micro-Grant Release", description: "Disburse resource supplements to the most affected threshold registries.", status: "pending", updatedAt: nowStr }
        ];
    }
  };

  const logAuditTrail = (action: string, currentState: InterventionState) => {
    const userName = user?.name || "Official Coordinator";
    const userRoleRaw = user?.role || "analyst";
    const roleMapping: Record<string, string> = {
      admin: "System Admin",
      govt_analyst: "Government Analyst",
      analyst: "NGO Specialist",
      beneficiary: "Community Reporter",
      contributor: "Local Contributor"
    };
    const roleStr = roleMapping[userRoleRaw] || "Authorized Personnel";

    const newLog: AuditTrailEntry = {
      action,
      user: userName,
      role: roleStr,
      timestamp: new Date().toISOString()
    };

    const updatedTrail = [...(currentState.auditTrail || []), newLog];
    return {
      ...currentState,
      auditTrail: updatedTrail
    };
  };

  const saveIntervention = (updated: InterventionState) => {
    localStorage.setItem(localKey, JSON.stringify(updated));
    setIntervention(updated);
  };

  const handleStatusChange = (newStatus: InterventionState["status"]) => {
    if (!intervention) return;
    let updated = { ...intervention, status: newStatus };
    updated = logAuditTrail(`Intervention phase updated to: ${newStatus.toUpperCase()}`, updated);
    saveIntervention(updated);
  };

  const handleStepStatusToggle = (stepId: string) => {
    if (!intervention || !isPrivilegedWriter) return;
    const nowStr = new Date().toISOString();
    let updatedStepTitle = "";
    let nextStatusStr = "";

    const updatedSteps = intervention.steps.map(s => {
      if (s.id === stepId) {
        const nextStatus = s.status === "pending" ? "active" : s.status === "active" ? "completed" : "pending";
        updatedStepTitle = s.title;
        nextStatusStr = nextStatus;
        return { ...s, status: nextStatus, updatedAt: nowStr };
      }
      return s;
    });

    let updated = { ...intervention, steps: updatedSteps };
    if (updatedStepTitle) {
      updated = logAuditTrail(`Milestone "${updatedStepTitle}" changed to ${nextStatusStr.toUpperCase()}`, updated);
    }
    saveIntervention(updated);
  };

  // Word doc simulation drag-and-drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.name.endsWith(".docx") && !file.name.endsWith(".doc") && !file.name.endsWith(".pdf")) {
      setSubmitError("Strict compliance rule: Resolution snapshot must be a Word Document (.docx / .doc) or a PDF.");
      return;
    }
    setSubmitError("");
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev === null) return 0;
        if (prev >= 100) {
          clearInterval(interval);
          setUploadedFile({
            name: file.name,
            size: (file.size / 1024).toFixed(1) + " KB"
          });
          return null;
        }
        return prev + 25;
      });
    }, 150);
  };

  // Submit resolution report
  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intervention) return;
    if (!reportText.trim() && !uploadedFile) {
      setSubmitError("Please either input a detailed summary of findings or upload an official Word Document resolution brief.");
      return;
    }

    setSubmitError("");
    setSubmitSuccess("");

    const newReport: ResolutionReport = {
      text: reportText || `The incident was resolved successfully as detailed in the comprehensive resolution brief named ${uploadedFile?.name}.`,
      documentName: uploadedFile?.name,
      documentSize: uploadedFile?.size,
      submittedBy: user?.name || "Official Coordinator",
      submittedByRole: user?.role === 'admin' ? "System Admin" : user?.role === 'govt_analyst' ? "Government Analyst" : "NGO Specialist",
      submittedAt: new Date().toISOString()
    };

    const updatedIntervention: InterventionState = logAuditTrail(
      `Resolved and clean debrief snapshot uploaded.`,
      {
        ...intervention,
        resolutionReport: newReport,
        status: "completed"
      }
    );

    saveIntervention(updatedIntervention);
    setSubmitSuccess("Resolution and debrief successfully uploaded to the safe repository! All local and national users can now audit this outcome.");
    setReportText("");
    setUploadedFile(null);
  };

  if (!intervention) return null;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-150 dark:border-gray-800 p-5 max-w-xl mx-auto transition-colors duration-200 shadow-sm animate-fade-in mb-6 select-none">
      
      {/* Header Back Link */}
      <div className="border-b border-gray-100 dark:border-gray-850 pb-3.5 mb-4 flex items-center justify-between">
        <button 
          onClick={onClose}
          className="flex items-center space-x-1.5 text-xs text-orange-655 font-bold hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Alerts Feed</span>
        </button>
        <span className="text-[9.5px] font-mono font-bold text-gray-400 uppercase tracking-widest bg-gray-100 dark:bg-gray-950 px-2.2 py-0.8 rounded-md">
          ID: {alert.alertId.substring(0, 8)}
        </span>
      </div>

      {/* Alert Context Summary */}
      <div className="bg-slate-50 dark:bg-gray-955/20 border border-gray-150 dark:border-gray-850 p-4 rounded-xl space-y-2 mb-6 text-xs text-gray-700 dark:text-gray-300">
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-orange-600 animate-pulse" />
            <h4 className="font-bold text-gray-900 dark:text-white">{alert.incidentType} Detail</h4>
          </div>
          <span className="text-[10px] font-mono uppercase bg-orange-50 dark:bg-orange-950/20 text-orange-655 dark:text-orange-400 font-bold px-2 py-0.2 rounded">
            {alert.areaName}
          </span>
        </div>
        <p className="font-sans text-gray-655 dark:text-gray-405 italic">
          "{alert.description}"
        </p>
      </div>

      {/* Step Progress Tracker Status Line */}
      <div className="space-y-4 mb-6">
        <label className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider block">
          Gradual Status Pipeline
        </label>
        
        <div className="grid grid-cols-3 gap-1 relative">
          {(['planning', 'deploying', 'completed'] as const).map((s, idx) => {
            const isPassed = 
              (intervention.status === 'completed') ||
              (intervention.status === 'deploying' && (s === 'planning' || s === 'deploying')) ||
              (intervention.status === 'planning' && s === 'planning');

            const isCurrent = intervention.status === s;

            return (
              <button
                key={s}
                disabled={!isPrivilegedWriter}
                onClick={() => handleStatusChange(s)}
                className={`flex flex-col items-center p-2 rounded-lg border text-center transition select-none cursor-pointer ${
                  isCurrent 
                    ? 'bg-orange-600 border-orange-500 text-white font-bold ring-2 ring-orange-100 dark:ring-orange-950/40'
                    : isPassed 
                    ? 'bg-orange-50/50 border-orange-100 text-orange-750 dark:bg-orange-950/10 dark:border-orange-900/40 dark:text-orange-400 font-semibold'
                    : 'bg-transparent border-gray-150 text-gray-400 dark:border-gray-805'
                } disabled:pointer-events-none`}
              >
                <div className="flex items-center space-x-1">
                  {isPassed && !isCurrent ? (
                    <CheckCircle className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                  ) : (
                    <Activity className={`h-3.5 w-3.5 shrink-0 ${isCurrent ? 'animate-pulse' : ''}`} />
                  )}
                  <span className="text-[9.5px] uppercase font-mono tracking-wide">{s}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Checklist checkpoints */}
      <div className="space-y-3 mb-6">
        <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-850 pb-1.5">
          <label className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">
            Resolution Milestone Steps
          </label>
          {isPrivilegedWriter && (
            <span className="text-[8.5px] text-gray-450 font-sans italic">Click to cycle step progress</span>
          )}
        </div>

        <div className="space-y-2.5">
          {intervention.steps.map((st) => (
            <div
              key={st.id}
              onClick={() => handleStepStatusToggle(st.id)}
              className={`p-3 border rounded-xl flex items-start space-x-3 transition bg-gray-50/30 dark:bg-gray-955/20 ${
                isPrivilegedWriter ? 'hover:border-orange-305 cursor-pointer hover:bg-orange-50/10' : 'pointer-events-none'
              } ${
                st.status === 'completed' 
                  ? 'border-emerald-100/50' 
                  : st.status === 'active' 
                  ? 'border-blue-105' 
                  : 'border-gray-150 dark:border-gray-805'
              }`}
            >
              <div className="mt-0.5">
                {st.status === 'completed' ? (
                  <CheckCircle className="h-4.5 w-4.5 text-green-600" />
                ) : st.status === 'active' ? (
                  <Clock className="h-4.5 w-4.5 text-blue-500 animate-spin [animation-duration:5s]" />
                ) : (
                  <div className="h-4.5 w-4.5 rounded-full border-2 border-gray-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-850 dark:text-gray-200">{st.title}</span>
                  <span className={`text-[8px] font-mono font-bold uppercase rounded-sm px-1.5 py-0.2 ${
                    st.status === 'completed'
                      ? 'bg-green-50 text-green-700'
                      : st.status === 'active'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'bg-gray-100 text-gray-400'
                  }`}>
                    {st.status}
                  </span>
                </div>
                <p className="text-[10.5px] text-gray-500 dark:text-gray-405 leading-normal mt-0.5">
                  {st.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Intervention Logs & Change Audit Trail */}
      <div className="bg-slate-50/50 dark:bg-gray-955/10 border border-gray-150 dark:border-gray-850 p-4 rounded-xl space-y-3 mb-6">
        <label className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider block border-b border-gray-100 dark:border-gray-850 pb-1.5">
          Intervention History & Change Logs
        </label>
        
        {getCompiledAuditLogs().length === 0 ? (
          <p className="text-[10.5px] text-gray-400 italic font-sans py-1 text-center">
            No administrative status updates or logs recorded yet.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
            {getCompiledAuditLogs().map((log, index) => (
              <div key={index} className="flex items-start gap-2 text-xs border-l-2 border-orange-500/30 pl-2.5 py-0.5 relative">
                <span className="absolute -left-[5px] top-[5px] h-2 w-2 rounded-full bg-orange-500" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <p className="font-bold text-gray-800 dark:text-gray-150 text-[11px] leading-tight font-sans">
                      {log.action}
                    </p>
                    <span className="text-[8px] font-mono text-gray-450 shrink-0 select-none">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, {new Date(log.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-gray-450 mt-0.5">
                    Operator: <strong className="text-gray-650 dark:text-gray-300">{log.user}</strong> ({log.role})
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resolution Report Section */}
      <div className="border-t border-gray-150 dark:border-gray-850 pt-5 space-y-4">
        
        {/* Scenario 1: Resolution Report Exists -> Viewable by Everyone */}
        {intervention.resolutionReport ? (
          isEditingReport ? (
            <div className="bg-orange-50/10 dark:bg-orange-950/5 border border-orange-500/50 p-4.5 rounded-xl space-y-3 animate-fade-in text-xs">
              <div className="flex items-center space-x-2 border-b border-orange-100/40 dark:border-orange-950/20 pb-2">
                <Edit2 className="h-4.5 w-4.5 text-orange-600" />
                <h4 className="font-bold text-gray-900 dark:text-white leading-none">Edit Resolution Summary</h4>
              </div>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={4}
                className="w-full border border-gray-250 dark:border-gray-800 bg-white dark:bg-gray-950 text-gray-850 dark:text-white rounded-xl p-3 text-xs focus:outline-hidden focus:border-orange-500 font-sans"
              />
              <div className="flex items-center space-x-2 justify-end">
                <button
                  type="button"
                  onClick={() => setIsEditingReport(false)}
                  className="px-3 py-1.5 border border-gray-200 dark:border-gray-805 hover:bg-gray-150 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 bg-[#EA580C] hover:bg-orange-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              {/* Resolve Alert auto-prompt banner */}
              {isPrivilegedWriter && alert.status !== "resolved" && (
                <div className="p-4 bg-orange-50/50 dark:bg-orange-950/25 border-2 border-orange-200 dark:border-orange-900/40 rounded-xl space-y-3 shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-5 w-5 text-orange-600 shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <h4 className="text-xs font-bold text-gray-950 dark:text-orange-400">Action Prompt: Conclude Incident Status</h4>
                      <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-1 leading-normal font-sans">
                        You have submitted the narrative report! Please click the <strong>Resolve Alert</strong> button below so the alert moves to the <strong>Resolved Alerts</strong> tab.
                      </p>
                    </div>
                  </div>
                  {onResolveAlert && (
                    <button
                      type="button"
                      onClick={() => onResolveAlert(alert.alertId)}
                      className="w-full h-10 flex items-center justify-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 rounded-lg transition-all cursor-pointer shadow-xs select-none"
                    >
                      <CheckCircle className="h-4.5 w-4.5" />
                      <span>Resolve Alert Now</span>
                    </button>
                  )}
                </div>
              )}

              <div className="bg-emerald-50/40 dark:bg-emerald-955/10 border border-emerald-150 dark:border-emerald-900/30 p-4.5 rounded-xl space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-emerald-100/40 dark:border-emerald-950/20 pb-2">
                  <div className="flex items-center space-x-2">
                    <FileCheck className="h-5 w-5 text-emerald-600" />
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white leading-none">Intervention Resolution & Debrief</h4>
                      <span className="text-[9px] font-mono text-emerald-650 mt-1 block font-bold uppercase">Report successfully uploaded</span>
                    </div>
                  </div>
                  {isPrivilegedWriter && (
                    <div className="flex items-center space-x-1.5">
                      {showDeleteConfirm ? (
                        <div className="flex items-center space-x-1.5 bg-red-50 dark:bg-red-950/20 px-2 py-1 rounded-lg border border-red-200">
                          <span className="text-[10px] text-red-600 font-bold">Really Delete?</span>
                          <button
                            type="button"
                            onClick={handleDeleteReport}
                            className="bg-red-600 hover:bg-red-700 text-white font-bold text-[9px] px-2 py-0.5 rounded cursor-pointer transition uppercase"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(false)}
                            className="bg-gray-150 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 font-semibold text-[9px] px-2 py-0.5 rounded cursor-pointer transition"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleStartEditing}
                            title="Edit Report"
                            className="p-1 text-gray-500 hover:text-orange-600 rounded-md hover:bg-white dark:hover:bg-gray-800 transition cursor-pointer"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(true)}
                            title="Delete Report"
                            className="p-1 text-gray-500 hover:text-red-600 rounded-md hover:bg-white dark:hover:bg-gray-800 transition cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-gray-700 dark:text-gray-300 leading-relaxed font-sans mt-2 whitespace-pre-line">
                  {intervention.resolutionReport.text}
                </p>

                {intervention.resolutionReport.documentName && (
                  <div className="mt-3 flex items-center justify-between p-2.5 bg-white dark:bg-gray-950 border border-emerald-200 dark:border-gray-800 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4.5 w-4.5 text-blue-600" />
                      <div className="leading-tight">
                        <span className="block text-xs font-semibold text-gray-850 dark:text-gray-200 truncate max-w-44">
                          {intervention.resolutionReport.documentName}
                        </span>
                        <span className="text-[9px] font-mono text-gray-400">
                          Word Document Snapshot • {intervention.resolutionReport.documentSize}
                        </span>
                      </div>
                    </div>
                    <span className="text-[9.5px] font-mono font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded">
                      <Check className="h-3 w-3" />
                      SYNCED
                    </span>
                  </div>
                )}

                <div className="border-t border-emerald-100/30 dark:border-emerald-900/20 pt-2 mt-2 flex justify-between text-[9px] font-mono text-gray-400">
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3 text-emerald-500" />
                    Auth: {intervention.resolutionReport.submittedBy} ({intervention.resolutionReport.submittedByRole})
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(intervention.resolutionReport.submittedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          )
        ) : (
          /* Scenario 2: No Resolution Report Exists -> Submission Prompt or Uncompleted block */
          <div>
            {intervention.status !== 'completed' ? (
              <div className="bg-gray-50/50 dark:bg-gray-950/10 border border-dashed border-gray-200 dark:border-gray-805 p-4 rounded-xl text-center">
                <AlertCircle className="h-6 w-6 text-gray-400 mx-auto mb-1 animate-pulse" />
                <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300">Intervention Ongoing</h4>
                <p className="text-[10.5px] text-gray-400 max-w-xs mx-auto mt-0.5 font-sans leading-normal">
                  Once milestone steps show completed and base status triggers finish, authorized investigators can post the resolution summary here.
                </p>
              </div>
            ) : (
              /* Scenario 3: Completed status and Privileged Writer -> Can Submit Report */
              isPrivilegedWriter ? (
                <form onSubmit={handleSubmitReport} className="space-y-4 animate-fade-in text-xs">
                  <div className="border-b border-gray-100 dark:border-gray-850 pb-1">
                    <h4 className="font-bold text-orange-655 flex items-center gap-1 leading-none uppercase text-[10px] font-mono tracking-wider">
                      <Cpu className="h-3.5 w-3.5" />
                      Submit Resolution Audit & Debrief
                    </h4>
                    <p className="text-[10px] text-gray-400 leading-normal mt-0.5">
                      Type the narrative summary directly or upload an official Word Document (.docx) report.
                    </p>
                  </div>

                  {submitError && (
                    <div className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs leading-normal">
                      {submitError}
                    </div>
                  )}

                  {submitSuccess && (
                    <div className="p-2.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs leading-normal">
                      {submitSuccess}
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[9.5px] font-mono font-bold text-gray-400 uppercase tracking-widest block">
                      Resolution Narrative Detail
                    </label>
                    <textarea
                      value={reportText}
                      onChange={(e) => setReportText(e.target.value)}
                      rows={3}
                      placeholder="Type a summary telling other users how the alert was resolved, factors evaluated, and local community outcomes..."
                      className="w-full border border-gray-205 dark:border-gray-800 bg-white placeholder-gray-400 dark:bg-gray-950 text-gray-850 dark:text-white rounded-xl p-3 text-xs focus:outline-hidden focus:border-orange-500"
                    />
                  </div>

                  {/* High Usability Drag and Drop File Upload */}
                  <div className="space-y-1">
                    <label className="text-[9.5px] font-mono font-bold text-gray-400 uppercase tracking-widest block">
                      Attach Word Document (.docx)
                    </label>
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-xl p-4.5 text-center transition ${
                        dragOver 
                          ? "border-orange-500 bg-orange-50/20" 
                          : "border-gray-200 dark:border-gray-805 hover:bg-gray-50/30"
                      }`}
                    >
                      <input
                        type="file"
                        id="resolution-file-input"
                        accept=".docx,.doc,.pdf"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                      
                      {uploadProgress !== null ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-center space-x-1.5 text-xs text-orange-600 font-bold">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Vetting Report snapshot: {uploadProgress}%</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-1 max-w-xs mx-auto overflow-hidden">
                            <div className="bg-orange-600 h-1 transition-all" style={{ width: `${uploadProgress}%` }} />
                          </div>
                        </div>
                      ) : uploadedFile ? (
                        <div className="flex flex-col items-center space-y-1.5">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <span className="block text-xs font-bold text-gray-850 truncate max-w-sm">
                              {uploadedFile.name}
                            </span>
                            <span className="text-[10px] text-gray-400 block font-mono">
                              File parsed successfully • {uploadedFile.size}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUploadedFile(null)}
                            className="text-[10px] text-red-500 hover:underline font-semibold"
                          >
                            Remove file
                          </button>
                        </div>
                      ) : (
                        <label 
                          htmlFor="resolution-file-input"
                          className="flex flex-col items-center cursor-pointer space-y-1 select-none"
                        >
                          <Upload className="h-6 w-6 text-gray-400 animate-bounce" />
                          <span className="text-xs font-bold text-gray-700">Drag & Drop Word Document or PDF</span>
                          <span className="text-[10.5px] text-gray-400 font-sans">or click to browse local folders</span>
                        </label>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 flex items-center justify-center space-x-1.5 bg-[#EA580C] hover:bg-orange-700 text-white font-bold text-xs py-3.5 rounded-xl transition shadow-md cursor-pointer select-none"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Post Official Resolution Brief</span>
                  </button>

                </form>
              ) : (
                /* Unprivileged user -> Can only see warning */
                <div className="bg-amber-50/20 dark:bg-amber-955/5 border border-dashed border-amber-200 dark:border-amber-905/30 p-4 rounded-xl text-center">
                  <AlertCircle className="h-6 w-6 text-amber-500 mx-auto mb-1 animate-pulse" />
                  <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400">Resolution Debrief Pending</h4>
                  <p className="text-[10.5px] text-gray-450 max-w-xs mx-auto mt-0.5 font-sans leading-normal">
                    This intervention shows completed! Privileged supervisors (System Admin, Gov Analyst, or NGO specialist) are currently compiling the audited report. Stay tuned.
                  </p>
                </div>
              )
            )}
          </div>
        )}

      </div>

    </div>
  );
}
