import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, X, Bot, Sparkles, AlertCircle, HelpCircle, HardDrive } from "lucide-react";
import { UserProfile } from "../types";

interface GlobalVitaBotProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  t?: any;
}

// ── API Config ────────────────────────────────────────
const API_URL = "http://localhost:8000/predict";

// ── LGA keyword map ───────────────────────────────────
const LGA_MAP: Record<string, Record<string, number>> = {
  kano: {
    poverty_index: 0.64, food_security: 0.76, health_risk: 0.78,
    education_risk: 0.58, flood_risk: 0.45, water_access: 0.72,
    sanitation_risk: 0.68,
  },
  katsina: {
    poverty_index: 0.82, food_security: 0.85, health_risk: 0.88,
    education_risk: 0.75, flood_risk: 0.40, water_access: 0.80,
    sanitation_risk: 0.78,
  },
  lagos: {
    poverty_index: 0.28, food_security: 0.25, health_risk: 0.30,
    education_risk: 0.22, flood_risk: 0.55, water_access: 0.35,
    sanitation_risk: 0.32,
  },
  borno: {
    poverty_index: 0.78, food_security: 0.80, health_risk: 0.82,
    education_risk: 0.79, flood_risk: 0.38, water_access: 0.77,
    sanitation_risk: 0.75,
  },
  abuja: {
    poverty_index: 0.22, food_security: 0.20, health_risk: 0.25,
    education_risk: 0.18, flood_risk: 0.30, water_access: 0.28,
    sanitation_risk: 0.24,
  },
  rivers: {
    poverty_index: 0.35, food_security: 0.38, health_risk: 0.40,
    education_risk: 0.32, flood_risk: 0.60, water_access: 0.42,
    sanitation_risk: 0.38,
  },
  zamfara: {
    poverty_index: 0.80, food_security: 0.83, health_risk: 0.85,
    education_risk: 0.77, flood_risk: 0.42, water_access: 0.79,
    sanitation_risk: 0.76,
  },
  yobe: {
    poverty_index: 0.76, food_security: 0.79, health_risk: 0.80,
    education_risk: 0.74, flood_risk: 0.36, water_access: 0.75,
    sanitation_risk: 0.72,
  },
  adamawa: {
    poverty_index: 0.74, food_security: 0.77, health_risk: 0.79,
    education_risk: 0.72, flood_risk: 0.38, water_access: 0.73,
    sanitation_risk: 0.70,
  },
  kebbi: {
    poverty_index: 0.79, food_security: 0.81, health_risk: 0.83,
    education_risk: 0.76, flood_risk: 0.41, water_access: 0.78,
    sanitation_risk: 0.74,
  },
};

// ── Detect LGA from message ───────────────────────────
function detectLGA(text: string): string | null {
  const lower = text.toLowerCase();
  for (const key of Object.keys(LGA_MAP)) {
    if (lower.includes(key)) return key;
  }
  return null;
}

// ── Call FastAPI ──────────────────────────────────────
async function callAPI(lgaKey: string): Promise<any> {
  const params = LGA_MAP[lgaKey];
  const body = {
    lga_name:          lgaKey + "_municipal",
    ...params,
    total_submissions: Math.floor(Math.random() * 200) + 50,
  };
  const res = await fetch(API_URL, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });
  return res.json();
}

// ── Severity colour ───────────────────────────────────
function severityColor(severity: string): string {
  if (severity === "CRITICAL") return "#e74c3c";
  if (severity === "MODERATE") return "#f39c12";
  return "#27ae60";
}

// ── Risk label colour ─────────────────────────────────
function labelColor(label: string): string {
  if (label === "Critical") return "#e74c3c";
  if (label === "High")     return "#f39c12";
  return "#27ae60";
}

