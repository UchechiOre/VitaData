import { useState, useRef, useEffect } from "react";

// ── Types ─────────────────────────────────────────────
interface Message {
  role:      "bot" | "user";
  text:      string;
  alerts?:   Alert[];
  breakdown?: Record<string, number>;
  score?:    number;
  label?:    string;
  trend?:    string;
}

interface Alert {
  title:    string;
  severity: string;
  node:     string;
  time:     string;
}

// ── Constants ─────────────────────────────────────────
const API_URL = "http://localhost:8000/predict";

const SUGGESTED = [
  "Submit Alert Instructions",
  "Socioeconomic stress of Kano Municipal",
  "Admin Database Cloud Backup",
];

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "#e74c3c",
  MODERATE: "#f39c12",
  LOW:      "#27ae60",
};

const TREND_COLOR: Record<string, string> = {
  "UPWARD PRESSURE": "#e74c3c",
  "STABLE":          "#f39c12",
  "IMPROVING":       "#27ae60",
};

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
};

// ── Helper: detect LGA from message ──────────────────
function detectLGA(text: string): string | null {
  const lower = text.toLowerCase();
  for (const key of Object.keys(LGA_MAP)) {
    if (lower.includes(key)) return key;
  }
  return null;
}

// ── Helper: call your FastAPI ─────────────────────────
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

// ── Helper: build bot response from user message ──────
async function buildResponse(userText: string): Promise<Message> {
  const lower = userText.toLowerCase();

  // ── Greetings ──
  if (lower.match(/^(hi|hello|hey|good morning|good evening)/)) {
    return {
      role: "bot",
      text: "Hello! I'm VitaBot, your VitaData AI assistant. I can check risk levels for any Nigerian LGA, show active alerts, and provide intervention recommendations. Try asking about Kano, Lagos, Borno, Katsina, or any other area!",
    };
  }

  // ── What can you do ──
  if (lower.includes("what can you") || lower.includes("help")) {
    return {
      role: "bot",
      text: "I can help you with:\n\n• 📊 Risk analysis for any Nigerian LGA\n• 🚨 Active early warning alerts\n• 💡 Intervention recommendations\n• 📈 Socioeconomic trend forecasts\n• 🏥 Sectoral breakdowns (food, health, water, education, sanitation)\n\nJust ask something like 'What is the risk level in Kano?' or 'Show me alerts for Borno'.",
    };
  }

  // ── Alert instructions ──
  if (lower.includes("alert instruction") || lower.includes("submit alert")) {
    return {
      role: "bot",
      text: "To submit an alert:\n\n1. Click 'Submit Report' in the bottom navigation\n2. Select your LGA from the dropdown\n3. Choose the issue type (Food, Health, Water, etc.)\n4. Describe the situation briefly\n5. Submit — your report enters the VitaData pipeline immediately\n\nReports are verified by VitaBot AI before being escalated to authorities.",
    };
  }

  // ── Database / backup ──
  if (lower.includes("database") || lower.includes("backup") || lower.includes("cloud")) {
    return {
      role: "bot",
      text: "VitaData uses Firebase Firestore for real-time data storage with automatic cloud backups every 24 hours. All submissions are encrypted and geo-tagged. Admin database access requires elevated permissions — contact your system administrator for cloud backup configuration.",
    };
  }

  // ── LGA risk query ──
  const lgaKey = detectLGA(userText);
  if (lgaKey) {
    try {
      const data = await callAPI(lgaKey);
      const breakdown = data.sectoral_breakdown;

      return {
        role:      "bot",
        text:      data.ai_prediction.narrative,
        score:     data.composite_risk_score,
        label:     data.risk_label,
        trend:     data.ai_prediction.forecast_trend,
        alerts:    data.active_alerts,
        breakdown: breakdown,
      };
    } catch {
      return {
        role: "bot",
        text: `I couldn't reach the VitaData API right now. Please make sure the API server is running at ${API_URL} and try again.`,
      };
    }
  }

  // ── Intervention ──
  if (lower.includes("intervention") || lower.includes("recommend") || lower.includes("action")) {
    return {
      role: "bot",
      text: "To get specific intervention recommendations, please mention an LGA. For example: 'What interventions are needed in Zamfara?' and I'll pull the latest risk data and recommended actions from the VitaData model.",
    };
  }

  // ── Fallback ──
  return {
    role: "bot",
    text: `I'm not sure I understood that. Try asking:\n\n• "What is the risk level in Kano?"\n• "Show alerts for Borno"\n• "Socioeconomic stress of Katsina"\n• "What interventions are needed in Zamfara?"\n\nI support all major Nigerian LGAs.`,
  };
}

