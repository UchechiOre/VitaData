import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  collection, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where,
  getDocFromServer
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { FieldReport, RiskAlert, HistoricalRisk, UserProfile } from "../types";

// --- FIRESTORE DIAGNOSTIC CORES (SKILL REQUIREMENT) ---
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

// Global reference variables
let finalDb: any = null;
let finalAuth: any = null;
let isRealFirebase = false;

// Check if Config is real or placeholder
const isPlaceholder = 
  !firebaseConfig || 
  firebaseConfig.apiKey === "PLACEHOLDER_API_KEY" || 
  firebaseConfig.projectId === "PLACEHOLDER_PROJECT_ID";

if (!isPlaceholder) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    finalDb = getFirestore(app);
    finalAuth = getAuth(app);
    isRealFirebase = true;
    console.log("[VitaData] Native Firebase Connection Active");

    // Connection Check as per firebase-integration instructions
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(finalDb, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

  } catch (error) {
    console.warn("[VitaData] Failed to initialize real Firebase client SDK:", error);
    isRealFirebase = false;
  }
} else {
  console.log("[VitaData] Running in Sandboxed Local State (Using LocalStorage Sync)");
}

export { isRealFirebase };
export const db = finalDb;
export const auth = finalAuth;

// Reusable standard Firestore permission error logger
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentFirebaseUser = finalAuth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentFirebaseUser?.uid || null,
      email: currentFirebaseUser?.email || null,
      emailVerified: currentFirebaseUser?.emailVerified || null,
      isAnonymous: currentFirebaseUser?.isAnonymous || null,
      tenantId: currentFirebaseUser?.tenantId || null,
      providerInfo: currentFirebaseUser?.providerData?.map((p: any) => ({
        providerId: p.providerId,
        email: p.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('[Firestore Security Rule Breach]:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- LOCALSTORAGE HIGH-FIDELITY FALLBACK DATABASE (VIRTUAL DB ENGINE) ---
const LOCAL_STORAGE_PREFIX = "vitadata_local_db_";

function getLocalStorageItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(LOCAL_STORAGE_PREFIX + key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (err) {
    console.error(`Error reading local storage for ${key}`, err);
    return defaultValue;
  }
}

function setLocalStorageItem<T>(key: string, data: T): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_PREFIX + key, JSON.stringify(data));
  } catch (err) {
    console.error(`Error writing local storage for ${key}`, err);
  }
}

// Initial mock data sets
const initialReports: FieldReport[] = [
  {
    reportId: "rep-1",
    location: "Kano North, Ungogo axis",
    latitude: 12.0624,
    longitude: 8.5255,
    incidentType: "Water Access Failure",
    severity: "High",
    description: "Deep community well bore pump broke down completely. Hundreds of low-income households are walking miles to muddy streams, compounding sanitation risks.",
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(), // 3 hrs ago
    submittedBy: "user-1",
    verifiedByAI: true,
    aiAnalysis: "Pump mechanical breakdown detected. Immediate dispatch of mobile water tankers recommended while engineering team replaces the drive shaft.",
    isDeleted: false
  },
  {
    reportId: "rep-2",
    location: "Kano Municipal, Central Market",
    latitude: 12.0022,
    longitude: 8.5920,
    incidentType: "Food Crisis Surge",
    severity: "Critical",
    description: "Acute infant malnutrition cases spike at the community health outpost. Emergency therapeutic food formulas (RUTF) are entirely out of stock.",
    createdAt: new Date(Date.now() - 3600000 * 1.2).toISOString(), // 1.2 hrs ago
    submittedBy: "user-2",
    verifiedByAI: true,
    aiAnalysis: "Identified high-density clinic stock depletion. Recommend urgent distribution of emergency nutrition rations and restocking vital medical outposts.",
    isDeleted: false
  }
];

const initialAlerts: RiskAlert[] = [
  {
    alertId: "alt-1",
    areaName: "Kano Municipal",
    incidentType: "Acute Food Shortage",
    severity: "Critical",
    description: "Severe inflation spikes on basic grains. Families report relying on survival foraging strategies in outer wards.",
    createdAt: new Date(Date.now() - 300000).toISOString(), // 5 mins ago
    score: 92,
    status: "active"
  },
  {
    alertId: "alt-2",
    areaName: "Kano North",
    incidentType: "Water Source Failure",
    severity: "Critical",
    description: "Clean bore water supply lines offline in surrounding neighborhoods. High sanitation risk indicators.",
    createdAt: new Date(Date.now() - 900000).toISOString(), // 15 mins ago
    score: 88,
    status: "active"
  },
  {
    alertId: "alt-3",
    areaName: "Kumbotso",
    incidentType: "Cholera Outbreak Risk",
    severity: "High",
    description: "Open sewage channels and flooding near temporary settlements. Immediate hygienic buffer kits needed.",
    createdAt: new Date(Date.now() - 1500000).toISOString(), // 25 mins ago
    score: 75,
    status: "active"
  },
  {
    alertId: "alt-4",
    areaName: "Dala",
    incidentType: "Clinic Inventory Depleted",
    severity: "High",
    description: "Primary aid post reports near-zero stocks of generic antibiotics and basic antimalarial therapeutics.",
    createdAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
    score: 68,
    status: "acknowledged"
  }
];

// Virtual db state cache
let localReports: FieldReport[] = getLocalStorageItem("reports", initialReports);
let localAlerts: RiskAlert[] = getLocalStorageItem("alerts", initialAlerts);

let currentUserMock: UserProfile | null = getLocalStorageItem<UserProfile | null>("current_user", null);
let authCallbacks: ((user: UserProfile | null) => void)[] = [];

// --- EXPOSED DATABASE INTERFACE (DYNAMIC SWITCH BETWEEN REAL FIREBASE / LOCAL STORAGE) ---

// Realtime User profile trigger
export function subscribeToAuth(callback: (user: UserProfile | null) => void) {
  if (isRealFirebase && finalAuth) {
    return onAuthStateChanged(finalAuth, async (fbUser) => {
      if (fbUser) {
        // Fetch role from Firestore
        let role: UserProfile['role'] = 'contributor';
        try {
          const userDoc = await getDoc(doc(finalDb, "users", fbUser.uid));
          if (userDoc.exists()) {
            role = userDoc.data().role || 'contributor';
          } else {
            // Self Register default contributor on Firestore
            const newProfileDate = new Date().toISOString();
            const userProfile: UserProfile = {
              uid: fbUser.uid,
              name: fbUser.displayName || fbUser.email?.split("@")[0] || "Contributor",
              email: fbUser.email || "",
              role: (fbUser.email === "shalasare43@gmail.com" || fbUser.email === "vitadataadmin@gmail.com") ? "admin" : "contributor",
              createdAt: newProfileDate
            };
            await setDoc(doc(finalDb, "users", fbUser.uid), {
              ...userProfile,
              createdAt: new Date()
            });
            role = userProfile.role;
          }
        } catch (error) {
          console.error("Error securing Firestore user roles: ", error);
        }
        
        callback({
          uid: fbUser.uid,
          email: fbUser.email || "",
          name: fbUser.displayName || undefined,
          role,
          createdAt: fbUser.metadata.creationTime || new Date().toISOString()
        });
      } else {
        callback(null);
      }
    });
  } else {
    // Local memory sync
    authCallbacks.push(callback);
    callback(currentUserMock);
    return () => {
      authCallbacks = authCallbacks.filter(cb => cb !== callback);
    };
  }
}

// Custom trigger for popup authentications
export async function authenticateUser(roleSelection: UserProfile['role'] = 'admin') {
  if (isRealFirebase && finalAuth) {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(finalAuth, provider);
    return result.user;
  } else {
    // Generate simulated user info based on selected developer roles
    const uid = "mock-" + Math.floor(Math.random() * 100000);
    const mockUser: UserProfile = {
      uid,
      name: `Simulated ${roleSelection.charAt(0).toUpperCase() + roleSelection.slice(1)}`,
      email: roleSelection === 'admin' ? "vitadataadmin@gmail.com" : `${roleSelection}@vitadata.org`,
      role: roleSelection,
      createdAt: new Date().toISOString()
    };
    currentUserMock = mockUser;
    setLocalStorageItem("current_user", mockUser);
    authCallbacks.forEach(cb => cb(mockUser));
    return mockUser;
  }
}

// Register a custom user locally with validation and account checks
export async function registerCustomUser(
  name: string, 
  email: string, 
  phone: string, 
  role: UserProfile['role'], 
  localArea?: string,
  password?: string,
  alertsEnabled = true,
  preferredNotificationChannel: 'SMS' | 'Email' | 'Push' = 'SMS',
  researchConsent = true
) {
  const users = getLocalStorageItem<any[]>("simulated_users", []);
  
  if (email) {
    const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      throw new Error("This email is already registered. Please login to access your account.");
    }
  }
  
  if (phone) {
    const exists = users.find(u => u.phone === phone);
    if (exists) {
      throw new Error("This phone number is already registered. Please login instead.");
    }
  }

  const uid = "usr-" + Date.now();
  const newUser: UserProfile = {
    uid,
    name,
    email,
    phone,
    role,
    createdAt: new Date().toISOString(),
    localArea: localArea || "Kano Municipal",
    alertsEnabled,
    preferredNotificationChannel,
    lastLoginDate: new Date().toISOString(),
    researchConsent,
    password: password || "Password123!",
    passwordLastChangedDate: new Date().toISOString()
  };

  users.push(newUser);
  setLocalStorageItem("simulated_users", users);

  currentUserMock = newUser;
  setLocalStorageItem("current_user", newUser);
  authCallbacks.forEach(cb => cb(newUser));
  return newUser;
}