// ── Build bot reply ───────────────────────────────────
async function buildReply(
  userText: string,
  user: UserProfile | null
): Promise<{ text: string; rich?: any }> {
  const lower = userText.toLowerCase();

  // Greetings
  if (lower.match(/^(hi|hello|hey|good morning|good evening)/)) {
    return {
      text: `Greetings! I'm fully synchronized and ready. Let me know how I can support your work today as a ${user?.role || "Field Contributor"}. Try asking about risk levels in Kano, Borno, Katsina, or any Nigerian LGA!`,
    };
  }

  // Alert instructions
  if (lower.includes("alert instruction") || lower.includes("submit alert")) {
    return {
      text: "To submit an alert:\n\n1. Click 'Submit Report' in the bottom navigation\n2. Select your LGA from the dropdown\n3. Choose the issue type (Food, Health, Water etc.)\n4. Describe the situation briefly\n5. Submit — your report enters the VitaData pipeline immediately\n\nReports are verified by VitaBot AI before being escalated to authorities.",
    };
  }

  // Cloud backup
  if (lower.includes("backup") || lower.includes("cloud") || lower.includes("database")) {
    return {
      text: "The Admin Cloud Backup is fully active! Administrators can download complete JSON databases of all simulated users, field reports, and localized risk alerts from the App Settings page. All submissions are encrypted and geo-tagged with automatic 24-hour backup cycles.",
    };
  }

  // Help
  if (lower.includes("what can you") || lower.includes("help")) {
    return {
      text: "I can help you with:\n\n• 📊 Risk analysis for any Nigerian LGA\n• 🚨 Active early warning alerts\n• 💡 Intervention recommendations\n• 📈 Socioeconomic trend forecasts\n• 🏥 Sectoral breakdowns\n\nJust ask: 'What is the risk level in Kano?' or 'Show alerts for Borno'.",
    };
  }

  // LGA risk query — calls your real FastAPI
  const lgaKey = detectLGA(userText);
  if (lgaKey) {
    try {
      const data = await callAPI(lgaKey);
      return {
        text: data.ai_prediction.narrative,
        rich: {
          score:      data.composite_risk_score,
          label:      data.risk_label,
          trend:      data.ai_prediction.forecast_trend,
          confidence: data.confidence,
          breakdown:  data.sectoral_breakdown,
          alerts:     data.active_alerts,
          intervention: data.ai_prediction.recommended_intervention,
        },
      };
    } catch {
      return {
        text: `I couldn't reach the VitaData API right now. Please make sure the API server is running at ${API_URL} and try again.`,
      };
    }
  }

  // Fallback
  return {
    text: `I have logged your query into the local telemetry cache. As a field assistant, I suggest monitoring high vulnerability spots like Ungogo and ${user?.localArea || "Kano Municipal"}. Try asking about a specific LGA for detailed risk data!`,
  };
}

// ── Message type ──────────────────────────────────────
interface ChatMessage {
  sender: "user" | "bot";
  text:   string;
  time:   string;
  rich?:  {
    score:        number;
    label:        string;
    trend:        string;
    confidence:   string;
    breakdown:    Record<string, number>;
    alerts:       Array<{ title: string; severity: string; node: string; time: string }>;
    intervention: string;
  };
}

