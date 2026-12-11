export interface UserProfile {
  uid: string;
  email: string;
  name?: string;
  phone?: string;
  role: 'admin' | 'admin_readonly' | 'govt_analyst' | 'intl_agency' | 'analyst' | 'contributor' | 'beneficiary';
  createdAt: string;
  localArea?: string; // Indicating administrative location
  isDeactivated?: boolean;
  alertsEnabled?: boolean;
  preferredNotificationChannel?: 'SMS' | 'Email' | 'Push';
  lastLoginDate?: string;
  researchConsent?: boolean;
  password?: string;
  passwordLastChangedDate?: string;
}

export type SeverityType = 'Critical' | 'High' | 'Medium' | 'Low';

export interface FieldReport {
  reportId: string;
  location: string;
  latitude: number;
  longitude: number;
  incidentType: string;
  severity: SeverityType;
  description: string;
  createdAt: string;
  submittedBy: string;
  verifiedByAI: boolean;
  aiAnalysis?: string;
  evidence?: string[];
  isDeleted?: boolean;
  submitterName?: string;
  submitterRole?: string;
  submitterPhone?: string;
  submitterEmail?: string;
  channel?: "USSD" | "SMS" | "Web";
}

export interface RiskAlert {
  alertId: string;
  areaName: string;
  incidentType: string;
  severity: SeverityType;
  description: string;
  createdAt: string;
  score: number;
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledgedBy?: string;
  acknowledgedByRole?: string;
  acknowledgedAt?: string;
  resolvedBy?: string;
  resolvedByRole?: string;
  resolvedAt?: string;
}

export interface HistoricalRisk {
  riskId: string;
  areaName: string;
  date: string;
  foodSecurity: number;
  health: number;
  education: number;
  income: number;
  overallRisk: number;
}

export type TabType = 'home' | 'reports' | 'field' | 'alerts' | 'profile' | 'upload' | 'settings' | 'admin' | 'map' | 'notifications';

export interface DashboardStats {
  avgRiskScore: number;
  avgRiskScoreDelta: number;
  areasMonitoredCount: number;
  activeAlertsCount: number;
  criticalAlertsCount: number;
  reportsTodayCount: number;
  reportsTodayDelta: number;
  aiVerifiedCount: number;
  aiVerifiedPercent: number;
  freshnessPercent: number;
}