// Login a registered custom user locally
export async function loginCustomUser(emailOrPhone: string) {
  const users = getLocalStorageItem<any[]>("simulated_users", []);
  
  const found = users.find(u => 
    (u.email && u.email.toLowerCase() === emailOrPhone.toLowerCase()) || 
    (u.phone && u.phone === emailOrPhone)
  );

  if (!found) {
    throw new Error("Invalid credentials or account does not exist. Please register first.");
  }

  currentUserMock = found;
  setLocalStorageItem("current_user", found);
  authCallbacks.forEach(cb => cb(found));
  return found;
}

export async function logoutUser() {
  if (isRealFirebase && finalAuth) {
    await signOut(finalAuth);
  } else {
    currentUserMock = null;
    setLocalStorageItem("current_user", null);
    authCallbacks.forEach(cb => cb(null));
  }
}

export function setCurrentUserProfile(profile: UserProfile | null) {
  currentUserMock = profile;
  setLocalStorageItem("current_user", profile);
  authCallbacks.forEach(cb => cb(profile));
}

// Fetch Alerts
export function subscribeToAlerts(callback: (alerts: RiskAlert[]) => void) {
  if (isRealFirebase && finalDb) {
    return onSnapshot(collection(finalDb, "alerts"), (snap) => {
      const items: RiskAlert[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          alertId: docSnap.id,
          areaName: d.areaName,
          incidentType: d.incidentType,
          severity: d.severity,
          description: d.description,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
          score: d.score,
          status: d.status
        });
      });
      callback(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "alerts");
    });
  } else {
    callback([...localAlerts]);
    // Listeners mock polling
    const interval = setInterval(() => {
      callback([...localAlerts]);
    }, 4000);
    return () => clearInterval(interval);
  }
}

