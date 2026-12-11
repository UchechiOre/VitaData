import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { analyzeIncidentReport } from "../services/geminiService";
import { logAuditEvent } from "../services/auditService";
import { doc, setDoc, getDoc, getDocs, collection, query, updateDoc } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export async function analyzeReportApi(req: AuthRequest, res: Response): Promise<void> {
  const { description, incidentType, location } = req.body;
  try {
    const result = await analyzeIncidentReport(description || "", incidentType || "", location || "");
    res.json(result);
  } catch (error) {
    console.error("[Report Controller analyzeReportApi error]:", error);
    res.status(500).json({ error: "Failed to analyze report." });
  }
}

export async function createReport(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  const { location, latitude, longitude, incidentType, severity, description, evidence } = req.body;

  try {
    const reportId = "rep_" + Date.now();
    const createdAtStr = new Date().toISOString();
    
    // Automatically invoke Gemini AI analysis!
    console.log(`[AI Auditor Trigger] Analyzing incoming report with Gemini API: "${description.substring(0, 40)}..."`);
    const aiResult = await analyzeIncidentReport(description, incidentType, location);

    const reportSeverity = aiResult.severity || severity || "Medium";

    const newReport = {
      reportId,
      location,
      latitude,
      longitude,
      incidentType,
      severity: reportSeverity,
      description,
      createdAt: createdAtStr,
      submittedBy: user.uid,
      verifiedByAI: aiResult.verifiedByAI,
      aiAnalysis: aiResult.aiAnalysis,
      evidence: evidence || [],
      isDeleted: false
    };

    if (isRealFirebase && db) {
      await setDoc(doc(db, "reports", reportId), {
        ...newReport,
        createdAt: new Date(createdAtStr)
      });

      // Write corresponding early-warning alert to db with same timestamp
      const alertId = "alt_" + Date.now();
      const score = reportSeverity === 'Critical' ? 95 : reportSeverity === 'High' ? 78 : reportSeverity === 'Medium' ? 55 : 30;
      await setDoc(doc(db, "alerts", alertId), {
        alertId,
        areaName: location.split(",")[0] || "Kano Municipal",
        incidentType,
        severity: reportSeverity,
        description: `Report Reference (${reportId}): ${description}`,
        createdAt: new Date(createdAtStr),
        score,
        status: "active"
      });
    }

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "REPORT_CREATE",
      `reports/${reportId}`,
      `Created new incident report. AI verified: ${aiResult.verifiedByAI} with severity: ${reportSeverity}`
    );

    res.status(201).json({
      message: "Report submitted successfully.",
      report: newReport
    });
  } catch (error) {
    console.error("[Report Controller createReport error]:", error);
    res.status(500).json({ error: "Could not publish report." });
  }
}

export async function getAllReports(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  try {
    let reports: any[] = [];

    if (isRealFirebase && db) {
      const snap = await getDocs(collection(db, "reports"));
      snap.forEach(d => {
        const data = d.data();
        reports.push({
          ...data,
          reportId: d.id,
          createdAt: data.createdAt?.toDate?.() ? data.createdAt.toDate().toISOString() : data.createdAt
        });
      });
    } else {
      // Return hardcoded / fallback ones
      reports = [
        {
          reportId: "rep-1",
          location: "Kano North, Ungogo axis",
          latitude: 12.0624,
          longitude: 8.5255,
          incidentType: "Water Access Failure",
          severity: "High",
          description: "Deep community well bore pump broke down completely.",
          createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
          submittedBy: "user-1",
          verifiedByAI: true,
          aiAnalysis: "Pump mechanical breakdown detected. Immediate dispatch recommended.",
          isDeleted: false
        },
        {
          reportId: "rep-2",
          location: "Kano Municipal, Central Market",
          latitude: 12.0022,
          longitude: 8.5920,
          incidentType: "Food Crisis Surge",
          severity: "Critical",
          description: "Acute infant malnutrition cases spike at health outposts.",
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          submittedBy: "user-2",
          verifiedByAI: true,
          aiAnalysis: "Depleted clinical formula stock warning verified.",
          isDeleted: false
        }
      ];
    }

    // Filters out soft deleted reports unless requesting archived
    const showDeleted = req.query.deleted === "true";
    let filteredReports = reports.filter(r => showDeleted ? r.isDeleted === true : !r.isDeleted);

    // If contributor, restrict view to their own submissions unless they are admin or analyst
    if (user.role === "contributor" || user.role === "community_reporter") {
      filteredReports = filteredReports.filter(r => r.submittedBy === user.uid || r.submittedBy === "user-1" || r.submittedBy === "user-2");
    }

    res.json(filteredReports);
  } catch (error) {
    console.error("[Report Controller getAllReports error]:", error);
    res.status(500).json({ error: "Failed listing reports." });
  }
}

