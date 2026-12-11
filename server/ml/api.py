# api.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import numpy as np
import json
import random

# ── Load Model ────────────────────────────────────────
model = joblib.load("vitadata_model.pkl")
le    = joblib.load("vitadata_encoder.pkl")

app = FastAPI(title="VitaData AI Risk API")

# Allow frontend team to call this from any origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Input Schema ──────────────────────────────────────
class SubmissionInput(BaseModel):
    lga_name:          str
    poverty_index:     float
    food_security:     float
    health_risk:       float
    education_risk:    float
    flood_risk:        float
    water_access:      float
    sanitation_risk:   float
    total_submissions: int = 1


# ── Helper: Generate Alerts ───────────────────────────
def generate_alerts(data: dict) -> list:
    alerts = []

    if data['food_security'] > 0.70:
        alerts.append({
            "title":    "Food Crisis Surge",
            "severity": "CRITICAL",
            "node":     f"{data['lga_name']}, Central Market",
            "time":     "Just now"
        })

    if data['health_risk'] > 0.70:
        alerts.append({
            "title":    "Acute Health Access Gap",
            "severity": "CRITICAL",
            "node":     data['lga_name'],
            "time":     "Issued 1 hour ago"
        })

    if data['water_access'] > 0.65:
        alerts.append({
            "title":    "Water Scarcity Alert",
            "severity": "CRITICAL",
            "node":     data['lga_name'],
            "time":     "Issued 2 hours ago"
        })

    if data['flood_risk'] > 0.60:
        alerts.append({
            "title":    "Flood Risk Warning",
            "severity": "MODERATE",
            "node":     data['lga_name'],
            "time":     "Issued 3 hours ago"
        })

    if data['sanitation_risk'] > 0.60:
        alerts.append({
            "title":    "Malaria Vector Proliferation Risk",
            "severity": "MODERATE",
            "node":     data['lga_name'],
            "time":     "Issued 1 day ago"
        })

    if not alerts:
        alerts.append({
            "title":    "No Critical Alerts",
            "severity": "LOW",
            "node":     data['lga_name'],
            "time":     "All clear"
        })

    return alerts


# ── Helper: Smart AI Narrative (No API needed) ────────
def generate_smart_narrative(lga_name: str, risk_data: dict, risk_label: str) -> dict:
    """
    Generates intelligent, context-aware narratives based on
    the actual risk scores — no external API needed.
    Reads the data and produces meaningful insights.
    """

    # Find the top 2 highest risk factors
    risk_factors = {
        "food security":   risk_data['food_security'],
        "health access":   risk_data['health_risk'],
        "water access":    risk_data['water_access'],
        "sanitation":      risk_data['sanitation_risk'],
        "education":       risk_data['education_risk'],
        "flood exposure":  risk_data['flood_risk'],
        "poverty":         risk_data['poverty_index'],
    }

    sorted_factors = sorted(risk_factors.items(), key=lambda x: x[1], reverse=True)
    top_factor     = sorted_factors[0][0]
    second_factor  = sorted_factors[1][0]
    top_score      = round(sorted_factors[0][1] * 100, 1)
    second_score   = round(sorted_factors[1][1] * 100, 1)

    # Find the lowest risk factor (bright spot)
    lowest_factor  = sorted_factors[-1][0]
    lowest_score   = round(sorted_factors[-1][1] * 100, 1)

    # Determine forecast trend based on composite score
    composite = risk_data['poverty_index'] * 0.20 + \
                risk_data['food_security'] * 0.20 + \
                risk_data['health_risk']   * 0.20 + \
                risk_data['education_risk']* 0.10 + \
                risk_data['flood_risk']    * 0.10 + \
                risk_data['water_access']  * 0.10 + \
                risk_data['sanitation_risk'] * 0.10

    if composite >= 0.65:
        forecast_trend = "UPWARD PRESSURE"
    elif composite >= 0.45:
        forecast_trend = "STABLE"
    else:
        forecast_trend = "IMPROVING"

    # Build narrative based on risk label and top factors
    if risk_label == "Critical":
        narrative = (
            f"{lga_name.replace('_', ' ').title()} is facing a critical vulnerability crisis, "
            f"with {top_factor} at {top_score}% and {second_factor} at {second_score}% "
            f"representing the most severe pressure points. "
            f"Compounding poverty indicators suggest that without immediate intervention, "
            f"conditions are projected to deteriorate further within the next 30 days."
        )
        intervention = (
            f"1. Deploy emergency response teams to address {top_factor} shortage immediately. "
            f"2. Coordinate with NGOs and government agencies to establish {second_factor} support infrastructure. "
            f"3. Activate community health workers for door-to-door vulnerability assessment "
            f"and distribute emergency relief resources to the most affected households."
        )

    elif risk_label == "High":
        narrative = (
            f"{lga_name.replace('_', ' ').title()} shows high vulnerability driven primarily "
            f"by {top_factor} risk at {top_score}% and {second_factor} stress at {second_score}%. "
            f"While {lowest_factor} remains relatively stable at {lowest_score}%, "
            f"the overall risk trajectory requires urgent preventive action to avoid escalation."
        )
        intervention = (
            f"1. Prioritise {top_factor} intervention through targeted resource allocation "
            f"and community-based programmes. "
            f"2. Strengthen {second_factor} infrastructure with support from local government. "
            f"3. Increase monitoring frequency to weekly assessments and deploy early warning "
            f"systems to track deterioration across all risk dimensions."
        )

    else:  # Moderate
        narrative = (
            f"{lga_name.replace('_', ' ').title()} presents a moderate risk profile, "
            f"with {top_factor} at {top_score}% identified as the primary concern. "
            f"Relative stability in {lowest_factor} at {lowest_score}% provides a foundation "
            f"for targeted interventions before conditions escalate to a higher risk tier."
        )
        intervention = (
            f"1. Focus preventive resources on improving {top_factor} access "
            f"through community-led initiatives and local partnerships. "
            f"2. Maintain monthly monitoring cycles and engage local cooperatives "
            f"to strengthen {second_factor} resilience. "
            f"3. Invest in education and livelihood programmes to build long-term "
            f"community capacity and reduce future vulnerability."
        )

    return {
        "prediction_narrative":     narrative,
        "forecast_trend":           forecast_trend,
        "recommended_intervention": intervention
    }


