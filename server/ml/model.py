# model.py
import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from sklearn.preprocessing import LabelEncoder
import joblib
import random

# ── STEP 1: Generate Synthetic Submission Data ────────
# In the real product, this comes from actual user submissions
# For now we simulate what those submissions would look like

random.seed(42)
np.random.seed(42)

LGAS = [
    # Katsina (High Risk)
    "katsina_charanchi", "katsina_bindawa", "katsina_dan_musa",
    "katsina_sandamu", "katsina_batsari", "katsina_mashi",
    "katsina_danja", "katsina_sabuwa", "katsina_faskari", "katsina_kafur",

    # Zamfara (High Risk)
    "zamfara_gusau", "zamfara_talata_mafara", "zamfara_kaura_namoda",
    "zamfara_zurmi", "zamfara_birnin_magaji",

    # Borno (High Risk)
    "borno_chibok", "borno_shani", "borno_konduga",
    "borno_gwoza", "borno_damboa",

    # Yobe (High Risk)
    "yobe_gulani", "yobe_fika", "yobe_bursari",
    "yobe_damaturu", "yobe_geidam",

    # Kebbi (High Risk)
    "kebbi_fakai", "kebbi_arewa_dandi", "kebbi_birnin_kebbi",
    "kebbi_aliero", "kebbi_bagudo",

    # Adamawa (High Risk)
    "adamawa_madagali", "adamawa_teungo", "adamawa_yola",
    "adamawa_michika", "adamawa_mubi",

    # Sokoto (High Risk)
    "sokoto_central", "sokoto_wurno", "sokoto_goronyo",
    "sokoto_illela", "sokoto_gwadabawa",

    # Bauchi (Medium Risk)
    "bauchi_central", "bauchi_alkaleri", "bauchi_tafawa_balewa",
    "bauchi_dass", "bauchi_ganjuwa",

    # Gombe (Medium Risk)
    "gombe_municipal", "gombe_funakaye", "gombe_nafada",
    "gombe_dukku", "gombe_kaltungo",

    # Taraba (Medium Risk)
    "taraba_jalingo", "taraba_karim_lamido", "taraba_wukari",
    "taraba_bali", "taraba_gashaka",

    # Niger (Medium Risk)
    "niger_minna", "niger_bida", "niger_kontagora",
    "niger_suleja", "niger_lapai",

    # Kaduna (Medium Risk)
    "kaduna_central", "kaduna_zaria", "kaduna_kafanchan",
    "kaduna_kachia", "kaduna_lere",

    # Kano (Medium Risk)
    "kano_municipal", "kano_nassarawa", "kano_tarauni",
    "kano_ungogo", "kano_kumbotso",

    # Kwara (Medium Risk)
    "kwara_ilorin", "kwara_offa", "kwara_pategi",
    "kwara_lafiagi", "kwara_share",

    # Plateau (Medium Risk)
    "plateau_jos_north", "plateau_jos_south", "plateau_barkin_ladi",
    "plateau_pankshin", "plateau_shendam",

    # Enugu (Moderate Risk)
    "enugu_north", "enugu_south", "enugu_udi",
    "enugu_igbo_eze", "enugu_nkanu",

    # Anambra (Moderate Risk)
    "anambra_onitsha", "anambra_awka", "anambra_nnewi",
    "anambra_ihiala", "anambra_ogbaru",

    # Imo (Moderate Risk)
    "imo_owerri", "imo_orlu", "imo_okigwe",
    "imo_mbaise", "imo_ngor_okpala",

    # Oyo (Moderate Risk)
    "oyo_ibadan", "oyo_ogbomosho", "oyo_oyo",
    "oyo_iseyin", "oyo_saki",

    # Osun (Moderate Risk)
    "osun_osogbo", "osun_ile_ife", "osun_ilesa",
    "osun_ede", "osun_ikirun",

    # Lagos (Low Risk)
    "lagos_ikeja", "lagos_surulere", "lagos_eti_osa",
    "lagos_apapa", "lagos_kosofe",

    # Rivers (Low Risk)
    "rivers_portharcourt", "rivers_obio_akpor", "rivers_eleme",
    "rivers_etche", "rivers_ikwerre",

    # Delta (Low Risk)
    "delta_warri", "delta_uvwie", "delta_asaba",
    "delta_oshimili", "delta_sapele",

    # Abuja FCT (Low Risk)
    "abuja_gwagwalada", "abuja_municipal", "abuja_kuje",
    "abuja_bwari", "abuja_abaji",

    # Edo (Low Risk)
    "edo_benin", "edo_oredo", "edo_egor",
    "edo_ikpoba_okha", "edo_ovia"
]