// ══════════════════════════════════════════════════════
// VITABOT COMPONENT
// ══════════════════════════════════════════════════════
export default function VitaBot() {
  const [open,    setOpen]    = useState(false);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "Hello there! I'm VitaBot, your interactive health & socioeconomic AI companion. 🤖 I'm here to help you navigate early warning indicators, verify local stress alerts, and perform secure cloud backups. What can I explore for you today?",
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    setInput("");

    const userMsg: Message = { role: "user", text };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    const botMsg = await buildResponse(text);
    setMessages(prev => [...prev, botMsg]);
    setLoading(false);
  };

  return (
    <>
      {/* ── Floating Button ── */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position:     "fixed",
          bottom:       "24px",
          right:        "24px",
          width:        "56px",
          height:       "56px",
          borderRadius: "50%",
          background:   "#e85d04",
          border:       "none",
          cursor:       "pointer",
          display:      "flex",
          alignItems:   "center",
          justifyContent: "center",
          boxShadow:    "0 4px 16px rgba(232,93,4,0.5)",
          zIndex:       9999,
          fontSize:     "22px",
        }}
      >
        {open ? "✕" : "🤖"}
      </button>

      {/* ── Chat Window ── */}
      {open && (
        <div style={{
          position:     "fixed",
          bottom:       "90px",
          right:        "24px",
          width:        "380px",
          height:       "580px",
          background:   "#fff",
          borderRadius: "16px",
          boxShadow:    "0 8px 40px rgba(0,0,0,0.18)",
          display:      "flex",
          flexDirection:"column",
          zIndex:       9998,
          overflow:     "hidden",
          fontFamily:   "sans-serif",
        }}>

          {/* Header */}
          <div style={{
            background: "#e85d04",
            padding:    "16px",
            color:      "#fff",
          }}>
            <div style={{ fontSize: "11px", letterSpacing: "1px", opacity: 0.8 }}>
              VITABOT AI WORKSPACE 🤖
            </div>
            <div style={{ fontSize: "13px", marginTop: "2px" }}>
              Early Warning Assistant
            </div>
          </div>

          {/* Messages */}
          <div style={{
            flex:       1,
            overflowY:  "auto",
            padding:    "16px",
            display:    "flex",
            flexDirection: "column",
            gap:        "12px",
          }}>
            {messages.map((msg, i) => (
              <div key={i}>

                {/* Label */}
                <div style={{
                  fontSize:   "10px",
                  fontWeight: "bold",
                  color:      "#999",
                  marginBottom: "4px",
                  textAlign:  msg.role === "user" ? "right" : "left",
                }}>
                  {msg.role === "bot" ? "VITABOT 🤖" : "YOU"}
                </div>

                {/* Bubble */}
                <div style={{
                  background:   msg.role === "bot" ? "#f5f5f5" : "#e85d04",
                  color:        msg.role === "bot" ? "#222" : "#fff",
                  borderRadius: msg.role === "bot" ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
                  padding:      "12px 14px",
                  fontSize:     "13px",
                  lineHeight:   "1.6",
                  whiteSpace:   "pre-wrap",
                  alignSelf:    msg.role === "user" ? "flex-end" : "flex-start",
                  maxWidth:     "90%",
                }}>
                  {msg.text}
                </div>

                {/* Risk Score Card */}
                {msg.score !== undefined && (
                  <div style={{
                    marginTop:    "10px",
                    background:   "#fff",
                    border:       "1px solid #eee",
                    borderRadius: "12px",
                    padding:      "12px",
                  }}>
                    <div style={{ fontSize: "11px", color: "#999", marginBottom: "6px" }}>
                      COMPOSITE RISK SCORE
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{
                        fontSize:   "28px",
                        fontWeight: "bold",
                        color:      msg.score > 60 ? "#e74c3c" : msg.score > 40 ? "#f39c12" : "#27ae60",
                      }}>
                        {msg.score}%
                      </div>
                      <div>
                        <div style={{
                          background:   msg.label === "Critical" ? "#e74c3c" : msg.label === "High" ? "#f39c12" : "#27ae60",
                          color:        "#fff",
                          borderRadius: "20px",
                          padding:      "2px 10px",
                          fontSize:     "11px",
                          fontWeight:   "bold",
                        }}>
                          {msg.label}
                        </div>
                        <div style={{
                          fontSize:  "11px",
                          marginTop: "4px",
                          color:     TREND_COLOR[msg.trend ?? ""] ?? "#999",
                          fontWeight: "bold",
                        }}>
                          ↑ {msg.trend}
                        </div>
                      </div>
                    </div>

                    {/* Sectoral Breakdown */}
                    {msg.breakdown && (
                      <div style={{ marginTop: "10px" }}>
                        <div style={{ fontSize: "11px", color: "#999", marginBottom: "6px" }}>
                          SECTORAL BREAKDOWN
                        </div>
                        {Object.entries(msg.breakdown).map(([key, val]) => (
                          <div key={key} style={{ marginBottom: "6px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                              <span style={{ textTransform: "capitalize" }}>
                                {key.replace(/_/g, " ")}
                              </span>
                              <span style={{ fontWeight: "bold" }}>{val}%</span>
                            </div>
                            <div style={{ background: "#eee", borderRadius: "4px", height: "5px", marginTop: "2px" }}>
                              <div style={{
                                width:        `${val}%`,
                                height:       "5px",
                                borderRadius: "4px",
                                background:   Number(val) > 60 ? "#e74c3c" : Number(val) > 40 ? "#f39c12" : "#27ae60",
                              }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Alerts */}
                {msg.alerts && msg.alerts.length > 0 && (
                  <div style={{ marginTop: "10px" }}>
                    <div style={{ fontSize: "11px", color: "#999", marginBottom: "6px" }}>
                      ACTIVE ALERTS & EARLY INDICATORS
                    </div>
                    {msg.alerts.map((alert, j) => (
                      <div key={j} style={{
                        background:   "#fff",
                        border:       `1px solid ${SEVERITY_COLOR[alert.severity] ?? "#eee"}`,
                        borderLeft:   `4px solid ${SEVERITY_COLOR[alert.severity] ?? "#eee"}`,
                        borderRadius: "8px",
                        padding:      "8px 12px",
                        marginBottom: "6px",
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ fontWeight: "bold", fontSize: "12px" }}>
                            {alert.title}
                          </div>
                          <div style={{
                            background:   SEVERITY_COLOR[alert.severity] ?? "#eee",
                            color:        "#fff",
                            borderRadius: "4px",
                            padding:      "1px 6px",
                            fontSize:     "10px",
                            fontWeight:   "bold",
                          }}>
                            {alert.severity}
                          </div>
                        </div>
                        <div style={{ fontSize: "11px", color: "#777", marginTop: "2px" }}>
                          {alert.node} · {alert.time}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Loading indicator */}
            {loading && (
              <div style={{ fontSize: "12px", color: "#999", fontStyle: "italic" }}>
                VitaBot is analysing...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested Inquiries */}
          {messages.length === 1 && (
            <div style={{ padding: "0 16px 8px" }}>
              <div style={{ fontSize: "10px", color: "#999", marginBottom: "6px" }}>
                SUGGESTED INQUIRIES
              </div>
              {SUGGESTED.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  style={{
                    display:      "block",
                    width:        "100%",
                    textAlign:    "left",
                    background:   i === 0 ? "#fff0e8" : "transparent",
                    border:       "1px solid #eee",
                    borderRadius: "8px",
                    padding:      "8px 12px",
                    fontSize:     "12px",
                    cursor:       "pointer",
                    marginBottom: "4px",
                    color:        i === 0 ? "#e85d04" : "#444",
                    fontWeight:   i === 0 ? "bold" : "normal",
                  }}
                >
                  {i === 0 ? "⚠️" : i === 1 ? "📊" : "🗄️"} {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{
            borderTop: "1px solid #eee",
            padding:   "12px 16px",
            display:   "flex",
            gap:       "8px",
          }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && send(input)}
              placeholder="Ask VitaBot anything about regional indicators..."
              style={{
                flex:         1,
                border:       "1px solid #eee",
                borderRadius: "20px",
                padding:      "8px 14px",
                fontSize:     "13px",
                outline:      "none",
              }}
            />
            <button
              onClick={() => send(input)}
              disabled={loading}
              style={{
                background:   "#e85d04",
                border:       "none",
                borderRadius: "50%",
                width:        "36px",
                height:       "36px",
                cursor:       "pointer",
                color:        "#fff",
                fontSize:     "16px",
                display:      "flex",
                alignItems:   "center",
                justifyContent: "center",
              }}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}