import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  Smartphone, Phone, X, RefreshCw, Check, 
  Wifi, ShieldAlert, Signal, Battery, Delete,
  MessageSquare, Send, Globe, Mail, User, Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { addFieldReport, getSimulatedUsers, getSmsMessages, saveSmsMessage, SmsMessage, deleteSmsMessage } from "../lib/firebase";
import { UserProfile, SeverityType } from "../types";

// Supported USSD languages
const USSD_LANGUAGES = [
  { id: "1", name: "English", greet: "Welcome", cancel: "Cancel", exit: "Exit" },
  { id: "2", name: "Hausa", greet: "Barka da zuwa", cancel: "Soke", exit: "Fita" },
  { id: "3", name: "French", greet: "Bienvenue", cancel: "Annuler", exit: "Quitter" },
  { id: "4", name: "Arabic", greet: "مرحباً", cancel: "إلغاء", exit: "خروج" },
  { id: "5", name: "Yoruba", greet: "Kaabo", cancel: "Wagbale", exit: "Jade" },
  { id: "6", name: "Igbo", greet: "Nnọọ", cancel: "Kagbuo", exit: "Pụọ" }
];

interface UssdSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
}

export default function UssdSimulator({ isOpen, onClose, currentUser }: UssdSimulatorProps) {
  // Check if simulated user is set state-wise
  const [isDismissed, setIsDismissed] = useState(() => {
    return localStorage.getItem("vitadata_ussd_dismissed") === "true";
  });

  const handleDismissLauncher = (e: React.MouseEvent) => {
    e.stopPropagation();
    localStorage.setItem("vitadata_ussd_dismissed", "true");
    setIsDismissed(true);
  };

  const isProduction = useMemo(() => {
    const host = window.location.hostname;
    // Hide the testing simulator launch badge completely in non-dev/production environments
    return host !== "localhost" && !host.includes("ais-dev") && !host.includes("ais-pre") && !host.includes("127.0.0.1");
  }, []);

  // Simulator Active App: "dialer" | "sms"
  const [activeApp, setActiveApp] = useState<"dialer" | "sms">("dialer");
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === "class") {
          setIsDark(document.documentElement.classList.contains("dark"));
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, []);

  // Mobile Phone Dialing and Connection State
  const [dialString, setDialString] = useState("*347*88*1#");
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [mmiError, setMmiError] = useState<string | null>(null);
  
  // USSD State Machine Flow Steps
  const [ussdStep, setUssdStep] = useState<
    | "welcome"
    | "login_phone"
    | "login_pin"
    | "register_phone"
    | "register_pin"
    | "register_role"
    | "register_local_area"
    | "language_selection"
    | "role_menu"
    | "submit_incident_select"
    | "submit_description"
    | "submit_affected"
    | "submit_confirm"
    | "submit_complete"
    | "community_alerts"
    | "alert_detail"
    | "chw_assigned_area"
    | "ngo_risk_status"
    | "ngo_daily_summary"
    | "gov_high_risk_areas"
    | "gov_summary_stats"
    | "intl_risk_summary"
    | "intl_situation_report"
    | "admin_system_status"
    | "admin_user_count"
    | "admin_active_alerts"
    | "help_screen"
    | "my_reports_list"
  >("welcome");

  // USSD Interactive Values
  const [ussdInput, setUssdInput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState(USSD_LANGUAGES[0]); 
  const [loggedUssdUser, setLoggedUssdUser] = useState<any | null>(null);

  // Forms registration details
  const [regPhone, setRegPhone] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regRole, setRegRole] = useState<{ label: string; key: string } | null>(null);
  const [regArea, setRegArea] = useState("");

  // Crime or humanitarian incidence detail inputs
  const [reportIncidentType, setReportIncidentType] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  const [reportAffected, setReportAffected] = useState(0);

  // Focus and details selected
  const [viewingAlertIndex, setViewingAlertIndex] = useState<number | null>(null);

  // Local simulated accounts mapping
  const [simulatedUsers, setSimulatedUsers] = useState<UserProfile[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);

  // SMS Sandbox States
  const [smsMessages, setSmsMessages] = useState<SmsMessage[]>([]);
  const [smsInput, setSmsInput] = useState("");
  const [smsSenderNumber, setSmsSenderNumber] = useState("+233245678901");
  const [smsLang, setSmsLang] = useState("en");
  const [smsSessionStates, setSmsSessionStates] = useState<Record<string, { step: 'await_location' | 'await_affected', category: string, location?: string }>>({});

  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Synchronise stored users or fallback standard
  const loadDataState = () => {
    try {
      const storedUsers = localStorage.getItem("vitadata_local_db_simulated_users");
      const usersList = storedUsers ? JSON.parse(storedUsers) : getSimulatedUsers();
      
      const mapPins = usersList.map((u: any) => ({
        ...u,
        phone: u.phone || "0803120" + Math.floor(Math.random() * 9000 + 1000),
        ussdPin: u.ussdPin || "1234"
      }));
      setSimulatedUsers(mapPins);

      if (!storedUsers) {
        localStorage.setItem("vitadata_local_db_simulated_users", JSON.stringify(mapPins));
      }

      setAlerts(JSON.parse(localStorage.getItem("vitadata_local_db_alerts") || "[]"));
      setReports(JSON.parse(localStorage.getItem("vitadata_local_db_reports") || "[]"));
      setSmsMessages(getSmsMessages());
    } catch {
      setSimulatedUsers([]);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDataState();
    }
  }, [isOpen]);

  // Sync SMS log if storage event updates
  useEffect(() => {
    const handleStorageUpdate = () => {
      setSmsMessages(getSmsMessages());
    };
    window.addEventListener("storage", handleStorageUpdate);
    return () => window.removeEventListener("storage", handleStorageUpdate);
  }, []);

  // Handle auto scroll-to-bottom for high fidelity SMS window
  useEffect(() => {
    if (activeApp === "sms") {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [smsMessages, activeApp]);

  // Handle global keyboard trigger (*347*88*1#) to open USSD Phone emulator
  useEffect(() => {
    if (isProduction) return; // Completely disabled in production/deployed environments
    let inputSeq = "";
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting active form inputs
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      const key = e.key;
      if (["*", "#", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(key)) {
        inputSeq += key;
        // Check if either of our standard dial code endings gets completed
        if (inputSeq.includes("*347*88*1#") || inputSeq.endsWith("*347*88*1#")) {
          if (!isOpen) {
            onClose(); // Toggles showUssdSim in App.tsx to true
          }
          inputSeq = "";
        }
        if (inputSeq.length > 25) {
          inputSeq = inputSeq.slice(-15);
        }
      } else if (key !== "Shift" && key !== "Control" && key !== "Alt") {
        inputSeq = "";
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, isProduction]);

  // Execute green CALL button dial action
  const handleDial = () => {
    setMmiError(null);
    const cleaned = dialString.trim().replace(/\s/g, "");
    if (cleaned === "34700" || cleaned.includes("34700")) {
      setActiveApp("sms");
      setDialString("");
    } else if (cleaned.startsWith("*347")) {
      setIsConnecting(true);
      setTimeout(() => {
        setIsConnecting(false);
        setIsSessionActive(true);
        setUssdStep("welcome");
        setUssdInput("");
      }, 900);
    } else {
      setMmiError("MMI Code Error.\nDial *347*88*1# to start USSD,\nor dial 34700 for SMS.");
    }
  };

  // Gracefully clear active phone session
  const exitSession = () => {
    setIsSessionActive(false);
    setIsConnecting(false);
    setUssdStep("welcome");
    setLoggedUssdUser(null);
    setUssdInput("");
    setMmiError(null);
  };

  // Keyboard button keystroke
  const handleKeypadPress = (val: string) => {
    if (isSessionActive) {
      setUssdInput(prev => prev + val);
    } else {
      setDialString(prev => prev + val);
    }
  };

  // Simulates keyboard backspace clear
  const handleBackspace = () => {
    if (isSessionActive) {
      setUssdInput(prev => prev.slice(0, -1));
    } else {
      setDialString(prev => prev.slice(0, -1));
    }
  };

  // Push field report onto database
  const executeFieldReportSubmission = async () => {
    const reportData = {
      location: (loggedUssdUser?.localArea || "Kano Municipal") + ", Kano State",
      latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
      longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
      incidentType: reportIncidentType,
      severity: "High" as SeverityType,
      description: `${reportDescription} (USSD Affected: ${reportAffected})`,
      createdAt: new Date().toISOString(),
      submittedBy: loggedUssdUser?.uid || "ussd-anonymous",
      submitterName: loggedUssdUser?.name || "USSD Reporter",
      submitterRole: loggedUssdUser?.role === 'admin' ? "Admin" : loggedUssdUser?.role === 'analyst' ? "NGO" : "Community Reporter",
      submitterPhone: loggedUssdUser?.phone || "USSD Interface",
      verifiedByAI: true,
      aiAnalysis: `Automated satellite validation completed. Community report of "${reportIncidentType}" matched telemetry with ${reportAffected} victims registered. Priority dispatch active.`,
      isDeleted: false,
      channel: "USSD" as any
    };

    try {
      await addFieldReport(reportData);
      try {
        window.dispatchEvent(new Event("storage"));
      } catch {}
      setUssdStep("submit_complete");
    } catch {
      setUssdStep("submit_complete");
    }
  };

  // Process Inbound Simulated SMS
  const processSmsInput = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!smsInput.trim()) return;

    const messageText = smsInput;
    setSmsInput("");

    const phone = smsSenderNumber;
    const normText = messageText.trim();
    const lowerText = normText.toLowerCase();

    // Outbound response delay Simulation
    saveSmsMessage({
      phone,
      message: messageText,
      timestamp: new Date().toISOString(),
      status: "processed",
      direction: "inbound"
    });

    // Save language code
    localStorage.setItem(`vitadata_sms_lang_${phone}`, smsLang);
    const replyPrefix = "VitaData:\n\n";

    // Sub-routine: Evaluate ongoing query flow
    const currentSession = smsSessionStates[phone];
    if (currentSession) {
      if (currentSession.step === "await_location") {
        setSmsSessionStates(prev => ({
          ...prev,
          [phone]: { ...currentSession, step: "await_affected", location: normText }
        }));
        
        const promptText = smsLang === "ha" ? "Mutane nawa ne abin ya shafa?" :
                           smsLang === "fr" ? "Combien de personnes touchées?" :
                           smsLang === "ar" ? "كم عدد الأشخاص المتضررين؟" :
                           "How many people affected?";

        setTimeout(() => {
          saveSmsMessage({
            phone,
            message: replyPrefix + promptText,
            timestamp: new Date().toISOString(),
            status: "processed",
            direction: "outbound"
          });
        }, 1200);
        return;
      } 
      
      if (currentSession.step === "await_affected") {
        const affectedCount = parseInt(normText.replace(/\D/g, "")) || 10;
        const refId = "RPT-" + Math.floor(100000 + Math.random() * 900000);

        // Build report
        const reportData = {
          location: (currentSession.location || "Savelugu") + ", Kano State",
          latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
          longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
          incidentType: currentSession.category,
          severity: "High" as SeverityType,
          description: `Socio-economic stress logged via offline conversational SMS. Total registered: ${affectedCount} affected. Message details: (Conversational Flow submission log)`,
          createdAt: new Date().toISOString(),
          submittedBy: "sms-" + phone,
          submitterName: `SMS Reporter [${phone}]`,
          submitterRole: phone === "+233245678902" ? "NGO" : "Community Reporter",
          submitterPhone: phone,
          verifiedByAI: true,
          aiAnalysis: `Early warning alert validated through early warning indicator database. Severity: High score. Coordinates matched.`,
          isDeleted: false,
          channel: "SMS" as any
        };

        await addFieldReport(reportData);

        // Clear active flow
        setSmsSessionStates(prev => {
          const copy = { ...prev };
          delete copy[phone];
          return copy;
        });

        const successText = smsLang === "ha" ? `An ajiye rahoton ${currentSession.category} cikin nasara. Lambar shaida: ${refId}` :
                            smsLang === "fr" ? `Rapport ${currentSession.category} enregistré. Réf: ${refId}` :
                            smsLang === "ar" ? `تم تسجيل تقرير ${currentSession.category} بنجاح. المرجع: ${refId}` :
                            `${currentSession.category} report successfully logged! Reference Ref ID: ${refId}`;

        setTimeout(() => {
          saveSmsMessage({
            phone,
            message: replyPrefix + successText,
            timestamp: new Date().toISOString(),
            status: "processed",
            direction: "outbound"
          });
        }, 1200);
        return;
      }
    }

    // Direct Keywords parsing
    // 1. HELP
    if (lowerText === "help") {
      const helpText = "Early Warning Early Response SMS Portal.\n\nKeywords:\nREPORT, STATUS, ALERTS, SUMMARY, TOPRISKS, SITREP, PROFILE\n\nFormat:\nVITA [Location] [Incident] [Details]";
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + helpText,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 2. STOP
    if (lowerText === "stop") {
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + "You have successfully unsubscribed from early warning alert broadcasts. Send START to re-enable.",
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 3. START
    if (lowerText === "start") {
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + "Welcome back! Emergency early warning notifications re-enabled for your location.",
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 4. PROFILE
    if (lowerText === "profile") {
      const roleLabel = phone === "+233245678905" ? "Super Admin" :
                         phone === "+233245678904" ? "Government Analyst" :
                         phone === "+233245678903" ? "NGO Representative" :
                         phone === "+233245678902" ? "CHW Coordinator" :
                         "Community Early Warning Reporter";

      const langMap: Record<string, string> = { "en": "English", "ha": "Hausa", "fr": "French", "ar": "Arabic" };
      const currentLabel = langMap[smsLang] || "English";

      const profileDesc = `SENDER PROFILE:\nPhone: ${phone}\nAssigned Role: ${roleLabel}\nPrimary Ward: Savelugu\nLanguage Mode: ${currentLabel}\nStatus: verified & active`;
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + profileDesc,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 5. ALERTS
    if (lowerText === "alerts") {
      const alertsDesc = "ACTIVE EARLY ALERTS:\n\n1. Food Insecurity: Tarauni (High Risk)\n2. Disease: Ungogo Ward (Severe Outbreak)\n3. Flooding: Savelugu Ward (Critical Alert)\n\nReply VIEW [Index] (e.g. VIEW 3)";
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + alertsDesc,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 6. VIEW [No]
    if (lowerText.startsWith("view ")) {
      const queryIdx = lowerText.replace("view ", "").trim();
      let alertMsg = "";
      if (queryIdx === "1") {
        alertMsg = "TARAUNI FOOD INSECURITY:\nSeverity: High\nScore: 78%\nRelief: Red cross coordinating response. Store local supplies and report local price hoarding.";
      } else if (queryIdx === "2") {
        alertMsg = "UNGOGO MEDICAL OUTBREAK:\nSeverity: Severe\nScore: 84%\nStatus: Clean water well supply locked. Chlorination support dispatched.";
      } else {
        alertMsg = "SAVELUGU FLOOD WARNING:\nSeverity: Critical!\nScore: 94%\nCaution: Heavy flash storm vector observed. Relocate upstream now.";
      }
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + alertMsg,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 7. STATUS [Ref]
    if (lowerText.startsWith("status")) {
      const ticketRef = normText.replace(/status/i, "").trim().toUpperCase() || "RPT-226145";
      const statusResponse = `REPORT TRACKER:\nReference: ${ticketRef}\nStatus: Verified & Dispatched\nTime Logged: 12 Hours Ago\nPriority: Urgent Response`;
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + statusResponse,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 8. SUMMARY [Area] (NGO, Gov, Int'l Only)
    if (lowerText.startsWith("summary")) {
      if (phone === "+233245678901") {
        setTimeout(() => {
          saveSmsMessage({
            phone,
            message: replyPrefix + "Access Denied. NGO or Analyst permissions required.",
            timestamp: new Date().toISOString(),
            status: "processed",
            direction: "outbound"
          });
        }, 1200);
        return;
      }
      const areaSpecified = normText.replace(/summary/i, "").trim().toUpperCase() || "SAVELUGU";
      const summaryNotes = `REGIONAL SENTINEL SUMMARY:\nTarget Area: ${areaSpecified} District\nStress Index Rank: 71/100 (HIGH)\nCritical reports: 4 pending verification\nRelief status: Dispatched`;
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + summaryNotes,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 9. TOPRISKS (Gov Analyst/Admin Only)
    if (lowerText === "toprisks") {
      if (phone !== "+233245678904" && phone !== "+233245678905") {
        setTimeout(() => {
          saveSmsMessage({
            phone,
            message: replyPrefix + "Access Denied. Government Analyst permission required.",
            timestamp: new Date().toISOString(),
            status: "processed",
            direction: "outbound"
          });
        }, 1200);
        return;
      }
      const topRiskOutput = "TOP SECTOR VULNERABILITY WARDS:\n\n1. Savelugu (Risk: 86% - Famine & Flood vector)\n2. Ungogo (Risk: 78% - Cholera vector)\n3. Tarauni (Risk: 74% - Asset failure)";
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + topRiskOutput,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 10. SITREP (NGO, Gov, Int Only)
    if (lowerText === "sitrep") {
      if (phone === "+233245678901") {
        setTimeout(() => {
          saveSmsMessage({
            phone,
            message: replyPrefix + "Access Denied. Agency or Analyst permissions required.",
            timestamp: new Date().toISOString(),
            status: "processed",
            direction: "outbound"
          });
        }, 1200);
        return;
      }
      const sitrepDetails = "NATIONAL EMERGENCY SITUATION REPORT:\n\nActive warning triggers: 12\nDisplaced households recorded: ~140 families\nFamine warning delta: +2.1%\nEmergency Response nodes: ACTIVE";
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + sitrepDetails,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 11. Format "VITA [Location] [Incident type] [Details]"
    if (lowerText.startsWith("vita ")) {
      const words = normText.slice(5).trim().split(/\s+/);
      const loc = words[0] || "Savelugu";
      const incType = words[1] || "Flooding";
      const detText = words.slice(2).join(" ") || "Socio-economic parameters breached (SMS Submit)";

      const formatRefId = "RPT-" + Math.floor(100000 + Math.random() * 900000);
      const reportObj = {
        location: loc + ", Kano State",
        latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
        longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
        incidentType: incType.toLowerCase().includes("flood") ? "Flooding" :
                      incType.toLowerCase().includes("food") ? "Food Crisis Surge" : "Clinic Supply Deficit",
        severity: "High" as SeverityType,
        description: `${detText} (Received via SMS VITA protocol)`,
        createdAt: new Date().toISOString(),
        submittedBy: "sms-" + phone,
        submitterName: `SMS Reporter [${phone}]`,
        submitterRole: "Community Reporter",
        submitterPhone: phone,
        verifiedByAI: true,
        aiAnalysis: `Early warning alert processed via VITA formatted SMS. Category verified. Dispatch sent to Savelugu Ward early responder dashboard.`,
        isDeleted: false,
        channel: "SMS" as any
      };

      await addFieldReport(reportObj);

      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + `Report received successfully.\n\nRef:\n${formatRefId}\n\nStatus:\nUnder Review`,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 12. Format "REPORT [Category] [Details]"
    if (lowerText.startsWith("report ")) {
      const restWords = normText.slice(7).trim().split(/\s+/);
      const incType = restWords[0] || "Food";
      const detText = restWords.slice(1).join(" ") || "Micro incident alert submitted.";

      const formatRefId = "RPT-" + Math.floor(100000 + Math.random() * 900000);
      const reportObj = {
        location: "Savelugu, Kano State",
        latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
        longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
        incidentType: incType.toLowerCase().includes("food") ? "Food Crisis Surge" : "Water Access Failure",
        severity: "High" as SeverityType,
        description: `${detText} (Received via SMS REPORT code)`,
        createdAt: new Date().toISOString(),
        submittedBy: "sms-" + phone,
        submitterName: `SMS Reporter [${phone}]`,
        submitterRole: "Community Reporter",
        submitterPhone: phone,
        verifiedByAI: true,
        aiAnalysis: `SMS shortcode report analyzed. Incident parsed: ${incType}. Incident queued for early dispatch review.`,
        isDeleted: false,
        channel: "SMS" as any
      };

      await addFieldReport(reportObj);

      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + `Report received successfully.\n\nRef:\n${formatRefId}\n\nStatus:\nUnder Review`,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // 13. Basic conversational initial trigger keywords: FLOOD / FOOD / DISEASE
    if (lowerText === "flood" || lowerText === "flooding") {
      const getPhoneLocation = (ph: string) => {
        if (ph === "+233245678901") return "Ungogo";
        if (ph === "+233245678902") return "Kano Municipal";
        if (ph === "+233245678903") return "Savelugu";
        if (ph === "+233245678904") return "Tarauni";
        if (ph === "+233245678905") return "Fagge";
        return "Savelugu";
      };
      const loc = getPhoneLocation(phone);
      const reportObj = {
        location: loc + ", Kano State",
        latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
        longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
        incidentType: "Flooding" as any,
        severity: "Critical" as SeverityType,
        description: `Flash floods detected in ${loc} upstream channel. Broadcast warning sent.`,
        createdAt: new Date().toISOString(),
        submittedBy: "sms-" + phone,
        submitterName: `SMS Reporter [${phone}]`,
        submitterRole: phone === "+233245678902" ? "NGO" : "Community Reporter",
        submitterPhone: phone,
        verifiedByAI: true,
        aiAnalysis: `Flash flood critical warning broadcasted to all local indicators in ${loc} and surrounding Kano nodes.`,
        isDeleted: false,
        channel: "SMS" as any
      };
      await addFieldReport(reportObj);
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + `WARNING:\nFlash floods detected in ${loc} upstream channel. Seek high-elevation shelters immediately. Avoid low road passages.`,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    if (lowerText === "food" || lowerText === "food shortage") {
      const getPhoneLocation = (ph: string) => {
        if (ph === "+233245678901") return "Ungogo";
        if (ph === "+233245678902") return "Kano Municipal";
        if (ph === "+233245678903") return "Savelugu";
        if (ph === "+233245678904") return "Tarauni";
        if (ph === "+233245678905") return "Fagge";
        return "Savelugu";
      };
      const loc = getPhoneLocation(phone);
      const reportObj = {
        location: loc + ", Kano State",
        latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
        longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
        incidentType: "Food Crisis Surge" as any,
        severity: "High" as SeverityType,
        description: `Localized food supply chain threat in ${loc} region. Broadcast warning sent.`,
        createdAt: new Date().toISOString(),
        submittedBy: "sms-" + phone,
        submitterName: `SMS Reporter [${phone}]`,
        submitterRole: phone === "+233245678902" ? "NGO" : "Community Reporter",
        submitterPhone: phone,
        verifiedByAI: true,
        aiAnalysis: `Food stress vector triggered for ${loc} region. Supply chain relief nodes engaged.`,
        isDeleted: false,
        channel: "SMS" as any
      };
      await addFieldReport(reportObj);
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + `FOOD SECURITY ALERT:\nLocalized severe food supply chain threat flagged for ${loc} region. Early relief distribution begins in 2 hours.`,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    if (lowerText === "disease" || lowerText === "cholera" || lowerText === "outbreak") {
      const getPhoneLocation = (ph: string) => {
        if (ph === "+233245678901") return "Ungogo";
        if (ph === "+233245678902") return "Kano Municipal";
        if (ph === "+233245678903") return "Savelugu";
        if (ph === "+233245678904") return "Tarauni";
        if (ph === "+233245678905") return "Fagge";
        return "Savelugu";
      };
      const loc = getPhoneLocation(phone);
      const reportObj = {
        location: loc + ", Kano State",
        latitude: 12.0024 + (Math.random() - 0.5) * 0.05,
        longitude: 8.5912 + (Math.random() - 0.5) * 0.05,
        incidentType: "Clinic Supply Deficit" as any,
        severity: "High" as SeverityType,
        description: `Sanitation contamination outbreak observed in ${loc} well boreholes. Broadcast warning sent.`,
        createdAt: new Date().toISOString(),
        submittedBy: "sms-" + phone,
        submitterName: `SMS Reporter [${phone}]`,
        submitterRole: phone === "+233245678902" ? "NGO" : "Community Reporter",
        submitterPhone: phone,
        verifiedByAI: true,
        aiAnalysis: `Water contamination risk verified in ${loc}. Health sector dispatch and purification vectors authorized.`,
        isDeleted: false,
        channel: "SMS" as any
      };
      await addFieldReport(reportObj);
      setTimeout(() => {
        saveSmsMessage({
          phone,
          message: replyPrefix + `AMBULANT HEALTH ADVISORY:\nSuspected sanitation contamination in community well boreholes over ${loc} sector. Boil all drinking water.`,
          timestamp: new Date().toISOString(),
          status: "processed",
          direction: "outbound"
        });
      }, 1200);
      return;
    }

    // Default unknown SMS
    const unknownText = "Early Warning System:\nFormat VITA [Location] [Incident] [Details] to register.\n\nType HELP for guidelines.";
    setTimeout(() => {
      saveSmsMessage({
        phone,
        message: replyPrefix + unknownText,
        timestamp: new Date().toISOString(),
        status: "processed",
        direction: "outbound"
      });
    }, 1200);
  };

  // Pre-configured Outbound system alert triggers
  const triggerOutboundSms = (type: "flood" | "food" | "disease" | "2fa") => {
    let msgBody = "";
    if (type === "flood") {
      msgBody = "WARNING:\nFlash floods detected in Savelugu upstream channel. Seek high-elevation shelters immediately. Avoid low road passages.";
    } else if (type === "food") {
      msgBody = "FOOD SECURITY ALERT:\nLocalized severe food supply chain threat flagged for Ungogo region. Early relief distribution begins in 2 hours.";
    } else if (type === "disease") {
      msgBody = "AMBULANT HEALTH ADVISORY:\nSuspected sanitation contamination in community well boreholes over Gwale sector. Boil all drinking water.";
    } else {
      msgBody = "VitaData AUTHENTICATION:\nYour 2FA validation security code is: 4891. Valid for 5 minutes. DO NOT share this with anyone.";
    }

    saveSmsMessage({
      phone: smsSenderNumber,
      message: msgBody,
      timestamp: new Date().toISOString(),
      status: "processed",
      direction: "outbound"
    });
  };

  const currentChatSms = useMemo(() => {
    return smsMessages.filter(msg => msg.phone === smsSenderNumber);
  }, [smsMessages, smsSenderNumber]);

  // Screen layout render
  const renderUssdScreenText = () => {
    switch (ussdStep) {
      case "welcome":
        return `VitaData\n\n1. Login with Phone\n2. Register New Unit\n\n0. Exit`;
      
      case "login_phone":
        return `Enter Phone number:\n(e.g., 08031200000)\n\n0. Back`;
      
      case "login_pin":
        return `Enter 4-digit PIN:\n(Preset users use 1234)\n\n0. Back`;
      
      case "register_phone":
        return `Enter Phone number:\n\n0. Back`;
      
      case "register_pin":
        return `Create 4-digit USSD PIN:\n\n0. Back`;
      
      case "register_role":
        return `Select Role:\n1. Community Rep\n2. Health Worker\n3. NGO Unit\n4. Govt Analyst\n5. Agency Portal\n6. Admin Control\n\n0. Back`;
      
      case "register_local_area":
        return `Choose Ward Area:\n1. Kano Municipal\n2. Ungogo\n3. Gwale\n4. Tarauni\n5. Fagge\n6. Dala\n(Or type area name)\n\n0. Back`;

      case "role_menu":
        const role = loggedUssdUser?.role || "beneficiary";
        if (role === "beneficiary" || role === "contributor") {
          return `VitaData Service\n\n1. Submit Alert Report\n2. View My Reports\n3. Regional Warnings\n4. Support Help\n\n0. Exit`;
        } else if (role === "analyst") {
          return `VitaData CHW\n\n1. Submit Field Report\n2. View Assigned Area\n3. Warnings Overlay\n4. Support Info\n\n0. Exit`;
        } else if (role === "govt_analyst") {
          return `State Emergency Portal\n\n1. Feed Alerts\n2. High Risk Sectors\n3. Summary Incident Statistics\n\n0. Exit`;
        } else if (role === "intl_agency") {
          return `International Agency\n\n1. Public warnings\n2. Stress Indicator map\n3. Disaster Situation Report\n\n0. Exit`;
        } else if (role === "admin" || role === "admin_readonly") {
          return `SuperAdmin Panel\n\n1. Core System Monitor\n2. Total User Accounts\n3. Open Critical Hazards\n\n0. Exit`;
        } else {
          return `NGO Portal access\n\n1. Threat levels\n2. Regional scores\n3. Daily Activity logs\n\n0. Exit`;
        }

      case "submit_incident_select":
        return `Choose Incident Type:\n\n1. Food Shortage\n2. Flooding / Rainstorm\n3. Disease Outburst\n4. Collapsed Infrastructure\n5. Other Incident\n\n0. Back`;
      
      case "submit_description":
        return `Describe Issue Briefly:\n\n0. Back`;
      
      case "submit_affected":
        return `Number of persons affected:\n\n0. Back`;
      
      case "submit_confirm":
        return `Post Report?\nType: ${reportIncidentType}\nDesc: ${reportDescription.slice(0, 25)}...\nAffected: ${reportAffected}\n\n1. Yes\n2. No`;
      
      case "submit_complete":
        return `Securely Posted!\n\nAI Validation & dispatch engine notified.\n\nPress SEND to go back.`;

      case "community_alerts":
        return `Active Regional Hotspots:\n1. Flooding Risk\n2. Food Insecurity\n3. Cholera Hazard\n4. Education blockade\n5. Key bridge collapse\n\n0. Back`;
      
      case "alert_detail":
        if (viewingAlertIndex !== null) {
          const detail = mockAlerts[viewingAlertIndex];
          return `${detail.type}\n\nSeverity: ${detail.severity}\nSector: ${detail.ward}\n\nInfo: ${detail.advice}\n\nPress SEND to return`;
        }
        return `No Alert selected.`;

      case "my_reports_list":
        const selfReports = reports.filter((r: any) => r.submittedBy === loggedUssdUser?.uid);
        if (selfReports.length > 0) {
          return `My Reports:\n${selfReports.slice(0, 3).map((r: any, i) => `${i+1}. [${r.severity}] ${r.incidentType}`).join("\n")}\n\nPress SEND to return`;
        }
        return `My Reports:\nNo active reports posted.\n\nPress SEND to return`;

      case "language_selection":
        return `Select Language:\n\n1. English\n2. Hausa\n3. French\n4. Arabic\n5. Yoruba\n6. Igbo`;

      case "chw_assigned_area":
        return `Assigned Sector:\n${loggedUssdUser?.localArea || "Ungogo Ward"}\nStatus: Active Care\n\nDispatch and immunization services fully deployed.\n\n0. Back`;

      case "ngo_risk_status":
        return `Local Stress Metric:\n${loggedUssdUser?.localArea || "Kano Municipal"}\nSeverity Score: 76/100\nIndex Level: High Vulnerability\n\n0. Back`;

      case "ngo_daily_summary":
        return `Daily Logs:\nReports today: 42\nAI Verified metrics: 74%\nAreas monitored: 24 wards.\n\n0. Back`;

      case "gov_high_risk_areas":
        return `Alert Hotspots Top Wards:\n1. Ungogo (Risk 78%)\n2. Tarauni (Risk 73%)\n3. Municipal (Risk 68%)\n\n0. Back`;

      case "gov_summary_stats":
        return `Incident Matrix:\nPending Hazards: ${alerts.length || 8}\nAudited Reports: ${reports.length + 12}\nStress index avg: 69%\n\n0. Back`;

      case "intl_risk_summary":
        return `National Heat Index:\nOverall Risk: 63/100\nPoverty delta mean: 58%\nMalnutrition delta: +4.2%\n\n0. Back`;

      case "intl_situation_report":
        return `Climate Stress Report:\nHeavy storm vectors monitored north-east. Early warnings and crop safety guidelines shared over SMS.\n\n0. Back`;

      case "admin_system_status":
        return `Infrastructure Core:\nStatus: ONLINE\nDatabase: FIREBASE LIVE\nDev Mode: Sandbox Activated\nLatency: 38ms\n\n0. Back`;

      case "admin_user_count":
        return `Operational Counts:\nSimulated Users: ${simulatedUsers.length}\nAdmins: 2\nObservers: 4\n\n0. Back`;

      case "admin_active_alerts":
        return `Secure System Threats:\nHazard Warnings Count: ${alerts.length || 8}\nCritical severity: ${alerts.filter((a: any) => a.severity === "Critical").length || 3}\n\n0. Back`;

      case "help_screen":
        return `GSM USSD early warning\nOffline network dispatch. Free tariff coverage without data access.\n\nEmergency dispatch: 347\n\n0. Back`;

      default:
        return `Menu state missing or reset.\n\n0. Exit`;
    }
  };

  const mockAlerts = [
    { type: "Flood Warning", severity: "High", ward: "Ungogo Ward", advice: "Relocate from low-lying channels." },
    { type: "Food Risk Alert", severity: "Critical", ward: "Kano Municipal", advice: "RUTF resources depleted. Avoid hoarding." },
    { type: "Disease Alert", severity: "High", ward: "Gwale Ward", advice: "Chlorinate community well borehole water." },
    { type: "Education disruption", severity: "Medium", ward: "Kano South", advice: "Subsidize transport options." },
    { type: "Infrastructure Risk Alert", severity: "High", ward: "Ungogo Ward", advice: "Main bridge structures underwater." }
  ];

  const handleUssdSubmit = (e?: React.FormEvent, customInput?: string) => {
    if (e) e.preventDefault();
    const inputClean = (customInput !== undefined ? customInput : ussdInput).trim();
    setUssdInput("");

    if (ussdStep === "welcome") {
      if (inputClean === "1") {
        setUssdStep("login_phone");
      } else if (inputClean === "2") {
        setUssdStep("register_phone");
      } else if (inputClean === "0") {
        exitSession();
      }
    }
    else if (ussdStep === "login_phone") {
      if (inputClean === "0") {
        setUssdStep("welcome");
      } else {
        const found = simulatedUsers.find(u => u.phone === inputClean || u.phone?.replace(/\s/g, "") === inputClean);
        if (found) {
          setRegPhone(inputClean);
          setUssdStep("login_pin");
        } else {
          setMmiError("Phone number not registered inside local sandbox db.");
          setUssdStep("welcome");
        }
      }
    }
    else if (ussdStep === "login_pin") {
      if (inputClean === "0") {
        setUssdStep("login_phone");
      } else {
        const found = simulatedUsers.find(u => u.phone === regPhone);
        const savedPin = (found as any)?.ussdPin || "1234";
        if (inputClean === savedPin) {
          setLoggedUssdUser(found);
          setUssdStep("role_menu");
        } else {
          setMmiError("Incorrect login PIN credentials, try again.");
          setUssdStep("welcome");
        }
      }
    }
    else if (ussdStep === "register_phone") {
      if (inputClean === "0") {
        setUssdStep("welcome");
      } else if (inputClean.length >= 7) {
        setRegPhone(inputClean);
        setUssdStep("register_pin");
      }
    }
    else if (ussdStep === "register_pin") {
      if (inputClean === "0") {
        setUssdStep("register_phone");
      } else if (inputClean.length === 4) {
        setRegPin(inputClean);
        setUssdStep("register_role");
      }
    }
    else if (ussdStep === "register_role") {
      if (inputClean === "0") {
        setUssdStep("register_pin");
      } else {
        const rolesMap: Record<string, { label: string; key: string }> = {
          "1": { label: "Community Reporter", key: "beneficiary" },
          "2": { label: "Community Health Worker (CHW)", key: "analyst" },
          "3": { label: "NGO User", key: "contributor" },
          "4": { label: "Government Analyst", key: "govt_analyst" },
          "5": { label: "International Agency", key: "intl_agency" },
          "6": { label: "Super Admin", key: "admin" }
        };

        const chosen = rolesMap[inputClean];
        if (chosen) {
          setRegRole(chosen);
          setUssdStep("register_local_area");
        }
      }
    }
    else if (ussdStep === "register_local_area") {
      if (inputClean === "0") {
        setUssdStep("register_role");
      } else {
        const areasMap: Record<string, string> = {
          "1": "Kano Municipal",
          "2": "Ungogo",
          "3": "Gwale",
          "4": "Tarauni",
          "5": "Fagge",
          "6": "Dala"
        };
        const area = areasMap[inputClean] || inputClean;
        setRegArea(area);

        const newUssdUser: UserProfile & { ussdPin: string } = {
          uid: "usr-ussd-" + Date.now(),
          name: "USSD User " + regPhone.slice(-4),
          email: `ussd_${regPhone.slice(-4)}@vitadata.org`,
          phone: regPhone,
          role: regRole?.key as any,
          createdAt: new Date().toISOString(),
          localArea: area,
          alertsEnabled: true,
          preferredNotificationChannel: "SMS",
          ussdPin: regPin
        };

        const currentUsersList = JSON.parse(localStorage.getItem("vitadata_local_db_simulated_users") || "[]");
        const updatedUsers = [...currentUsersList, newUssdUser];
        localStorage.setItem("vitadata_local_db_simulated_users", JSON.stringify(updatedUsers));
        
        setLoggedUssdUser(newUssdUser);
        setUssdStep("role_menu");
        loadDataState();
      }
    }
    else if (ussdStep === "role_menu") {
      const activeRole = loggedUssdUser?.role || "beneficiary";

      if (activeRole === "beneficiary" || activeRole === "contributor") {
        if (inputClean === "1") {
          setUssdStep("submit_incident_select");
        } else if (inputClean === "2") {
          setUssdStep("my_reports_list");
        } else if (inputClean === "3") {
          setUssdStep("community_alerts");
        } else if (inputClean === "4") {
          setUssdStep("help_screen");
        } else if (inputClean === "0") {
          exitSession();
        }
      } 
      else if (activeRole === "analyst") {
        if (inputClean === "1") {
          setUssdStep("submit_incident_select");
        } else if (inputClean === "2") {
          setUssdStep("chw_assigned_area");
        } else if (inputClean === "3") {
          setUssdStep("community_alerts");
        } else if (inputClean === "4") {
          setUssdStep("help_screen");
        } else if (inputClean === "0") {
          exitSession();
        }
      }
      else if (activeRole === "govt_analyst") {
        if (inputClean === "1") {
          setUssdStep("community_alerts");
        } else if (inputClean === "2") {
          setUssdStep("gov_high_risk_areas");
        } else if (inputClean === "3") {
          setUssdStep("gov_summary_stats");
        } else if (inputClean === "0") {
          exitSession();
        }
      }
      else if (activeRole === "intl_agency") {
        if (inputClean === "1") {
          setUssdStep("community_alerts");
        } else if (inputClean === "2") {
          setUssdStep("intl_risk_summary");
        } else if (inputClean === "3") {
          setUssdStep("intl_situation_report");
        } else if (inputClean === "4") {
          setUssdStep("help_screen");
        } else if (inputClean === "0") {
          exitSession();
        }
      }
      else if (activeRole === "admin" || activeRole === "admin_readonly") {
        if (inputClean === "1") {
          setUssdStep("admin_system_status");
        } else if (inputClean === "2") {
          setUssdStep("admin_user_count");
        } else if (inputClean === "3") {
          setUssdStep("admin_active_alerts");
        } else if (inputClean === "0") {
          exitSession();
        }
      } else {
        if (inputClean === "1") {
          setUssdStep("community_alerts");
        } else if (inputClean === "2") {
          setUssdStep("ngo_risk_status");
        } else if (inputClean === "3") {
          setUssdStep("ngo_daily_summary");
        } else if (inputClean === "0") {
          exitSession();
        }
      }
    }
    else if (ussdStep === "submit_incident_select") {
      if (inputClean === "0") {
        setUssdStep("role_menu");
      } else {
        const typeMap: Record<string, string> = {
          "1": "Food Shortage",
          "2": "Flooding",
          "3": "Disease Outbreak",
          "4": "Infrastructure Damage",
          "5": "Other"
        };
        const selectedType = typeMap[inputClean];
        if (selectedType) {
          setReportIncidentType(selectedType);
          setUssdStep("submit_description");
        }
      }
    }
    else if (ussdStep === "submit_description") {
      if (inputClean === "0") {
        setUssdStep("submit_incident_select");
      } else if (inputClean.length >= 2) {
        setReportDescription(inputClean);
        setUssdStep("submit_affected");
      }
    }
    else if (ussdStep === "submit_affected") {
      if (inputClean === "0") {
        setUssdStep("submit_description");
      } else {
        const count = parseInt(inputClean) || 0;
        setReportAffected(count);
        setUssdStep("submit_confirm");
      }
    }
    else if (ussdStep === "submit_confirm") {
      if (inputClean === "1") {
        executeFieldReportSubmission();
      } else {
        setUssdStep("role_menu");
      }
    }
    else if (ussdStep === "submit_complete") {
      setUssdStep("role_menu");
    }
    else if (ussdStep === "community_alerts") {
      if (inputClean === "0") {
        setUssdStep("role_menu");
      } else {
        const index = parseInt(inputClean) - 1;
        if (index >= 0 && index < 5) {
          setViewingAlertIndex(index);
          setUssdStep("alert_detail");
        }
      }
    }
    else if (ussdStep === "alert_detail") {
      setUssdStep("community_alerts");
    }
    else if (ussdStep === "language_selection") {
      const selected = USSD_LANGUAGES.find(l => l.id === inputClean);
      if (selected) {
        setSelectedLanguage(selected);
      }
      setUssdStep("role_menu");
    }
    else if (
      ussdStep === "my_reports_list" ||
      ussdStep === "help_screen" ||
      ussdStep === "chw_assigned_area" ||
      ussdStep === "ngo_risk_status" ||
      ussdStep === "ngo_daily_summary" ||
      ussdStep === "gov_high_risk_areas" ||
      ussdStep === "gov_summary_stats" ||
      ussdStep === "intl_risk_summary" ||
      ussdStep === "intl_situation_report" ||
      ussdStep === "admin_system_status" ||
      ussdStep === "admin_user_count" ||
      ussdStep === "admin_active_alerts"
    ) {
      setUssdStep("role_menu");
    }
  };

  const shouldHideLauncher = isProduction || isDismissed;

  // Render Launcher Badge if closed
  if (!isOpen) {
    if (shouldHideLauncher) {
      return null;
    }
    return (
      <div className="fixed bottom-40 right-6 sm:bottom-24 sm:right-6 z-50 flex items-center">
        <button
          onClick={onClose}
          id="ussd-simulator-launcher"
          className="bg-[#16A34A] hover:bg-green-755 text-white px-3.5 py-4 rounded-full shadow-[0_10px_25px_-5px_rgba(22,163,74,0.4)] transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer border border-green-500/10 relative"
          title="Open USSD/SMS Mobile Sandbox Emulator"
        >
          <Smartphone className="h-6 w-6 stroke-[2]" />
          <span className="absolute -top-1 -right-1 flex h-4 px-1 items-center justify-center rounded-full bg-emerald-500 border-2 border-white dark:border-gray-950 font-bold text-[8.5px] text-white">
            *347#
          </span>
        </button>
        <button
          onClick={handleDismissLauncher}
          className="bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-1 rounded-full border border-slate-700 shadow-md text-[9px] h-5 w-5 flex items-center justify-center cursor-pointer transition-all self-start -mt-2 -ml-2 z-55"
          title="Hide Simulator Launcher"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      </div>
    );
  }

  return (
    <div 
      id="ussd-simulator-deck" 
      className={`fixed top-20 right-4 sm:right-6 z-45 w-[280px] sm:w-[315px] h-[480px] sm:h-[535px] max-h-[calc(100vh-100px)] rounded-[35px] sm:rounded-[44px] border-[8px] sm:border-[10px] border-zinc-900 shadow-[0_25px_60px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col p-2.5 sm:p-3.5 select-none transition-all duration-300 font-sans ${
        isDark 
          ? "bg-black text-white border-zinc-800" 
          : "bg-white text-zinc-900 border-zinc-200 shadow-[0_25px_60px_rgba(0,0,0,0.15)]"
      }`}
      style={{ 
        boxShadow: isDark 
          ? "0 0 0 4px #27272a, 0 25px 60px rgba(0,0,0,0.6)"
          : "0 0 0 4px #d4d4d8, 0 25px 60px rgba(0,0,0,0.25)"
      }}
    >
      
      {/* 1. IPHONE NOTCH & DYNAMIC ISLAND */}
      <div className="w-24 h-5.5 bg-black rounded-full mx-auto mb-1 flex items-center justify-between px-3 relative shadow-inner z-55 shrink-0">
        <div className="w-1.5 h-1.5 bg-zinc-900 rounded-full border border-zinc-850"></div>
        <div className="w-1 h-1 bg-blue-900/60 rounded-full"></div>
      </div>

      {/* 2. IPHONE STATUS BAR */}
      <div className={`flex justify-between items-center text-[9.5px] px-3.5 pb-1 font-semibold shrink-0 tracking-wide font-sans ${
        isDark ? "text-zinc-400" : "text-zinc-500"
      }`}>
        <span>09:41</span>
        <div className="flex items-center space-x-1">
          <Signal className="h-2.5 w-2.5" />
          <Wifi className="h-2.5 w-2.5" />
          <Battery className="h-3 w-3" />
        </div>
      </div>

      {/* 3. APP SWITCHER TABS & CLOSE BUTTON (iOS Styled Tabs) */}
      <div className={`flex items-center justify-between px-2 pt-1 pb-2 border-b shrink-0 ${
        isDark ? "border-zinc-900" : "border-zinc-200"
      }`}>
        <div className={`flex space-x-0.5 p-0.5 rounded-full ${
          isDark ? "bg-zinc-900" : "bg-zinc-100"
        }`}>
          <button
            onClick={() => setActiveApp("dialer")}
            className={`flex items-center space-x-1 px-3 py-1 rounded-full text-[9px] font-bold transition-all cursor-pointer ${
              activeApp === "dialer"
                ? isDark ? "bg-zinc-800 text-white shadow-sm" : "bg-white text-zinc-900 shadow-sm border border-zinc-200/50"
                : isDark ? "text-zinc-500 hover:text-zinc-300" : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            <Phone className="h-2.5 w-2.5" />
            <span>USSD Portal</span>
          </button>
          
          <button
            onClick={() => setActiveApp("sms")}
            className={`flex items-center space-x-1 px-3 py-1 rounded-full text-[9px] font-bold transition-all cursor-pointer ${
              activeApp === "sms"
                ? isDark ? "bg-zinc-800 text-white shadow-sm" : "bg-white text-zinc-900 shadow-sm border border-zinc-200/50"
                : isDark ? "text-zinc-500 hover:text-zinc-300" : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            <MessageSquare className="h-2.5 w-2.5" />
            <span>SMS 34700</span>
          </button>
        </div>

        <button 
          onClick={onClose} 
          className={`p-1.5 rounded-full transition cursor-pointer ${
            isDark ? "bg-zinc-900 text-zinc-400 hover:bg-zinc-800" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
          }`}
          title="Close device emulator"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      {/* 4. APP DISPLAYS */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {activeApp === "dialer" ? (
          /* --- HIGH FIDELITY iOS DIALER INTERFACE --- */
          <div className="flex-1 flex flex-col justify-between py-2">
            
            {/* Dialer display row */}
            <div className="flex-1 flex flex-col justify-center items-center py-1 sm:py-2.5">
              <span className={`text-[8.5px] font-bold tracking-widest uppercase opacity-60 font-mono ${
                isDark ? "text-zinc-500" : "text-zinc-400"
              }`}>
                9mobile NG
              </span>
              <div className={`text-xl sm:text-2xl font-light tracking-wide mt-1 font-sans select-none min-h-[28px] overflow-hidden truncate max-w-[210px] text-center ${
                isDark ? "text-white" : "text-zinc-900"
              }`}>
                {dialString || <span className="text-zinc-350 dark:text-zinc-700">Dial Code</span>}
              </div>
              
              {mmiError && (
                <div className="mt-1 text-[8.5px] text-red-500 text-center font-semibold px-3 py-1 rounded-xl border border-red-500/10 bg-red-500/5 max-w-[190px] mx-auto whitespace-pre-line leading-relaxed">
                  {mmiError}
                </div>
              )}
            </div>

            {/* iOS style standard dialer keypad */}
            <div className="grid grid-cols-3 gap-x-2.5 sm:gap-x-3 gap-y-1.5 sm:gap-y-2 px-3 sm:px-4 pb-1.5 sm:pb-2 mt-auto shrink-0 justify-items-center">
              {[
                { num: "1", sub: " " },
                { num: "2", sub: "A B C" },
                { num: "3", sub: "D E F" },
                { num: "4", sub: "G H I" },
                { num: "5", sub: "J K L" },
                { num: "6", sub: "M N O" },
                { num: "7", sub: "P Q R S" },
                { num: "8", sub: "T U V" },
                { num: "9", sub: "W X Y Z" },
                { num: "*", sub: "" },
                { num: "0", sub: "+" },
                { num: "#", sub: "" }
              ].map((keyInfo) => (
                <button
                  key={keyInfo.num}
                  type="button"
                  onClick={() => handleKeypadPress(keyInfo.num)}
                  className={`w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] rounded-full flex flex-col items-center justify-center transition active:scale-95 duration-75 cursor-pointer ${
                    isDark 
                      ? "bg-zinc-900 hover:bg-zinc-800 text-white" 
                      : "bg-[#F2F2F7] hover:bg-zinc-200 text-zinc-900"
                  }`}
                >
                  <span className="text-base sm:text-lg font-normal leading-none font-sans">{keyInfo.num}</span>
                  {keyInfo.sub && (
                    <span className={`text-[5px] sm:text-[5.5px] tracking-wide font-semibold uppercase ${
                      isDark ? "text-zinc-500" : "text-zinc-400"
                    }`}>
                      {keyInfo.sub}
                    </span>
                  )}
                </button>
              ))}

              {/* Back / Cancel tab */}
              <button
                type="button"
                onClick={onClose}
                className={`w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] rounded-full flex items-center justify-center text-[10.5px] font-medium active:scale-95 duration-75 cursor-pointer ${
                  isDark ? "text-zinc-400 hover:text-white" : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                Cancel
              </button>

              {/* Call Trigger Circle */}
              <button
                type="button"
                onClick={handleDial}
                className="w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center text-white cursor-pointer active:scale-95 duration-75 shadow-md shadow-green-500/10"
              >
                <Phone className="h-4.5 w-4.5 fill-white text-green-500" />
              </button>

              {/* Backspace Circle */}
              {dialString.length > 0 ? (
                <button
                  type="button"
                  onClick={handleBackspace}
                  className={`w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] rounded-full flex items-center justify-center active:scale-95 duration-75 cursor-pointer ${
                    isDark ? "text-zinc-400 hover:text-white" : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  <Delete className="h-4 w-4" />
                </button>
              ) : (
                <div className="w-[40px] h-[40px] sm:w-[46px] sm:h-[46px]" />
              )}
            </div>

            {/* --- CONNECTING OVERLAY --- */}
            <AnimatePresence>
              {isConnecting && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center z-40 p-4"
                >
                  <div className={`p-5 rounded-[20px] shadow-2xl flex flex-col items-center max-w-[210px] border ${
                    isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-150 text-zinc-900"
                  }`}>
                    <div className="animate-spin h-5.5 w-5.5 border-2 border-emerald-500 border-t-transparent rounded-full mb-3" />
                    <div className="text-[11px] font-bold uppercase tracking-wider mb-0.5">MMI Code Dialing</div>
                    <div className="text-[9.5px] text-zinc-400 text-center leading-normal">Establishing connection with regional telecom masts...</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* --- REDESIGNED INTERACTIVE NATIVE iOS USSD MODAL DIALOG --- */}
            <AnimatePresence>
              {isSessionActive && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-3"
                >
                  <motion.div 
                    key={ussdStep}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: "spring", damping: 26, stiffness: 360 }}
                    className={`w-full max-w-[225px] shadow-[0_15px_35px_rgba(0,0,0,0.35)] flex flex-col font-sans overflow-hidden border ${
                      isDark 
                        ? "bg-[#1C1C1E]/94 border-white/5 text-white shadow-black/80" 
                        : "bg-[#F2F2F7]/96 border-gray-300/40 text-black shadow-zinc-900/15"
                    }`}
                    style={{ borderRadius: "18px" }}
                  >
                    {/* Carrier Menu Text */}
                    <div className="p-4 text-center flex flex-col items-center">
                      <span className={`text-[8px] uppercase tracking-widest font-extrabold mb-1.5 leading-none select-none ${
                        isDark ? "text-zinc-500" : "text-zinc-400"
                      }`}>
                        Carrier Message
                      </span>
                      <p className="text-[11px] font-normal leading-relaxed text-center whitespace-pre-line tracking-normal select-text max-w-full">
                        {renderUssdScreenText()}
                      </p>
                    </div>

                    {/* Centered response input box */}
                    {ussdStep !== "submit_complete" && (
                      <div className="px-4 pb-3.5">
                        <input 
                          type="text"
                          value={ussdInput}
                          onChange={(e) => setUssdInput(e.target.value)}
                          placeholder="Type response..."
                          autoFocus
                          className={`w-full text-center py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-[10.5px] font-sans shadow-inner transition rounded-lg border ${
                            isDark 
                              ? "bg-[#2C2C2E] border-zinc-800 text-white placeholder-zinc-500" 
                              : "bg-white border-zinc-200 text-black placeholder-zinc-400"
                          }`}
                        />
                      </div>
                    )}

                    {/* Apple Separator bar */}
                    <div className={`h-[0.5px] w-full ${isDark ? "bg-zinc-800/80" : "bg-gray-300"}`} />

                    {/* Dismiss and Reply row */}
                    <div className={`grid grid-cols-2 divide-x text-[11.5px] ${isDark ? "divide-zinc-800/80" : "divide-gray-300"}`}>
                      <button
                        type="button"
                        onClick={() => {
                          if (ussdStep === "welcome") {
                            exitSession();
                          } else {
                            handleUssdSubmit(undefined, "0"); 
                          }
                        }}
                        className="py-2.5 text-center text-[#007AFF] font-medium hover:bg-black/[0.04] active:bg-black/[0.08] transition cursor-pointer"
                      >
                        Dismiss
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handleUssdSubmit()}
                        className="py-2.5 text-center text-[#007AFF] font-bold hover:bg-black/[0.04] active:bg-black/[0.08] transition cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>

                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        ) : (
          /* --- HIGH FIDELITY iOS MESSAGES SMS INTERFACE --- */
          <div className="flex-1 flex flex-col justify-between overflow-hidden">
            
            {/* iOS Message Contact Banner */}
            <div className={`py-1.5 border-b flex items-center px-2 shrink-0 ${
              isDark ? "bg-zinc-950 border-zinc-900" : "bg-zinc-50 border-zinc-200"
            }`}>
              <div className="flex items-center space-x-2 w-full">
                {/* Simulated Chevron */}
                <span className="text-[#007AFF] text-xs font-semibold cursor-pointer select-none">⟨ Messages</span>
                
                <div className="flex-1 flex flex-col items-center pr-12">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[9px] ${
                    isDark ? "bg-zinc-850 text-[#007AFF]" : "bg-zinc-200 text-[#007AFF]"
                  }`}>
                    V
                  </div>
                  <span className={`text-[8.5px] font-bold mt-0.5 ${
                    isDark ? "text-zinc-200" : "text-zinc-800"
                  }`}>
                    Gateway 34700
                  </span>
                </div>
              </div>
            </div>

            {/* Conversation Area with Bubbles */}
            <div 
              className="flex-1 overflow-y-auto px-3 py-2 space-y-3 max-h-full max-w-full style-scroll-none"
              style={{ scrollbarWidth: "none" }}
            >
              {/* iOS Centered Date Separator */}
              <div className="text-center py-1">
                <span className={`text-[7.5px] uppercase font-bold tracking-wider ${
                  isDark ? "text-zinc-650" : "text-zinc-400"
                }`}>
                  Today 9:41 AM
                </span>
              </div>

              {currentChatSms.length === 0 ? (
                <div className="text-center text-zinc-500 py-10 px-4">
                  <MessageSquare className="h-6 w-6 mx-auto mb-2 opacity-25 text-zinc-400" />
                  <p className="text-[10px] font-medium leading-relaxed">No messages with early warnings nodes.</p>
                  <p className="mt-1 text-[8px] opacity-75">Send "HELP" or "FLOOD" below to trigger the automation sequence.</p>
                </div>
              ) : (
                currentChatSms.map((msg, idx) => {
                  const isSimulatorSender = msg.direction === "inbound"; // inbound means typing from simulator (right)
                  return (
                    <div 
                      key={msg.messageId || idx}
                      className={`flex flex-col group relative ${
                        isSimulatorSender ? "items-end" : "items-start"
                      }`}
                    >
                      {/* Sub-label showing phone or shortcode */}
                      <div className="flex items-center space-x-2 mb-0.5 px-1 justify-between w-full">
                        <span className={`text-[7px] font-semibold tracking-wide uppercase ${
                          isDark ? "text-zinc-500" : "text-zinc-400"
                        }`}>
                          {isSimulatorSender ? smsSenderNumber : "Gateway"}
                        </span>
                        
                        {/* Delete bubble button */}
                        <button
                          type="button"
                          onClick={() => {
                            deleteSmsMessage(msg.messageId);
                            // Force local component refresh
                            setTimeout(() => {
                              setSmsMessages(getSmsMessages());
                            }, 100);
                          }}
                          className="opacity-0 group-hover:opacity-100 hover:text-red-500 text-zinc-400 transition-opacity p-0.5 circle cursor-pointer"
                          title="Delete SMS message"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </div>

                      {/* Apple-style layout bubble */}
                      <div 
                        className={`py-2 px-3 text-[11px] leading-relaxed max-w-[85%] break-words font-sans relative ${
                          isSimulatorSender
                            ? "bg-[#007AFF] text-white rounded-[18px] rounded-br-[4px] shadow-sm font-medium"
                            : isDark
                              ? "bg-[#252529] text-white rounded-[18px] rounded-bl-[4px] border border-zinc-855/15"
                              : "bg-[#E9E9EB] text-zinc-900 rounded-[18px] rounded-bl-[4px] border border-zinc-150"
                        }`}
                      >
                        {msg.message}
                      </div>

                      {/* Delivered Status tag for simulator sender */}
                      {isSimulatorSender && idx === currentChatSms.length - 1 && (
                        <span className={`text-[7.5px] font-medium mt-0.5 pr-1 ${
                          isDark ? "text-zinc-500" : "text-zinc-400"
                        }`}>
                          Delivered
                        </span>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Simulated Phone Identities Switcher (Simulated Operator) */}
            <div className={`p-1 border-t px-2 flex items-center justify-between ${
              isDark ? "bg-zinc-950/80 border-zinc-900" : "bg-zinc-50/80 border-zinc-150"
            }`}>
              <span className={`text-[7px] font-bold uppercase shrink-0 ${
                isDark ? "text-zinc-500" : "text-zinc-400"
              }`}>Simulated SIM:</span>
              <select
                value={smsSenderNumber}
                onChange={(e) => {
                  setSmsSenderNumber(e.target.value);
                  const l = localStorage.getItem(`vitadata_sms_lang_${e.target.value}`) || "en";
                  setSmsLang(l);
                }}
                className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded outline-none w-auto ${
                  isDark 
                    ? "bg-zinc-905 text-zinc-300 border border-zinc-800" 
                    : "bg-white text-zinc-700 border border-zinc-200"
                }`}
              >
                <option value="+233245678901">Reporter (Ben.)</option>
                <option value="+233245678902">CHW App (Anal.)</option>
                <option value="+233245678903">NGO Coordinator</option>
                <option value="+233245678904">Gov Analyst</option>
                <option value="+233245678905">Super Admin</option>
              </select>
            </div>

            {/* iOS SMS composer input pill */}
            <form 
              onSubmit={processSmsInput} 
              className={`p-2 border-t shrink-0 flex items-center space-x-2 ${
                isDark ? "bg-black border-zinc-900" : "bg-white border-zinc-150"
              }`}
            >
              <div className="relative flex-1 flex items-center">
                <input
                  type="text"
                  value={smsInput}
                  onChange={(e) => setSmsInput(e.target.value)}
                  placeholder="VITA [location] [incident] ..."
                  className={`w-full py-1.5 pl-3.5 pr-9 text-[10.5px] font-sans rounded-full focus:outline-none focus:ring-1 focus:ring-blue-500 transition ${
                    isDark
                      ? "bg-zinc-900 border border-zinc-800 text-white placeholder-zinc-500 focus:bg-zinc-850"
                      : "bg-[#F2F2F7] border border-zinc-200 text-zinc-900 placeholder-zinc-450 focus:bg-white focus:border-blue-300"
                  }`}
                />
                
                {/* Outgoing Send Arrow circle button */}
                <button
                  type="submit"
                  disabled={!smsInput.trim()}
                  className={`absolute right-1 w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                    smsInput.trim() 
                      ? "bg-[#007AFF] text-white scale-100 hover:scale-105 active:scale-95" 
                      : "bg-zinc-300 text-white dark:bg-zinc-800 dark:text-zinc-600 scale-95"
                  }`}
                  title="Send message to gateway"
                >
                  <span className="text-[12px] font-extrabold leading-none -mt-0.5">↑</span>
                </button>
              </div>
            </form>

          </div>
        )}
      </div>

    </div>
  );
}