// ══════════════════════════════════════════════════════
// COMPONENT
// ══════════════════════════════════════════════════════
export default function GlobalVitaBot({ isOpen, onClose, user, t }: GlobalVitaBotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "bot",
      text:   "Hello there! I'm VitaBot, your interactive health & socioeconomic AI companion. 🤖 I'm here to help you navigate early warning indicators, verify local stress alerts, and perform secure cloud backups. What can I explore for you today?",
      time:   new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [inputMsg,  setInputMsg]  = useState("");
  const [isTyping,  setIsTyping]  = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || isTyping) return;

    const userText = inputMsg.trim();
    const currTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setMessages(prev => [...prev, { sender: "user", text: userText, time: currTime }]);
    setInputMsg("");
    setIsTyping(true);

    const reply = await buildReply(userText, user);

    setMessages(prev => [
      ...prev,
      {
        sender: "bot",
        text:   reply.text,
        time:   new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        rich:   reply.rich,
      },
    ]);
    setIsTyping(false);
  };

  const selectQuickQuestion = (question: string) => {
    setInputMsg(question);
  };

  // ── Floating launcher ─────────────────────────────
  if (!isOpen) {
    return (
      <button
        onClick={onClose}
        id="vitabot-launcher"
        className="fixed bottom-24 right-6 sm:bottom-6 sm:right-6 z-50 bg-[#EA580C] hover:bg-orange-650 text-white p-3.5 rounded-full shadow-[0_10px_25px_-5px_rgba(234,88,12,0.4)] transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer border border-orange-500/10"
        title="Chat with VitaBot AI Assistant"
      >
        <Bot className="h-6 w-6 stroke-[2] animate-pulse" />
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-green-550 border-2 border-white dark:border-gray-950 font-bold text-[8px] text-white">
          ●
        </span>
      </button>
    );
  }

  // ── Chat window ───────────────────────────────────
  return (
    <div
      id="vitabot-workspace"
      className="fixed bottom-24 right-5 sm:bottom-6 sm:right-6 z-50 w-[350px] sm:w-[380px] h-[560px] bg-white dark:bg-gray-950 border border-orange-200 dark:border-orange-950/40 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col animate-fade-in select-none"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-orange-550 dark:from-orange-750 dark:to-orange-900 p-4 text-white flex items-center justify-between border-b border-orange-500/10">
        <div className="flex items-center space-x-2.5">
          <div className="h-9 w-9 bg-white/10 rounded-xl flex items-center justify-center shadow-xs">
            <Bot className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-display font-black text-xs tracking-tight uppercase flex items-center gap-1.5">
              VitaBot AI Workspace
              <Sparkles className="h-3 w-3 text-amber-200" />
            </h3>
            <span className="text-[10px] text-orange-100 font-mono tracking-wider">
              Early Warning Assistant
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/50 dark:bg-black/15 scrollbar-thin"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col space-y-1 max-w-[88%] ${
              msg.sender === "user" ? "ml-auto items-end" : "mr-auto items-start"
            }`}
          >
            <span className="text-[8.5px] font-mono text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">
              {msg.sender === "user" ? (user?.name || "Me") : "VitaBot 🤖"}
            </span>

            {/* Bubble */}
            <div
              className={`p-3 rounded-2xl text-[11px] leading-relaxed shadow-xs whitespace-pre-wrap ${
                msg.sender === "user"
                  ? "bg-orange-600 text-white rounded-tr-none font-medium"
                  : "bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 text-gray-800 dark:text-gray-205 rounded-tl-none"
              }`}
            >
              {msg.text}
            </div>

            {/* Rich card — only for bot messages with API data */}
            {msg.rich && (
              <div className="w-full mt-1 space-y-2">

                {/* Risk Score */}
                <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-850 rounded-xl p-3">
                  <div className="text-[9px] font-mono text-gray-400 uppercase mb-2">
                    Composite Risk Score
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      style={{ color: labelColor(msg.rich.label) }}
                      className="text-2xl font-black"
                    >
                      {msg.rich.score}%
                    </div>
                    <div>
                      <div
                        style={{
                          background: labelColor(msg.rich.label),
                          color: "#fff",
                          borderRadius: "20px",
                          padding: "2px 10px",
                          fontSize: "10px",
                          fontWeight: "bold",
                          display: "inline-block",
                        }}
                      >
                        {msg.rich.label}
                      </div>
                      <div
                        style={{
                          fontSize: "10px",
                          marginTop: "3px",
                          color:
                            msg.rich.trend === "UPWARD PRESSURE"
                              ? "#e74c3c"
                              : msg.rich.trend === "IMPROVING"
                              ? "#27ae60"
                              : "#f39c12",
                          fontWeight: "bold",
                        }}
                      >
                        ↑ {msg.rich.trend} · {msg.rich.confidence}
                      </div>
                    </div>
                  </div>

                  {/* Sectoral breakdown bars */}
                  <div className="mt-3 space-y-1.5">
                    <div className="text-[9px] font-mono text-gray-400 uppercase mb-1">
                      Sectoral Breakdown
                    </div>
                    {Object.entries(msg.rich.breakdown).map(([key, val]) => (
                      <div key={key}>
                        <div className="flex justify-between text-[9px] mb-0.5">
                          <span className="text-gray-500 capitalize">
                            {key.replace(/_/g, " ")}
                          </span>
                          <span className="font-bold text-gray-700 dark:text-gray-300">
                            {val}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full">
                          <div
                            style={{
                              width: `${val}%`,
                              background:
                                Number(val) > 60
                                  ? "#e74c3c"
                                  : Number(val) > 40
                                  ? "#f39c12"
                                  : "#27ae60",
                              height: "6px",
                              borderRadius: "9999px",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active Alerts */}
                {msg.rich.alerts.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[9px] font-mono text-gray-400 uppercase">
                      Active Alerts
                    </div>
                    {msg.rich.alerts.map((alert, j) => (
                      <div
                        key={j}
                        style={{
                          borderLeft: `3px solid ${severityColor(alert.severity)}`,
                          background: "#fff",
                        }}
                        className="rounded-lg p-2 border border-gray-100 dark:border-gray-850 dark:bg-gray-900"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-bold text-gray-800 dark:text-gray-200">
                            {alert.title}
                          </span>
                          <span
                            style={{
                              background: severityColor(alert.severity),
                              color: "#fff",
                              borderRadius: "4px",
                              padding: "1px 5px",
                              fontSize: "8px",
                              fontWeight: "bold",
                            }}
                          >
                            {alert.severity}
                          </span>
                        </div>
                        <div className="text-[9px] text-gray-400 mt-0.5">
                          {alert.node} · {alert.time}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Intervention */}
                <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/40 rounded-xl p-3">
                  <div className="text-[9px] font-mono text-orange-500 uppercase mb-1">
                    Recommended Intervention
                  </div>
                  <p className="text-[10px] text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {msg.rich.intervention}
                  </p>
                </div>

              </div>
            )}

            <span className="text-[8px] font-mono text-gray-400 px-1">
              {msg.time}
            </span>
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex flex-col space-y-1 max-w-[85%] mr-auto items-start">
            <span className="text-[8.5px] font-mono text-gray-400 uppercase tracking-widest px-1">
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

      {/* Suggested prompts */}
      {messages.length < 4 && (
        <div className="p-2.5 bg-white dark:bg-gray-950 border-t border-gray-100 dark:border-gray-855 space-y-1.5 shrink-0">
          <span className="text-[8px] font-mono text-gray-400 uppercase tracking-wider block">
            Suggested Inquiries
          </span>
          <div className="flex flex-wrap gap-1">
            {[
              { text: "Submit Alert Instructions",                              icon: AlertCircle },
              { text: `Socioeconomic stress of ${user?.localArea || "Kano"}`,  icon: HelpCircle  },
              { text: "Admin Database Cloud Backup",                            icon: HardDrive   },
            ].map((item, id) => (
              <button
                key={id}
                onClick={() => selectQuickQuestion(item.text)}
                className="text-[9.5px] font-sans font-bold text-orange-655 hover:text-white dark:text-orange-400 bg-orange-50 dark:bg-orange-950/15 hover:bg-orange-600 dark:hover:bg-orange-800 border border-orange-100 dark:border-orange-900/40 px-2 py-1 rounded-lg flex items-center space-x-1 cursor-pointer transition"
              >
                <item.icon className="h-3 w-3" />
                <span>{item.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input form */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 border-t border-gray-100 dark:border-gray-850 bg-white dark:bg-gray-950 flex gap-1.5 shrink-0"
      >
        <input
          type="text"
          value={inputMsg}
          onChange={e => setInputMsg(e.target.value)}
          placeholder="Ask VitaBot anything regarding regional indicators..."
          className="flex-1 text-xs border border-gray-205 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-850 dark:text-white rounded-xl px-3 py-2.5 focus:outline-hidden focus:border-orange-500 placeholder-gray-400"
        />
        <button
          type="submit"
          disabled={isTyping}
          className="p-2.5 bg-orange-600 hover:bg-orange-750 text-white rounded-xl transition cursor-pointer flex items-center justify-center hover:scale-105 active:scale-95 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}