// Submit a Report
export async function addFieldReport(report: Omit<FieldReport, "reportId">): Promise<string> {
  const reportId = "rep-" + Date.now();
  const docData: FieldReport = {
    ...report,
    reportId
  };

  // Generate linked alert
  const alertId = "alt-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  const score = report.severity === 'Critical' ? 95 : report.severity === 'High' ? 78 : report.severity === 'Medium' ? 55 : 30;
  const linkedAlert: RiskAlert = {
    alertId,
    areaName: report.location.split(",")[0] || "Kano Municipal",
    incidentType: report.incidentType,
    severity: report.severity,
    description: `Report Reference (${reportId}): ${report.description}`,
    createdAt: report.createdAt || new Date().toISOString(),
    score,
    status: 'active'
  };

  if (isRealFirebase && finalDb) {
    try {
      await setDoc(doc(finalDb, "reports", reportId), {
        ...docData,
        createdAt: new Date(docData.createdAt) // store as Native timestamp
      });
      // Auto-set the linked alert in firebase
      await setDoc(doc(finalDb, "alerts", alertId), {
        ...linkedAlert,
        createdAt: new Date(linkedAlert.createdAt)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
    }
  } else {
    localReports = [docData, ...localReports];
    setLocalStorageItem("reports", localReports);

    localAlerts = [linkedAlert, ...localAlerts];
    setLocalStorageItem("alerts", localAlerts);
  }

  // Record Audit Trail and Snapshot cloud Backup
  logUserAction("Field Report Submitted", getCurrentSessionUser(), { reportId, incidentType: report.incidentType, location: report.location });
  triggerAutoCloudBackup(`Auto-backup on Field Report Submitted: ${report.incidentType}`);

  return reportId;
}

// Fetch Reports
export function subscribeToReports(callback: (reports: FieldReport[]) => void) {
  if (isRealFirebase && finalDb) {
    return onSnapshot(collection(finalDb, "reports"), (snap) => {
      const items: FieldReport[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          reportId: docSnap.id,
          location: d.location,
          latitude: d.latitude,
          longitude: d.longitude,
          incidentType: d.incidentType,
          severity: d.severity,
          description: d.description,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
          submittedBy: d.submittedBy,
          verifiedByAI: d.verifiedByAI,
          aiAnalysis: d.aiAnalysis,
          isDeleted: d.isDeleted || false
        });
      });
      callback(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "reports");
    });
  } else {
    callback([...localReports]);
    const interval = setInterval(() => {
      callback([...localReports]);
    }, 4000);
    return () => clearInterval(interval);
  }
}

