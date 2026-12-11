export interface TourStep {
  targetSelector: string;
  title: string;
  description: string;
  placement?: "top" | "bottom" | "left" | "right" | "center";
  tabId?: string;       // Tab to activate automatically before highlighting this step
  subTabId?: string;    // Admin portal subtab to activate
}

export interface TourConfig {
  tourId: string;
  title: string;
  role: string;
  steps: TourStep[];
}

export const TOURS_REGISTRY: Record<string, TourConfig> = {
  // Role-Based Tours
  beneficiary: {
    tourId: "beneficiary",
    title: "Beneficiary Onboarding",
    role: "beneficiary",
    steps: [
      {
        targetSelector: "#nav-tab-field",
        title: "SUBMIT REPORT",
        description: "Use this feature to report food shortages, flooding, health concerns, and other community issues directly to responsive regional operatives.",
        placement: "right",
        tabId: "field"
      },
      {
        targetSelector: "#nav-tab-reports",
        title: "MY REPORTS",
        description: "View reports you have submitted and track their review status. You can see real-time updates and AI-vetted assessment logs.",
        placement: "right",
        tabId: "reports"
      },
      {
        targetSelector: "#nav-tab-alerts",
        title: "ALERTS",
        description: "Receive early warnings about critical environmental and health risks affecting your local area.",
        placement: "right",
        tabId: "alerts"
      }
    ]
  },
  contributor: {
    tourId: "contributor",
    title: "Ground Operative Tour",
    role: "contributor",
    steps: [
      {
        targetSelector: "#nav-tab-field",
        title: "SUBMIT SURVEYS",
        description: "Collect and log acute field vulnerability parameters. These direct inputs trigger our predictive alert systems.",
        placement: "right",
        tabId: "field"
      },
      {
        targetSelector: "#nav-tab-home",
        title: "LOCAL OVERVIEW",
        description: "Monitor real-time localized early warnings and vulnerability indices in your active work circles.",
        placement: "right",
        tabId: "home"
      },
      {
        targetSelector: "#nav-tab-reports",
        title: "SUBMISSION ARCHIVES",
        description: "Trace your historical reports, check AI validation outcomes, and update information as situations evolve.",
        placement: "right",
        tabId: "reports"
      }
    ]
  },
  analyst: {
    tourId: "analyst",
    title: "NGO & Agency Analyst Tour",
    role: "analyst",
    steps: [
      {
        targetSelector: "#nav-tab-home",
        title: "RISK DASHBOARD OVERVIEW",
        description: "Monitor community-level socioeconomic risk parameters, early warning logs, and dynamic indices maps.",
        placement: "right",
        tabId: "home"
      },
      {
        targetSelector: "#nav-tab-alerts",
        title: "ALERT MANAGEMENT",
        description: "Audit and verify active alert reports, log collaborative NGO intervention milestones, and publish field updates.",
        placement: "right",
        tabId: "alerts"
      },
      {
        targetSelector: "#nav-tab-map",
        title: "GEOSPATIAL HAZARD MAP",
        description: "Explore interactive grids displaying poverty levels, extreme weather layers, and predicted risk zones.",
        placement: "right",
        tabId: "map"
      }
    ]
  },
  govt_analyst: {
    tourId: "govt_analyst",
    title: "Government Analyst Telemetry",
    role: "govt_analyst",
    steps: [
      {
        targetSelector: "#nav-tab-home",
        title: "RISK ANALYTICS DASHBOARD",
        description: "Observe cross-municipal vulnerability markers, nutrition deficit scores, and automated disaster threshold indexes.",
        placement: "right",
        tabId: "home"
      },
      {
        targetSelector: "#nav-tab-map",
        title: "REGIONAL HEATMAP GRAPHICS",
        description: "Analyze highly detailed geographical overlays tracking poverty thresholds and historic risk clusters.",
        placement: "right",
        tabId: "map"
      },
      {
        targetSelector: "#nav-tab-upload",
        title: "BULK DATA INGESTION",
        description: "Import municipal spreadsheet datasets into our warning analytics servers for updated community risk profiles.",
        placement: "right",
        tabId: "upload"
      }
    ]
  },
  super_admin: {
    tourId: "super_admin",
    title: "Super Admin Deployment Guide",
    role: "super_admin",
    steps: [
      {
        targetSelector: "#nav-tab-home",
        title: "OPERATIONS MONITOR",
        description: "Access high-level command logs, global warnings status, and alert dispatch parameters in real-time.",
        placement: "right",
        tabId: "home"
      },
      {
        targetSelector: "#admin-subtab-monitoring",
        title: "SYSTEM HEALTH MONITORING",
        description: "Perform real-time diagnostics of client CPU, heap RAM memory profiles, and database collection locks.",
        placement: "bottom",
        tabId: "admin",
        subTabId: "monitoring"
      },
      {
        targetSelector: "#admin-subtab-users",
        title: "USER ACCESS MATRIX",
        description: "Manage security clearance privileges, review audit logs, and escalate verified ground CHW accounts.",
        placement: "bottom",
        tabId: "admin",
        subTabId: "users"
      }
    ]
  },
  whats_new: {
    tourId: "whats_new",
    title: "What's New in Local Area Forecasting",
    role: "all",
    steps: [
      {
        targetSelector: "#nav-tab-home",
        title: "LOCAL AREA RISK FORECASTING",
        description: "Identify emerging poverty hotspots up to 30 days in advance using deep temporal regression models. View trend prediction markers directly inside the Risk Dashboard map tools.",
        placement: "center",
        tabId: "home"
      }
    ]
  },

  // Page-Specific Feature Tours
  dashboard_tour: {
    tourId: "dashboard_tour",
    title: "Risk Dashboard Walkthrough",
    role: "all",
    steps: [
      {
        targetSelector: "#dashboard-stats-grid",
        title: "SUMMARY ANALYTICAL INDICES",
        description: "Track integrated food vulnerability indexes, active alarms, and historical report counts in real-time.",
        placement: "bottom",
        tabId: "home"
      },
      {
        targetSelector: "#dashboard-charts-panel",
        title: "SOCIOECONOMIC TREND ANALYSIS",
        description: "Observe spatial risk indices mapped beside historic trend charts showing local community hazard progressions.",
        placement: "top",
        tabId: "home"
      }
    ]
  },
  submit_report_tour: {
    tourId: "submit_report_tour",
    title: "Submit Survey Portal Tour",
    role: "all",
    steps: [
      {
        targetSelector: "#incident-type-selector-card",
        title: "INCIDENT TYPE SELECTION",
        description: "Select from pre-defined crisis categories including food shortage, flooding risk, and disease outbreak indicators.",
        placement: "bottom",
        tabId: "field"
      },
      {
        targetSelector: "#field-description-textarea",
        title: "SITUATIONAL LOGS",
        description: "Type concise context detailing the active stressors, affected counts, and specific neighborhood markers.",
        placement: "bottom",
        tabId: "field"
      },
      {
        targetSelector: "#field-submit-and-validate",
        title: "AI DISPATCH ROUTING",
        description: "Posting reports triggers on-board AI validation that leverages satellite telemetry indices for response dispatching.",
        placement: "top",
        tabId: "field"
      }
    ]
  },
  my_reports_tour: {
    tourId: "my_reports_tour",
    title: "Submission Archives Walkthrough",
    role: "all",
    steps: [
      {
        targetSelector: "#my-reports-list-panel",
        title: "SURVEY FEED RECORDS",
        description: "Review your submitted field logs, matching historical details, exact coordinates, and channel modes.",
        placement: "bottom",
        tabId: "reports"
      },
      {
        targetSelector: "#reports-ai-validation-detail",
        title: "AI DIAGNOSTICS DEBRIEF",
        description: "Audit automated assessment reports showing safety thresholds matching satellite database logs.",
        placement: "top",
        tabId: "reports"
      }
    ]
  },
  alerts_tour: {
    tourId: "alerts_tour",
    title: "Alerts & Intervention Tracker",
    role: "all",
    steps: [
      {
        targetSelector: "#active-warnings-stream",
        title: "SEVERE DANGER LOGS",
        description: "Read active critical threat warnings compiled across municipal centers. Action items display instantly.",
        placement: "bottom",
        tabId: "alerts"
      },
      {
        targetSelector: "#ngo-intervention-logger",
        title: "COLLABORATIVE TASKS",
        description: "Log field response activities, distribution logs, food drop completion, and safety vetting checkpoints.",
        placement: "top",
        tabId: "alerts"
      }
    ]
  },
  indicator_map_tour: {
    tourId: "indicator_map_tour",
    title: "Geospatial Hazard Map Tour",
    role: "all",
    steps: [
      {
        targetSelector: "#geospatial-risk-map",
        title: "SPATIAL RISK CHROMATOGRAPHY",
        description: "Examine colored territorial tiles depicting socioeconomic indexes, severe isolation levels, and crop dampness data.",
        placement: "bottom",
        tabId: "map"
      },
      {
        targetSelector: "#map-controls-layers",
        title: "OVERLAY DATA CONTROL",
        description: "Toggle on satellite flooding contours, spatial poverty indexes, and drought telemetry layers dynamically.",
        placement: "left",
        tabId: "map"
      }
    ]
  },
  settings_tour: {
    tourId: "settings_tour",
    title: "System Configuration Guide",
    role: "all",
    steps: [
      {
        targetSelector: "#theme-selector-mode",
        title: "ENVIRONMENT HIGHLIGHTING",
        description: "Adjust platform readability instantly with high-contrast accessibility tools and light/dark configurations.",
        placement: "bottom",
        tabId: "settings"
      },
      {
        targetSelector: "#trusted-browser-list",
        title: "BROWSER SESSIONS SECURITY",
        description: "Keep browser session logins secure by verifying trusted credentials and revoking stale access identifiers.",
        placement: "top",
        tabId: "settings"
      },
      {
        targetSelector: "#onboarding-tours-settings-section",
        title: "ON-DEMAND REPLAYS",
        description: "Refresh your operational learning curve at any time by triggering specialized role tours here.",
        placement: "top",
        tabId: "settings"
      }
    ]
  },
  user_management_tour: {
    tourId: "user_management_tour",
    title: "Admin Portal Walkthrough",
    role: "admin",
    steps: [
      {
        targetSelector: "#admin-subtab-users",
        title: "USER ACCESS MATRIX",
        description: "Manage security clearances, audit credentials, and assign administrative authorizations across the region.",
        placement: "bottom",
        tabId: "admin",
        subTabId: "users"
      },
      {
        targetSelector: "#admin-subtab-monitoring",
        title: "SYSTEM HEALTH METRICS",
        description: "Observe CPU loads, memory heap parameters, and real-time database sync health inside local telemetry pipelines.",
        placement: "bottom",
        tabId: "admin",
        subTabId: "monitoring"
      }
    ]
  },
  data_upload_portal_tour: {
    tourId: "data_upload_portal_tour",
    title: "Spreadsheet Bulk Ingestion Tour",
    role: "all",
    steps: [
      {
        targetSelector: "#bulk-drag-and-drop-target",
        title: "INGESTION CONTAINER",
        description: "Drag raw CSV/XLSX files directly here. Our AI models auto-detect and upload corresponding poverty metrics.",
        placement: "bottom",
        tabId: "upload"
      },
      {
        targetSelector: "#bulk-instructions-table",
        title: "FORMAT ENFORCEMENT GUIDE",
        description: "Verify columns correspond exactly to standard schemas: including exact Ward, Insecurity Levels, and households size.",
        placement: "top",
        tabId: "upload"
      }
    ]
  }
};