def generate_submissions(n_lgas=30, submissions_per_lga=100):
    """
    Simulates user submissions from the VitaData platform.
    Each submission represents one person reporting conditions
    in their area across 7 risk dimensions.
    """
    records = []

    for lga in LGAS:
        # Assign a base risk profile per LGA
        # Northern LGAs tend to have higher risk
        if any(x in lga for x in ['katsina', 'borno', 'zamfara', 'yobe', 'kebbi', 'sokoto']):
            base_risk = 0.75
        elif any(x in lga for x in ['lagos', 'rivers', 'abuja', 'delta', 'edo']):
            base_risk = 0.30
        else:
            base_risk = 0.55

        for _ in range(submissions_per_lga):
            # Each person reports their experience
            # Higher base_risk = more people reporting problems
            record = {
                'lga':              lga,
                'poverty_index':    round(np.clip(np.random.normal(base_risk, 0.15), 0, 1), 3),
                'food_security':    round(np.clip(np.random.normal(base_risk, 0.15), 0, 1), 3),
                'health_risk':      round(np.clip(np.random.normal(base_risk, 0.15), 0, 1), 3),
                'education_risk':   round(np.clip(np.random.normal(base_risk, 0.15), 0, 1), 3),
                'flood_risk':       round(np.clip(np.random.normal(base_risk * 0.8, 0.15), 0, 1), 3),
                'water_access':     round(np.clip(np.random.normal(base_risk, 0.15), 0, 1), 3),
                'sanitation_risk':  round(np.clip(np.random.normal(base_risk, 0.15), 0, 1), 3),
            }
            records.append(record)

    return pd.DataFrame(records)


# ── STEP 2: Aggregate Submissions to LGA Level ────────
def aggregate_to_lga(submissions_df):
    """
    Takes individual submissions and aggregates them per LGA.
    This is what the model actually trains on — LGA-level averages
    of all submissions received.
    """
    lga_df = submissions_df.groupby('lga').agg(
        total_submissions   = ('poverty_index',   'count'),
        poverty_index       = ('poverty_index',   'mean'),
        food_security       = ('food_security',   'mean'),
        health_risk         = ('health_risk',     'mean'),
        education_risk      = ('education_risk',  'mean'),
        flood_risk          = ('flood_risk',      'mean'),
        water_access        = ('water_access',    'mean'),
        sanitation_risk     = ('sanitation_risk', 'mean'),
    ).reset_index()

    # Round everything to 3 decimal places
    numeric_cols = ['poverty_index', 'food_security', 'health_risk',
                    'education_risk', 'flood_risk', 'water_access', 'sanitation_risk']
    lga_df[numeric_cols] = lga_df[numeric_cols].round(3)

    return lga_df


# ── STEP 3: Create Risk Labels ────────────────────────
def assign_risk_label(row):
    """
    Assigns Critical / High / Moderate based on composite score.
    Composite score = weighted average of all 7 risk dimensions.
    """
    composite = (
        row['poverty_index']   * 0.20 +
        row['food_security']   * 0.20 +
        row['health_risk']     * 0.20 +
        row['education_risk']  * 0.10 +
        row['flood_risk']      * 0.10 +
        row['water_access']    * 0.10 +
        row['sanitation_risk'] * 0.10
    )

    if composite >= 0.65:
        return 'Critical'
    elif composite >= 0.45:
        return 'High'
    else:
        return 'Moderate'


# ── STEP 4: Train the Model ───────────────────────────
print("Generating submissions...")
submissions = generate_submissions()
print(f"Total submissions: {len(submissions)}")

print("Aggregating to LGA level...")
lga_data = aggregate_to_lga(submissions)

# Calculate composite score for each LGA
lga_data['composite_risk_score'] = (
    lga_data['poverty_index']   * 0.20 +
    lga_data['food_security']   * 0.20 +
    lga_data['health_risk']     * 0.20 +
    lga_data['education_risk']  * 0.10 +
    lga_data['flood_risk']      * 0.10 +
    lga_data['water_access']    * 0.10 +
    lga_data['sanitation_risk'] * 0.10
).round(3)

# Assign labels
lga_data['risk_label'] = lga_data.apply(assign_risk_label, axis=1)
print("\nLabel distribution:")
print(lga_data['risk_label'].value_counts())

# Features and target
FEATURES = [
    'poverty_index', 'food_security', 'health_risk',
    'education_risk', 'flood_risk', 'water_access', 'sanitation_risk'
]

X = lga_data[FEATURES]
y = lga_data['risk_label']

# Encode labels
le = LabelEncoder()
y_encoded = le.fit_transform(y)
print("\nLabel mapping:")
for i, label in enumerate(le.classes_):
    print(f"  {label} → {i}")

# Train/test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y_encoded, test_size=0.2, random_state=42
)

# Train model
print("\nTraining model...")
model = GradientBoostingClassifier(
    n_estimators=100,
    max_depth=4,
    learning_rate=0.1,
    random_state=42
)
model.fit(X_train, y_train)

# Evaluate
y_pred = model.predict(X_test)
print(f"\nModel Performance:")
print(classification_report(y_test, y_pred, target_names=le.classes_))

# ── STEP 5: Save Everything ───────────────────────────
joblib.dump(model,    "vitadata_model.pkl")
joblib.dump(le,       "vitadata_encoder.pkl")
lga_data.to_csv("vitadata_lga_scores.csv", index=False)
submissions.to_csv("vitadata_submissions.csv", index=False)

print("\nSaved:")
print("  vitadata_model.pkl")
print("  vitadata_encoder.pkl")
print("  vitadata_lga_scores.csv")
print("  vitadata_submissions.csv")