# ── Main Prediction Endpoint ──────────────────────────
@app.post("/predict")
async def predict(data: SubmissionInput):

    # Prepare features
    features = np.array([[
        data.poverty_index,
        data.food_security,
        data.health_risk,
        data.education_risk,
        data.flood_risk,
        data.water_access,
        data.sanitation_risk
    ]])

    # Model prediction
    pred_number   = model.predict(features)
    pred_label    = le.inverse_transform(pred_number)[0]
    probabilities = model.predict_proba(features)[0]
    confidence    = round(float(np.max(probabilities)) * 100, 1)

    # Composite score (0-100)
    composite_score = round((
        data.poverty_index   * 0.20 +
        data.food_security   * 0.20 +
        data.health_risk     * 0.20 +
        data.education_risk  * 0.10 +
        data.flood_risk      * 0.10 +
        data.water_access    * 0.10 +
        data.sanitation_risk * 0.10
    ) * 100, 1)

    # Sectoral breakdown
    sectoral_breakdown = {
        "food_security_risk":  round(data.food_security   * 100, 1),
        "health_risk_gap":     round(data.health_risk     * 100, 1),
        "education_risk":      round(data.education_risk  * 100, 1),
        "water_scarcity_risk": round(data.water_access    * 100, 1),
        "sanitation_risk":     round(data.sanitation_risk * 100, 1),
    }

    # Active alerts
    alerts = generate_alerts(data.__dict__)

    # Smart AI narrative — no external API needed
    risk_data_dict = {
        "poverty_index":   data.poverty_index,
        "food_security":   data.food_security,
        "health_risk":     data.health_risk,
        "education_risk":  data.education_risk,
        "flood_risk":      data.flood_risk,
        "water_access":    data.water_access,
        "sanitation_risk": data.sanitation_risk,
    }
    ai_narrative = generate_smart_narrative(data.lga_name, risk_data_dict, pred_label)

    return {
        "lga_name":             data.lga_name,
        "total_submissions":    data.total_submissions,
        "composite_risk_score": composite_score,
        "risk_label":           pred_label,
        "confidence":           f"{confidence}%",
        "sectoral_breakdown":   sectoral_breakdown,
        "active_alerts":        alerts,
        "ai_prediction": {
            "narrative":                ai_narrative["prediction_narrative"],
            "forecast_trend":           ai_narrative["forecast_trend"],
            "ai_score_output":          f"{composite_score}% Severity",
            "recommended_intervention": ai_narrative["recommended_intervention"]
        },
        "probabilities": {
            label: round(float(prob) * 100, 1)
            for label, prob in zip(le.classes_, probabilities)
        }
    }


# ── Health Check ──────────────────────────────────────
@app.get("/")
def home():
    return {"message": "VitaData AI Risk API is running"}