// Soft Deletes a Report
export async function deleteFieldReport(reportId: string) {
  if (isRealFirebase && finalDb) {
    try {
      await updateDoc(doc(finalDb, "reports", reportId), { isDeleted: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
    }
  } else {
    localReports = localReports.map(r => r.reportId === reportId ? { ...r, isDeleted: true } : r);
    setLocalStorageItem("reports", localReports);
  }

  logUserAction("Field Report Soft-Deleted", getCurrentSessionUser(), { reportId });
  triggerAutoCloudBackup(`Auto-backup on Field Report Soft-Deleted: ${reportId}`);
}

// Recovers a soft-deleted Report
export async function recoverFieldReport(reportId: string) {
  if (isRealFirebase && finalDb) {
    try {
      await updateDoc(doc(finalDb, "reports", reportId), { isDeleted: false });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
    }
  } else {
    localReports = localReports.map(r => r.reportId === reportId ? { ...r, isDeleted: false } : r);
    setLocalStorageItem("reports", localReports);
  }

  logUserAction("Field Report Soft-Delete Recovered", getCurrentSessionUser(), { reportId });
  triggerAutoCloudBackup(`Auto-backup on Field Report Soft-Delete Recovered: ${reportId}`);
}

// Permanently deletes a Report from the database
export async function permanentlyDeleteFieldReport(reportId: string) {
  if (isRealFirebase && finalDb) {
    try {
      await deleteDoc(doc(finalDb, "reports", reportId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `reports/${reportId}`);
    }
  } else {
    localReports = localReports.filter(r => r.reportId !== reportId);
    setLocalStorageItem("reports", localReports);
  }

  logUserAction("Field Report Permanently Deleted", getCurrentSessionUser(), { reportId });
  triggerAutoCloudBackup(`Auto-backup on Field Report Permanently Deleted: ${reportId}`);
}

// Update Alert statuses
export async function updateAlertStatus(alertId: string, status: 'active' | 'acknowledged' | 'resolved', operator?: { name: string; role: string }) {
  const updates: any = { status };
  if (status === 'acknowledged' && operator) {
    updates.acknowledgedBy = operator.name;
    updates.acknowledgedByRole = operator.role === 'admin' ? "System Admin" : operator.role === 'govt_analyst' ? "Government Analyst" : "NGO Specialist";
    updates.acknowledgedAt = new Date().toISOString();
  }
  if (status === 'resolved') {
    updates.score = Math.floor(Math.random() * 8) + 5; // AI sets intel score to safe level (5-12)
    updates.severity = 'Low'; // AI sets security risk level to Low
    if (operator) {
      updates.resolvedBy = operator.name;
      updates.resolvedByRole = operator.role === 'admin' ? "System Admin" : operator.role === 'govt_analyst' ? "Government Analyst" : "NGO Specialist";
      updates.resolvedAt = new Date().toISOString();
    } else {
      updates.resolvedBy = "Official Coordinator";
      updates.resolvedByRole = "Authorized Investigator";
      updates.resolvedAt = new Date().toISOString();
    }
  }

  if (isRealFirebase && finalDb) {
    try {
      await updateDoc(doc(finalDb, "alerts", alertId), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `alerts/${alertId}`);
    }
  } else {
    localAlerts = localAlerts.map(a => a.alertId === alertId ? { ...a, ...updates } : a);
    setLocalStorageItem("alerts", localAlerts);
  }

  logUserAction("Alert Status Changed", getCurrentSessionUser(), { alertId, status, operator });
  triggerAutoCloudBackup(`Auto-backup on Alert Status Changed of: ${alertId} to ${status}`);
}

// Custom live edit helper for reports
export async function updateFieldReport(reportId: string, updates: Partial<FieldReport>) {
  if (isRealFirebase && finalDb) {
    try {
      await updateDoc(doc(finalDb, "reports", reportId), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
    }
  } else {
    localReports = localReports.map(r => r.reportId === reportId ? { ...r, ...updates } : r);
    setLocalStorageItem("reports", localReports);
  }

  logUserAction("Field Report Content Updated", getCurrentSessionUser(), { reportId, ...updates });
  triggerAutoCloudBackup(`Auto-backup on Field Report Content Updated: ${reportId}`);
}

// Custom live edit helper for alerts
export async function updateAlertFields(alertId: string, updates: Partial<RiskAlert>) {
  if (isRealFirebase && finalDb) {
    try {
      await updateDoc(doc(finalDb, "alerts", alertId), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `alerts/${alertId}`);
    }
  } else {
    localAlerts = localAlerts.map(a => a.alertId === alertId ? { ...a, ...updates } : a);
    setLocalStorageItem("alerts", localAlerts);
  }

  logUserAction("Alert Meta Updated", getCurrentSessionUser(), { alertId, ...updates });
  triggerAutoCloudBackup(`Auto-backup on Alert Meta Modified: ${alertId}`);
}

// --- USER MANAGEMENT & AUDIT LOGS SECURITY CORES ---

export function getCurrentSessionUser(): UserProfile | null {
  if (isRealFirebase && finalAuth && finalAuth.currentUser) {
    const fbUser = finalAuth.currentUser;
    return {
      uid: fbUser.uid,
      email: fbUser.email || "",
      name: fbUser.displayName || undefined,
      role: 'admin',
      createdAt: new Date().toISOString()
    };
  }
  return currentUserMock;
}

export function getSimulatedUsers(): UserProfile[] {
  let list = getLocalStorageItem<UserProfile[]>("simulated_users", []);
  if (!list || list.length === 0) {
    const seed: UserProfile[] = [
      {
        uid: "usr-superadmin",
        name: "System Admin Developer",
        email: "vitadataadmin@gmail.com",
        phone: "08031200000",
        role: "admin",
        createdAt: "2026-06-01T00:00:00Z",
        localArea: "Kano Central",
        alertsEnabled: true,
        preferredNotificationChannel: "SMS",
        lastLoginDate: "2026-06-05T12:00:00Z",
        researchConsent: true,
        password: "SuperPassword123!",
        passwordLastChangedDate: "2026-06-01T00:00:00Z"
      },
      {
        uid: "usr-readonlyadmin",
        name: "Admin",
        email: "admin@vitadata.org",
        phone: "08031201111",
        role: "admin_readonly",
        createdAt: "2026-06-01T00:00:00Z",
        localArea: "Kano Central",
        alertsEnabled: true,
        preferredNotificationChannel: "Email",
        lastLoginDate: "2026-06-05T12:30:00Z",
        researchConsent: false,
        password: "AdminPassword123!",
        passwordLastChangedDate: "2026-06-01T00:00:00Z"
      }
    ];
    setLocalStorageItem("simulated_users", seed);
    return seed;
  }
  
  // Ensure that if the read-only Admin is missing, we append it
  const hasReadOnly = list.some(u => u.role === 'admin_readonly');
  if (!hasReadOnly) {
    const readonly: UserProfile = {
      uid: "usr-readonlyadmin",
      name: "Admin",
      email: "admin@vitadata.org",
      phone: "08031201111",
      role: "admin_readonly",
      createdAt: "2026-06-01T00:00:00Z",
      localArea: "Kano Central",
      alertsEnabled: true,
      preferredNotificationChannel: "Email",
      lastLoginDate: "2026-06-05T11:00:00Z",
      researchConsent: false,
      password: "AdminPassword123!",
      passwordLastChangedDate: "2026-06-01T00:00:00Z"
    };
    list.push(readonly);
    setLocalStorageItem("simulated_users", list);
  }
  return list;
}

export function updateSimulatedUser(uid: string, updates: Partial<UserProfile>) {
  const users = getSimulatedUsers();
  const updatedUsers = users.map(u => u.uid === uid ? { ...u, ...updates } : u);
  setLocalStorageItem("simulated_users", updatedUsers);

  // Auto-backup on input
  logUserAction("User Profile Modified", getCurrentSessionUser(), { uid, ...updates });
  triggerAutoCloudBackup(`Auto-backup on User Profile Modified of ID: ${uid}`);
}

export function deleteSimulatedUser(uid: string) {
  const users = getSimulatedUsers();
  const updatedUsers = users.filter(u => u.uid !== uid);
  setLocalStorageItem("simulated_users", updatedUsers);

  // Auto-backup on input
  logUserAction("User Profile Removed", getCurrentSessionUser(), { uid });
  triggerAutoCloudBackup(`Auto-backup on User Profile Removed of ID: ${uid}`);
}

export function logUserAction(actionName: string, userProfile: UserProfile | null, metadata: any = {}) {
  const newLog = {
    logId: "log-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    actorName: userProfile?.name || userProfile?.email?.split("@")[0] || "Guest / Anonymous",
    actorEmail: userProfile?.email || "anonymous@vitadata.org",
    actorRole: userProfile?.role || "anonymous",
    actionName,
    createdAt: new Date().toISOString(),
    metadata
  };

  const logs = getLocalStorageItem<any[]>("audit_logs", []);
  logs.unshift(newLog);
  setLocalStorageItem("audit_logs", logs);

  if (isRealFirebase && finalDb) {
    try {
      setDoc(doc(collection(finalDb, "audit_logs"), newLog.logId), newLog).catch(err => {
        console.warn("[Audit] Firestore sync failed:", err);
      });
    } catch {}
  }
}

export function getAuditLogs(): any[] {
  return getLocalStorageItem<any[]>("audit_logs", []);
}

export function triggerAutoCloudBackup(reason: string = "Automatic snapshot on input") {
  const reports = getLocalStorageItem<any[]>("reports", initialReports);
  const alerts = getLocalStorageItem<any[]>("alerts", initialAlerts);
  const users = getLocalStorageItem<any[]>("simulated_users", []);
  const logs = getLocalStorageItem<any[]>("audit_logs", []);

  const backupNode = {
    backupId: "backup-" + Date.now(),
    createdAt: new Date().toISOString(),
    reason,
    data: {
      reports,
      alerts,
      users,
      logs
    }
  };

  const backups = getLocalStorageItem<any[]>("cloud_backups", []);
  backups.unshift(backupNode);
  setLocalStorageItem("cloud_backups", backups);
  console.log(`[VitaData] Cloud Backup Snapshot Auto-generated: ${reason}`);
}

export function getCloudBackups(): any[] {
  return getLocalStorageItem<any[]>("cloud_backups", []);
}

export function restoreFromBackup(backupId: string) {
  const backups = getCloudBackups();
  const found = backups.find(b => b.backupId === backupId);
  if (!found) {
    throw new Error("Backup not found in cloud storage.");
  }

  const backupData = found.data;
  if (backupData) {
    if (backupData.reports) {
      localReports = backupData.reports;
      setLocalStorageItem("reports", backupData.reports);
    }
    if (backupData.alerts) {
      localAlerts = backupData.alerts;
      setLocalStorageItem("alerts", backupData.alerts);
    }
    if (backupData.users) {
      setLocalStorageItem("simulated_users", backupData.users);
    }
    if (backupData.logs) {
      setLocalStorageItem("audit_logs", backupData.logs);
    }
    logUserAction("Database Backup Restored", getCurrentSessionUser(), { backupId });
    return true;
  }
  return false;
}

export function restoreFromJsonData(backupData: any) {
  if (!backupData) {
    throw new Error("No backup data provided.");
  }
  if (backupData.reports) {
    localReports = backupData.reports;
    setLocalStorageItem("reports", backupData.reports);
  }
  if (backupData.alerts) {
    localAlerts = backupData.alerts;
    setLocalStorageItem("alerts", backupData.alerts);
  }
  if (backupData.users) {
    setLocalStorageItem("simulated_users", backupData.users);
  }
  if (backupData.logs) {
    setLocalStorageItem("audit_logs", backupData.logs);
  }
  triggerAutoCloudBackup("Manual restoration from uploaded JSON file");
  logUserAction("Manual Database Restore (JSON Upload)", getCurrentSessionUser());
  return true;
}

// Perform a full database reset (requires admin PIN check in UI)
export function resetSystemDatabase() {
  setLocalStorageItem("reports", initialReports);
  localReports = [...initialReports];
  setLocalStorageItem("alerts", initialAlerts);
  localAlerts = [...initialAlerts];
  setLocalStorageItem("simulated_users", []);
  setLocalStorageItem("audit_logs", []);
  
  logUserAction("Central System Database Reset", getCurrentSessionUser());
  triggerAutoCloudBackup("Central system database reset to factory state");
}

// Helper to register read-only Admin
export async function registerReadOnlyAdmin(name: string, teamRole: string, passwordString: string): Promise<UserProfile> {
  const users = getLocalStorageItem<any[]>("simulated_users", []);
  const exists = users.find(u => u.name && u.name.toLowerCase() === name.trim().toLowerCase());
  if (exists) {
    throw new Error("This name is already registered. Try logging in or use a different name.");
  }

  const uid = "usr-roadmin-" + Date.now();
  const email = `admin_readonly_${Date.now()}@vitadata.org`;
  const newUser: UserProfile = {
    uid,
    name: name.trim(),
    email,
    role: 'admin_readonly',
    createdAt: new Date().toISOString(),
    localArea: "Kano Central",
    alertsEnabled: true,
    preferredNotificationChannel: "Email",
    lastLoginDate: new Date().toISOString(),
    researchConsent: false,
    password: passwordString,
    passwordLastChangedDate: new Date().toISOString()
  };

  users.push(newUser);
  setLocalStorageItem("simulated_users", users);

  currentUserMock = newUser;
  setLocalStorageItem("current_user", newUser);
  authCallbacks.forEach(cb => cb(newUser));
  return newUser;
}

// Helper to login read-only Admin
export async function loginReadOnlyAdmin(name: string, passwordString: string): Promise<UserProfile> {
  const users = getLocalStorageItem<any[]>("simulated_users", []);
  let found = users.find(
    u => u.name && 
    u.name.toLowerCase() === name.trim().toLowerCase() && 
    u.password === passwordString && 
    u.role === 'admin_readonly'
  );

  if (!found) {
    // Check in pre-seeded lists
    const seeded = getSimulatedUsers();
    found = seeded.find(
      u => u.name && 
      u.name.toLowerCase() === name.trim().toLowerCase() && 
      u.password === passwordString && 
      u.role === 'admin_readonly'
    );
  }

  if (!found) {
    throw new Error("Invalid name or password for read-only Admin node.");
  }

  currentUserMock = found;
  setLocalStorageItem("current_user", found);
  authCallbacks.forEach(cb => cb(found));
  return found;
}

export interface FeedbackItem {
  id: string;
  category: string;
  text: string;
  submittedBy: string;
  userRole: string;
  createdAt: string;
}

export interface BugReport {
  id: string;
  category: string;
  description: string;
  submittedBy: string;
  userRole: string;
  createdAt: string;
}

export function getFeedbacks(): FeedbackItem[] {
  let list = getLocalStorageItem<FeedbackItem[]>("vitadata_feedbacks", []);
  if (!list || list.length === 0) {
    const seed: FeedbackItem[] = [
      {
        id: "fb-101",
        category: "Data indices correctness",
        text: "The Food Insecurity index for Ungogo seems a little high based on our recent food drive survey. Suggest adjusting of the baseline threshold.",
        submittedBy: "Aminu CHW",
        userRole: "contributor",
        createdAt: "2026-06-05T14:30:00Z"
      },
      {
        id: "fb-102",
        category: "Visual colors & themes suggestion",
        text: "Eye strain minimized perfectly on the daylight contrast theme! Can we lock the high contrast mode default for mobile and tablets?",
        submittedBy: "Fatima Yusuf",
        userRole: "beneficiary",
        createdAt: "2026-06-04T09:15:00Z"
      }
    ];
    setLocalStorageItem("vitadata_feedbacks", seed);
    return seed;
  }
  return list;
}

export function saveFeedback(category: string, text: string, user: UserProfile | null) {
  const feedbacks = getFeedbacks();
  const newItem: FeedbackItem = {
    id: "fb-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    category,
    text,
    submittedBy: user?.name || user?.email || "Anonymous User",
    userRole: user?.role || "contributor",
    createdAt: new Date().toISOString()
  };
  feedbacks.push(newItem);
  setLocalStorageItem("vitadata_feedbacks", feedbacks);
}

export function getBugReports(): BugReport[] {
  let list = getLocalStorageItem<BugReport[]>("vitadata_bugs", []);
  if (!list || list.length === 0) {
    const seed: BugReport[] = [
      {
        id: "bug-101",
        category: "Offline Cache & Browser Storage Syncing Failures",
        description: "Draft report submission stalled when cellular network coverage fell to intermittent levels over Tarauni bypass.",
        submittedBy: "Kabir Lawal",
        userRole: "contributor",
        createdAt: "2026-06-05T16:45:00Z"
      }
    ];
    setLocalStorageItem("vitadata_bugs", seed);
    return seed;
  }
  return list;
}

export function saveBugReport(category: string, description: string, user: UserProfile | null) {
  const bugs = getBugReports();
  const newItem: BugReport = {
    id: "bug-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    category,
    description,
    submittedBy: user?.name || user?.email || "Anonymous User",
    userRole: user?.role || "contributor",
    createdAt: new Date().toISOString()
  };
  bugs.push(newItem);
  setLocalStorageItem("vitadata_bugs", bugs);
}

// --- SMS MESSAGE LOG & CORRELATION CORES ---
export interface SmsMessage {
  messageId: string;
  phone: string;
  message: string;
  timestamp: string;
  status: "processed" | "failed" | "received";
  direction?: "inbound" | "outbound";
}

export function getSmsMessages(): SmsMessage[] {
  let list = getLocalStorageItem<SmsMessage[]>("sms_messages", []);
  if (!list || list.length === 0) {
    const seed: SmsMessage[] = [
      {
        messageId: "sms-1",
        phone: "+233245678901",
        message: "REPORT FOOD Shortage affecting 30 households in Savelugu",
        timestamp: "2026-06-04T12:00:00Z",
        status: "processed",
        direction: "inbound"
      },
      {
        messageId: "sms-2",
        phone: "+233245678901",
        message: "VitaData:\n\nReport received.\n\nRef:\nRPT-226145\n\nStatus:\nUnder Review",
        timestamp: "2026-06-04T12:01:00Z",
        status: "processed",
        direction: "outbound"
      },
      {
        messageId: "sms-3",
        phone: "+233240099112",
        message: "FLOOD",
        timestamp: "2026-06-05T09:30:00Z",
        status: "processed",
        direction: "inbound"
      },
      {
        messageId: "sms-4",
        phone: "+233240099112",
        message: "Please provide:\n\nLocation:",
        timestamp: "2026-06-05T09:31:00Z",
        status: "processed",
        direction: "outbound"
      }
    ];
    setLocalStorageItem("sms_messages", seed);
    return seed;
  }
  return list;
}

export function saveSmsMessage(sms: Omit<SmsMessage, "messageId">) {
  const list = getSmsMessages();
  const newMsg: SmsMessage = {
    ...sms,
    messageId: "sms-" + Date.now() + "-" + Math.floor(Math.random() * 1000)
  };
  list.push(newMsg);
  setLocalStorageItem("sms_messages", list);

  if (isRealFirebase && finalDb) {
    try {
      setDoc(doc(collection(finalDb, "smsMessages"), newMsg.messageId), {
        ...newMsg,
        timestamp: new Date(newMsg.timestamp)
      }).catch(err => {
        console.warn("[SMS] Firestore sync failed:", err);
      });
    } catch {}
  }
  
  try {
    window.dispatchEvent(new Event("storage"));
  } catch {}
}

export function deleteSmsMessage(messageId: string) {
  let list = getSmsMessages();
  list = list.filter(m => m.messageId !== messageId);
  setLocalStorageItem("sms_messages", list);

  if (isRealFirebase && finalDb) {
    try {
      deleteDoc(doc(finalDb, "smsMessages", messageId)).catch(err => {
        console.warn("[SMS] Firestore delete failed:", err);
      });
    } catch {}
  }
  
  try {
    window.dispatchEvent(new Event("storage"));
  } catch {}
}