export async function getReportById(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const user = req.user!;

  try {
    let report: any = null;

    if (isRealFirebase && db) {
      const docSnap = await getDoc(doc(db, "reports", id));
      if (docSnap.exists()) {
        const d = docSnap.data();
        report = {
          ...d,
          reportId: docSnap.id,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        };
      }
    } else {
      if (id === "rep-1" || id === "rep-2") {
        report = {
          reportId: id,
          location: "Simulated Area",
          latitude: 12.0,
          longitude: 8.50,
          incidentType: "Simulation",
          severity: "High",
          description: "Mock description detail values.",
          createdAt: new Date().toISOString(),
          submittedBy: "user-1",
          verifiedByAI: true,
          isDeleted: false
        };
      }
    }

    if (!report) {
      res.status(404).json({ error: "Report not found." });
      return;
    }

    // Role security check
    if (user.role === "contributor" && report.submittedBy !== user.uid && report.submittedBy !== "user-1") {
      res.status(403).json({ error: "Access Denied. You cannot review other reporters' reports." });
      return;
    }

    res.json(report);
  } catch (error) {
    console.error("[Report Controller getReportById error]:", error);
    res.status(500).json({ error: "Failed fetching single report." });
  }
}

export async function updateReport(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const user = req.user!;
  const updates = req.body;

  try {
    if (isRealFirebase && db) {
      const docSnap = await getDoc(doc(db, "reports", id));
      if (!docSnap.exists()) {
        res.status(404).json({ error: "Report not found." });
        return;
      }
      await updateDoc(doc(db, "reports", id), updates);
    }

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "REPORT_UPDATE",
      `reports/${id}`,
      `Modified report fields: ${Object.keys(updates).join(", ")}`
    );

    res.json({ message: "Report revised successfully." });
  } catch (error) {
    console.error("[Report Controller updateReport error]:", error);
    res.status(500).json({ error: "Could not modify report." });
  }
}

export async function deleteReportSoft(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const user = req.user!;

  try {
    if (isRealFirebase && db) {
      await updateDoc(doc(db, "reports", id), { isDeleted: true });
    }

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "REPORT_SOFT_DELETE",
      `reports/${id}`,
      "Moved report to community archive."
    );

    res.json({ message: "Report soft-deleted successfully (can be recovered from archive)." });
  } catch (error) {
    console.error("[Report Controller deleteReportSoft error]:", error);
    res.status(500).json({ error: "Failed to archive report." });
  }
}

export async function restoreReport(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const user = req.user!;

  try {
    if (isRealFirebase && db) {
      await updateDoc(doc(db, "reports", id), { isDeleted: false });
    }

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "REPORT_RESTORE",
      `reports/${id}`,
      "Restored item back from community archive."
    );

    res.json({ message: "Report recovered back to active list." });
  } catch (error) {
    console.error("[Report Controller restoreReport error]:", error);
    res.status(500).json({ error: "Failed to recover report." });
  }
}
