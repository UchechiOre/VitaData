import React, { useState, useEffect } from "react";
import { 
  FileText, 
  Trash2, 
  RotateCcw, 
  PlusCircle, 
  CheckCircle, 
  CloudRain, 
  Archive,
  AlertCircle,
  Inbox,
  PenTool,
  Loader2,
  Edit2,
  User,
  Shield
} from "lucide-react";
import { FieldReport, UserProfile } from "../types";
import { 
  subscribeToReports, 
  deleteFieldReport, 
  recoverFieldReport,
  addFieldReport,
  updateFieldReport,
  permanentlyDeleteFieldReport
} from "../lib/firebase";

interface MyReportsPageProps {
  user: UserProfile | null;
  onNavigateToSubmit: () => void;
}

export default function MyReportsPage({ user, onNavigateToSubmit }: MyReportsPageProps) {
  const [activeSubTab, setActiveSubTab] = useState<"drafts" | "saved" | "deleted">("saved");
  
  useEffect(() => {
    if (user && (user.role === 'govt_analyst' || user.role === 'intl_agency') && activeSubTab !== "saved") {
      setActiveSubTab("saved");
    }
  }, [user, activeSubTab]);
  const [reports, setReports] = useState<FieldReport[]>([]);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [selectedDetailReport, setSelectedDetailReport] = useState<FieldReport | null>(null);
  const [reportToPermanentDelete, setReportToPermanentDelete] = useState<FieldReport | null>(null);

  // Inline edit state variables
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [editIncidentType, setEditIncidentType] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSeverity, setEditSeverity] = useState<any>("Medium");

  const [sortBy, setSortBy] = useState<string>("date_desc");

  const recordAccess = (reportId: string) => {
    localStorage.setItem(`vitadata_report_last_accessed_${reportId}`, new Date().toISOString());
  };

  const isLocationSortingAllowed = !!(user && (user.role === 'admin' || user.role === 'govt_analyst' || user.role === 'analyst' || user.role === 'intl_agency'));

  function getSortedList(arr: any[]): any[] {
    const listCopy = [...arr];
    return listCopy.sort((a: any, b: any) => {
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
        const locA = (a.location || "").toLowerCase();
        const locB = (b.location || "").toLowerCase();
        return locA.localeCompare(locB);
      }
      if (sortBy === "lastAccessed") {
        const idA = a.reportId || a.id || "";
        const idB = b.reportId || b.id || "";
        const accessA = localStorage.getItem(`vitadata_report_last_accessed_${idA}`) || a.createdAt || "";
        const accessB = localStorage.getItem(`vitadata_report_last_accessed_${idB}`) || b.createdAt || "";
        return new Date(accessB).getTime() - new Date(accessA).getTime();
      }
      return 0;
    });
  }

  const startEditingReport = (report: FieldReport) => {
    setEditingReportId(report.reportId);
    setEditIncidentType(report.incidentType);
    setEditLocation(report.location);
    setEditDescription(report.description);
    setEditSeverity(report.severity);
  };

  const handleSaveReportEdit = async (reportId: string) => {
    if (!editIncidentType || !editLocation || !editDescription) {
      setStatusMessage("All fields are required for editing.");
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }
    try {
      await updateFieldReport(reportId, {
        incidentType: editIncidentType,
        location: editLocation,
        description: editDescription,
        severity: editSeverity
      });
      setEditingReportId(null);
      setStatusMessage("Report updated successfully offline & synced!");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e) {
      console.error(e);
      setStatusMessage("Failed to update report.");
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // Load backend reports
  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToReports((data) => {
      let filtered = data;
      if (user && (user.role === "beneficiary" || user.role === "contributor")) {
        filtered = data.filter(r => r.submittedBy === user.uid);
      } else if (user && (user.role === "govt_analyst" || user.role === "intl_agency")) {
        // Only show reports of other users who can submit a report (beneficiary, contributor, analyst, admin)
        filtered = data.filter(r => r.submitterRole !== 'govt_analyst' && r.submitterRole !== 'intl_agency');
      } else if (user && (user.role === "admin" || user.role === "analyst")) {
        // Safe access: NGO and Admin can review ALL submitted reports
        filtered = data;
      }
      setReports(filtered);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  // Load Saved drafts from localStorage
  useEffect(() => {
    try {
      const data = localStorage.getItem("vitadata_local_db_reports_drafts");
      if (data) {
        setDrafts(JSON.parse(data));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Update drafts store
  const saveDraftsStore = (updatedDrafts: any[]) => {
    setDrafts(updatedDrafts);
    localStorage.setItem("vitadata_local_db_reports_drafts", JSON.stringify(updatedDrafts));
  };

  // Publish a draft to live database
  const handlePublishDraft = async (draftIndex: number) => {
    const draft = drafts[draftIndex];
    try {
      setStatusMessage("Syncing and publishing draft metadata...");
      await addFieldReport({
        location: draft.location || "Kano Municipal",
        latitude: draft.latitude || 12.06,
        longitude: draft.longitude || 8.52,
        incidentType: draft.incidentType || "Water Access Failure",
        severity: draft.severity || "Medium",
        description: draft.description || "",
        createdAt: new Date().toISOString(),
        submittedBy: user?.uid || "beneficiary-user",
        verifiedByAI: true,
        aiAnalysis: "Automatically approved from cached offline field sync node queue.",
        evidence: []
      });

      // Remove from drafts
      const nextDrafts = [...drafts];
      nextDrafts.splice(draftIndex, 1);
      saveDraftsStore(nextDrafts);

      setStatusMessage("Draft published successfully to central database!");
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (e) {
      console.error(e);
      setStatusMessage("Failed to publish. Local draft cached.");
    }
  };

  // Delete a draft from draft view
  const handleDeleteDraft = (index: number) => {
    const nextDrafts = [...drafts];
    nextDrafts.splice(index, 1);
    saveDraftsStore(nextDrafts);
    setStatusMessage("Local draft report discarded.");
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Delete a submitted report (Soft delete)
  const handleSoftDeleteSubmitted = async (reportId: string) => {
    try {
      await deleteFieldReport(reportId);
      setStatusMessage("Report soft-deleted. Moved to Deleted section.");
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (e) {
      console.error(e);
    }
  };

  // Recover/Restore a report from soft delete
  const handleRecoverReport = async (reportId: string) => {
    try {
      await recoverFieldReport(reportId);
      setStatusMessage("Report restored successfully back to live dashboard!");
      setTimeout(() => setStatusMessage(null), 3550);
    } catch (e) {
      console.error(e);
    }
  };

  // Permanently destroy a report from the database after popup confirmation
  const handlePermanentDelete = async (reportId: string) => {
    try {
      await permanentlyDeleteFieldReport(reportId);
      setReportToPermanentDelete(null);
      setStatusMessage("Report has been permanently deleted from database.");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e) {
      console.error(e);
      setStatusMessage("Failed to permanently delete report.");
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // List filter states
  const savedReports = reports.filter(r => !r.isDeleted);
  const deletedReports = reports.filter(r => r.isDeleted);

  return (
    <div className="max-w-xl mx-auto space-y-4 select-none pb-20">
      
      {/* Banner */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-150 dark:border-gray-800 p-4 transition-colors duration-200">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="font-display font-bold text-gray-950 dark:text-gray-100 text-lg leading-tight">
              {(user?.role === 'govt_analyst' || user?.role === 'intl_agency') ? "Reports" : "My Reports"}
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              {user?.role === "beneficiary" 
                ? "Manage reports, look up indicators & track neighborhood audits." 
                : "Manage and recover extreme poverty reports on the file nodes."
              }
            </p>
          </div>
          {user?.role !== "govt_analyst" && user?.role !== "intl_agency" && (
            <button 
              onClick={onNavigateToSubmit}
              className="flex items-center space-x-1 border border-orange-200 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/20 dark:border-orange-900/40 text-orange-600 text-xs font-bold py-2 px-3 rounded-lg active:scale-95 transition"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Submit Report</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/40 text-orange-700 dark:text-orange-300 rounded-xl p-3 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle className="h-4 w-4" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Sub tabs selector */}
      {user?.role !== "govt_analyst" && user?.role !== "intl_agency" && (
        <div className="grid grid-cols-3 gap-1 bg-gray-100/70 dark:bg-gray-950 rounded-xl p-1 border border-gray-150 dark:border-gray-850">
          {[
            { id: "drafts", label: "My Drafts", count: drafts.length, icon: PenTool },
            { id: "saved", label: "Saved Reports", count: savedReports.length, icon: CheckCircle },
            { id: "deleted", label: "Deleted", count: deletedReports.length, icon: Trash2 }
          ].map((subTab) => {
            const Icon = subTab.icon;
            const isActive = activeSubTab === subTab.id;
            return (
              <button
                key={subTab.id}
                onClick={() => setActiveSubTab(subTab.id as any)}
                className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  isActive 
                    ? "bg-white dark:bg-gray-900 text-orange-600 shadow-sm dark:text-white" 
                    : "text-gray-500 hover:text-gray-800 dark:hover:text-gray-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{subTab.label}</span>
                <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full ${
                  isActive ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50" : "bg-gray-200 text-gray-600 dark:bg-gray-850 dark:text-gray-400"
                }`}>
                  {subTab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Structured sorting control bar */}
      <div className="flex bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 p-3 rounded-xl items-center justify-between gap-2.5 text-xs">
        <span className="font-bold text-gray-700 dark:text-gray-300 font-sans">
          Sort Reports By
        </span>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="border border-gray-205 dark:border-gray-800 bg-white dark:bg-gray-950 text-gray-800 dark:text-gray-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold focus:outline-hidden focus:border-orange-500 cursor-pointer min-w-44 select-none"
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

      {/* Main Lists switcher */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500">
            <Loader2 className="h-8 w-8 animate-spin text-orange-600 mb-2" />
            <p className="text-xs font-mono">Syncing reporting ledger data...</p>
          </div>
        ) : (
          <>
            {/* Drafts Tab rendering */}
            {activeSubTab === "drafts" && (
              drafts.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-10 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 rounded-2xl text-center text-gray-500">
                  <Inbox className="h-10 w-10 text-gray-300 mb-2" />
                  <p className="text-xs font-bold text-gray-800 dark:text-gray-300">No temporary drafts found</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Offline inputs are captured here when you select "Save as Draft" in the report page.</p>
                </div>
              ) : (
                getSortedList(drafts.map((d, index) => ({ ...d, originalIndex: index }))).map((draft) => (
                  <div key={draft.originalIndex} className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 p-4 rounded-xl flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="bg-orange-50 dark:bg-orange-950/20 text-orange-600 border border-orange-100 dark:border-orange-900/40 text-[9px] font-bold font-mono px-2 py-0.5 rounded-sm uppercase mb-1">
                          {draft.incidentType}
                        </span>
                        <span className="text-[9px] text-gray-400 font-mono">Draft State</span>
                      </div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white mt-1">{draft.location}</p>
                      <p className="text-[11px] text-gray-650 dark:text-gray-300 mt-1 lines-clamp-3 italic">
                        "{draft.description || "No description provided."}"
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 border-t border-gray-50 dark:border-gray-850 pt-2 text-[10px] font-semibold text-gray-500">
                      <span>Submitter Name: {draft.submitterName || "Anonymous Representative"}</span>
                      <span>• Role: {draft.submitterRole || "CHW"}</span>
                    </div>
                    <div className="flex items-center justify-end space-x-2 border-t border-gray-50 dark:border-gray-850 pt-2.5">
                      <button
                        onClick={() => handleDeleteDraft(draft.originalIndex)}
                        className="flex items-center space-x-1 border border-red-200 bg-white hover:bg-red-50 text-red-655 text-[10.5px] font-bold px-2.5 py-1.5 rounded-lg active:scale-95 transition cursor-pointer dark:bg-gray-950 dark:border-red-905/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Discard</span>
                      </button>
                      <button
                        onClick={() => handlePublishDraft(draft.originalIndex)}
                        className="flex items-center space-x-1 border border-orange-550 bg-orange-600 text-white text-[10.5px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition cursor-pointer hover:bg-orange-700"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        <span>Publish to Cloud</span>
                      </button>
                    </div>
                  </div>
                ))
              )
            )}

            {/* Saved published reports view */}
            {activeSubTab === "saved" && (
              savedReports.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-10 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 rounded-2xl text-center text-gray-500">
                  <CheckCircle className="h-10 w-10 text-gray-300 mb-2" />
                  <p className="text-xs font-bold text-gray-800 dark:text-gray-300">No published reports submitted yet</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Use the Submit Report tab to capture real-time micro-level developments.</p>
                </div>
              ) : (
                getSortedList(savedReports).map((report) => (
                  <div 
                    key={report.reportId} 
                    onClick={() => {
                      recordAccess(report.reportId);
                      setSelectedDetailReport(report);
                    }}
                    className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-805 p-4 rounded-xl flex flex-col justify-between space-y-3 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    {editingReportId === report.reportId ? (
                      <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
                        <span className="text-[10px] font-bold font-mono text-orange-600 uppercase tracking-wider block">Editing Report Frame</span>
                        
                        <div>
                          <label className="block text-[9px] font-bold uppercase font-mono tracking-wider text-gray-500 mb-1">
                            Incident Category
                          </label>
                          <select
                            value={editIncidentType}
                            onChange={(e) => setEditIncidentType(e.target.value)}
                            className="w-full text-xs rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 p-2 text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-orange-500"
                          >
                            <option value="Water Access Failure">Water Access Failure</option>
                            <option value="Food Crisis Surge">Food Crisis Surge</option>
                            <option value="Sanitation Outbreak">Sanitation Outbreak</option>
                            <option value="Extreme Shelter Stress">Extreme Shelter Stress</option>
                            <option value="Clinic Supply Deficit">Clinic Supply Deficit</option>
                            <option value="Education Disruption">Education Disruption</option>
                            <option value="Theft">Theft</option>
                            <option value="Violence">Violence</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[9px] font-bold uppercase font-mono tracking-wider text-gray-500 mb-1">
                              Location / Area
                            </label>
                            <input
                              type="text"
                              value={editLocation}
                              onChange={(e) => setEditLocation(e.target.value)}
                              className="w-full text-xs rounded-lg border border-gray-200 bg-white dark:border-[#151d30] dark:bg-gray-950 p-2 text-gray-900 dark:text-gray-100"
                              placeholder="e.g. Kano Municipal"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold uppercase font-mono tracking-wider text-gray-500 mb-1">
                              Severity
                            </label>
                            <select
                              value={editSeverity}
                              onChange={(e) => setEditSeverity(e.target.value as any)}
                              className="w-full text-xs rounded-lg border border-gray-200 bg-white dark:border-[#151d30] dark:bg-gray-950 p-2 text-gray-900 dark:text-gray-100"
                            >
                              <option value="Critical">Critical</option>
                              <option value="High">High</option>
                              <option value="Medium">Medium</option>
                              <option value="Low">Low</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold uppercase font-mono tracking-wider text-gray-500 mb-1">
                            Report Description
                          </label>
                          <textarea
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            rows={3}
                            className="w-full text-xs rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 p-2 text-gray-900 dark:text-gray-100"
                            placeholder="Detail report text..."
                          />
                        </div>

                        <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100 dark:border-gray-850">
                          <button
                            type="button"
                            onClick={() => setEditingReportId(null)}
                            className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-300"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveReportEdit(report.reportId)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            Save changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <div className="flex justify-between items-start">
                            <div className="flex items-center space-x-2">
                              <span className="bg-green-50 dark:bg-green-950/20 text-green-650 border border-green-150 dark:border-green-905/30 text-[9px] font-bold font-mono px-2 py-0.5 rounded-sm uppercase">
                                {report.incidentType}
                              </span>
                              {report.channel && (
                                <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded border tracking-wider font-mono ${
                                  report.channel === "SMS" 
                                    ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200/30 text-blue-600 dark:text-blue-400" 
                                    : "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200/30 text-emerald-600 dark:text-emerald-400"
                                }`}>
                                  {report.channel} CHANNEL
                                </span>
                              )}
                            </div>
                            <span className="text-[9.5px] text-gray-400 font-mono">
                              {new Date(report.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-gray-900 dark:text-white mt-1 bg-gray-50 dark:bg-gray-950 p-1 px-1.5 rounded inline-block">
                            {report.location}
                          </p>
                          <p className="text-xs text-gray-650 dark:text-gray-300 mt-2 line-clamp-3">
                            {report.description}
                          </p>

                          {/* AI Vetted Assessment details inside the card */}
                          {report.aiAnalysis && user && (user.role === 'admin' || user.email === 'shalasare43@gmail.com') && (
                            <div className="mt-3 bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-850 p-2 rounded-lg">
                              <div className="flex items-center space-x-1 mb-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-orange-600" />
                                <span className="text-[9px] font-bold font-mono tracking-wider text-orange-600 uppercase">
                                  AI Risk Assessment Summary :
                                </span>
                              </div>
                              <p className="text-[10.5px] italic text-gray-500 leading-normal pl-2.5">
                                "{report.aiAnalysis}"
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between border-t border-gray-50 dark:border-gray-850 pt-2.5">
                          <div className="text-[9px] font-sans text-gray-400">
                            Node: <span className="font-mono text-[9px] text-gray-500 font-bold uppercase">{report.reportId.substring(0, 8)}</span>
                          </div>
                          <div className="flex items-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center space-x-1 px-2.5 py-1 rounded bg-gray-50 dark:bg-gray-850 text-gray-400 text-[10px] font-medium font-mono border border-gray-150 dark:border-gray-800">
                              <Shield className="h-3 w-3 text-emerald-500" />
                              <span>Cloud Lock</span>
                            </div>
                            {user?.role !== 'govt_analyst' && user?.role !== 'intl_agency' && (
                              <button
                                onClick={() => handleSoftDeleteSubmitted(report.reportId)}
                                className="flex items-center space-x-1 border border-pink-100 hover:bg-pink-50 text-pink-750 text-[10.5px] font-bold px-2.5 py-1.5 rounded-lg active:scale-95 transition cursor-pointer dark:bg-gray-950 dark:border-pink-905/30 hover:border-pink-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )
            )}

            {/* Deleted Section (Soft recycler bin) */}
            {activeSubTab === "deleted" && (
              deletedReports.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-10 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 rounded-2xl text-center text-gray-500">
                  <Archive className="h-10 w-10 text-gray-300 mb-2" />
                  <p className="text-xs font-bold text-gray-805 dark:text-gray-300">Recycle bin is empty</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">Soft-deleted items appear here and can be recovered/restored at any point.</p>
                </div>
              ) : (
                getSortedList(deletedReports).map((report) => (
                  <div key={report.reportId} className="bg-pink-50/10 dark:bg-pink-950/5 border border-pink-100 dark:border-pink-950/20 p-4 rounded-xl flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="bg-pink-50 dark:bg-pink-950/25 text-pink-750 border border-pink-100 text-[9px] font-bold font-mono px-2 py-0.5 rounded-sm uppercase">
                          {report.incidentType}
                        </span>
                        <span className="text-[9.5px] text-pink-700 font-mono">Deleted Stored Node</span>
                      </div>
                      <p className="text-xs font-bold text-gray-900 dark:text-white mt-1">{report.location}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 italic line-through">
                        "{report.description}"
                      </p>
                    </div>
                    <div className="flex items-center justify-end space-x-2 border-t border-pink-100/40 pt-2.5">
                      <button
                        onClick={() => handleRecoverReport(report.reportId)}
                        className="flex items-center space-x-1 border border-green-200 bg-white hover:bg-green-50 text-green-650 text-[10.5px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition cursor-pointer dark:bg-gray-950 dark:border-green-650/30"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-green-650" />
                        <span>Restore & Recover</span>
                      </button>
                      <button
                        onClick={() => setReportToPermanentDelete(report)}
                        className="flex items-center space-x-1 border border-red-200 bg-white hover:bg-red-50 text-red-650 hover:text-red-750 text-[10.5px] font-bold px-3 py-1.5 rounded-lg active:scale-95 transition cursor-pointer dark:bg-gray-950 dark:border-red-900/40"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        <span>Delete Permanently</span>
                      </button>
                    </div>
                  </div>
                ))
              )
            )}
          </>
        )}
      </div>

      {/* Clickable Report details view Modal dialog */}
      {selectedDetailReport && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none animate-fade-in" onClick={() => setSelectedDetailReport(null)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedDetailReport(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 font-bold p-1 cursor-pointer text-sm"
              title="Close Dialog"
            >
              ✕
            </button>
            
            <div className="border-b border-gray-100 dark:border-gray-850 pb-3">
              <span className="bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border border-green-150 dark:border-green-905/30 text-[10px] font-bold font-mono px-2 py-0.5 rounded-sm uppercase tracking-wide">
                {selectedDetailReport.incidentType}
              </span>
              <h3 className="font-display font-black text-gray-950 dark:text-gray-100 text-lg mt-2 leading-snug">
                {selectedDetailReport.location}
              </h3>
              <p className="text-[10px] font-mono text-gray-400 mt-1 uppercase">
                Reporting Node: {selectedDetailReport.reportId} • Date: {new Date(selectedDetailReport.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="space-y-4">
              {/* Description summary content */}
              <div>
                <h4 className="text-[10px] font-bold font-mono uppercase text-gray-500 tracking-wider mb-1.5">
                  COMMUNITY INCIDENT REPORT
                </h4>
                <div className="bg-gray-50 dark:bg-gray-950 p-4 rounded-xl border border-gray-150 dark:border-gray-850">
                  <p className="text-xs text-gray-800 dark:text-gray-200 leading-relaxed font-sans italic">
                    "{selectedDetailReport.description}"
                  </p>
                </div>
              </div>

              {/* Submitter details lookup */}
              <div className="border border-gray-150 dark:border-gray-800 p-4 rounded-xl space-y-3.5 bg-gray-50/50 dark:bg-gray-950/30">
                <h4 className="text-[10px] font-bold font-mono uppercase text-orange-600 tracking-wider pb-1.5 border-b border-gray-100 dark:border-gray-850 flex items-center space-x-1.5">
                  <User className="h-4 w-4 text-orange-500" />
                  <span>Submitter Identification Details</span>
                </h4>
                
                <div className="grid grid-cols-2 gap-3 text-xs leading-relaxed">
                  <div>
                    <span className="block text-gray-400 text-[9px] uppercase font-mono tracking-wide">Full Name</span>
                    <span className="font-bold text-gray-900 dark:text-gray-200">
                      {selectedDetailReport.submitterName || "Amina Garba (CHW)"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-gray-400 text-[9px] uppercase font-mono tracking-wide">Identifier Role</span>
                    <span className="font-bold text-gray-900 dark:text-gray-200 font-mono text-[11px]">
                      {selectedDetailReport.submitterRole || "Field Representative"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-gray-400 text-[9px] uppercase font-mono tracking-wide">Phone Number</span>
                    <span className="font-bold text-gray-900 dark:text-gray-200">
                      {selectedDetailReport.submitterPhone || "+234 803 123 4567"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-gray-400 text-[9px] uppercase font-mono tracking-wide">Email Address</span>
                    <span className="font-bold text-gray-900 dark:text-gray-200 truncate">
                      {selectedDetailReport.submitterEmail || "amina@vitadata.org"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Secure AI Audit logs for Admins/Developers only */}
              {selectedDetailReport.aiAnalysis && user && (user.role === 'admin' || user.email === 'shalasare43@gmail.com') && (
                <div className="border border-purple-200 dark:border-purple-900 p-4 rounded-xl space-y-1.5 bg-purple-55/15 dark:bg-purple-950/10">
                  <h4 className="text-[10px] font-bold font-mono uppercase text-purple-650 dark:text-purple-400 tracking-wider">
                    🤖 AI Cybernetic Audit Log Review (Administrative Only)
                  </h4>
                  <p className="text-xs text-purple-800 dark:text-purple-300 italic">
                    "{selectedDetailReport.aiAnalysis}"
                  </p>
                  <p className="text-[9.5px] text-gray-400 font-mono">
                    Audit categorization validation response: verifiedByAI: {String(selectedDetailReport.verifiedByAI)}
                  </p>
                </div>
              )}
            </div>

            {/* Bottom cancel tool */}
            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-850">
              <button
                type="button"
                onClick={() => setSelectedDetailReport(null)}
                className="px-4.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition select-none cursor-pointer active:scale-95 flex items-center"
              >
                Close Report Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete confirmation popup box */}
      {reportToPermanentDelete && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none animate-fade-in" onClick={() => setReportToPermanentDelete(null)}>
          <div 
            className="bg-white dark:bg-gray-900 border border-red-200 dark:border-red-950 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100/80 text-red-655 dark:bg-red-950/40 mb-2">
              <Trash2 className="h-6 w-6 stroke-[2] text-red-600" />
            </div>
            
            <div className="space-y-1">
              <h3 className="font-display font-bold text-gray-950 dark:text-gray-100 text-base">
                Delete Permanently?
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Are you absolutely sure you want to permanently delete this report for <span className="font-bold text-gray-900 dark:text-gray-105 font-mono text-[11px]">{reportToPermanentDelete.location}</span>? This action is irreversible.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => setReportToPermanentDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold transition cursor-pointer dark:bg-gray-900 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-850"
              >
                No, Keep
              </button>
              <button
                type="button"
                onClick={() => handlePermanentDelete(reportToPermanentDelete.reportId)}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
