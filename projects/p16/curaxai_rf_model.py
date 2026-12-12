import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

DISTRESS_LEXICON = [
    "panic", "overwhelm", "severe", "acute", "shortness of breath",
    "chest pressure", "racing", "unable", "disorientation",
    "hyperventilation", "trembling", "extreme", "anxious", "fog",
]
CALM_LEXICON = ["calm", "normal", "fine", "steady", "routine", "mild", "slight", "alert"]


def parse_note_valence(text: str) -> float:
    """Compute normalized emotional/distress valence (-1.0 to +1.0) from free-text triage notes."""
    lowered = str(text).lower()
    neg_hits = sum(1 for term in DISTRESS_LEXICON if term in lowered)
    pos_hits = sum(1 for term in CALM_LEXICON if term in lowered)
    return round((pos_hits - neg_hits) / max(1, (pos_hits + neg_hits)), 3)


def print_data_caveat() -> None:
    """Print clear limitations regarding synthetic survey data and clinical deployment."""
    print("\n--- DATA & CLINICAL DEPLOYMENT CAVEAT ---")
    print(
        "Note: This dataset (N=450) is synthetic/simulated around validated clinical scales "
        "(PHQ-15 somatic burden, GAD-7 anxiety, PHQ-9 mood, and NASA-TLX cognitive load) "
        "plus triage notes. Real clinical deployment requires de-identified real-world data, "
        "probability calibration, and human-in-the-loop clinician oversight."
    )


def analyze_errors(X_test: pd.DataFrame, y_test: pd.Series, y_pred: np.ndarray) -> pd.DataFrame:
    """Inspect misclassified records in the held-out test set."""
    eval_df = X_test.copy()
    eval_df["true_tier"] = y_test.values
    eval_df["pred_tier"] = y_pred
    errors = eval_df[eval_df["true_tier"] != eval_df["pred_tier"]].copy()

    print(f"\n--- ERROR ANALYSIS (Test n={len(eval_df)}, Misclassified={len(errors)}) ---")
    cols = [
        "somatic_burden_phq15",
        "gad7_anxiety",
        "cognitive_load_tlx",
        "note_valence_score",
        "true_tier",
        "pred_tier",
    ]
    print(errors[cols].to_string())

    high_fn = errors[errors["true_tier"] == "High"]
    if not high_fn.empty:
        row = high_fn.iloc[0]
        print(
            f"\nBorderline High-Acuity Case -> somatic={row['somatic_burden_phq15']}, "
            f"gad7={row['gad7_anxiety']}, cog_load={row['cognitive_load_tlx']}, "
            f"valence={row['note_valence_score']} | True: {row['true_tier']} vs. Pred: {row['pred_tier']}"
        )
    return errors


def simulate_what_if_patients(model_pipeline: Pipeline) -> pd.DataFrame:
    """Score 3 hypothetical 'what-if' patient profiles for an interactive demo."""
    scenarios = pd.DataFrame([
        {
            "scenario": "High Physical / Low Psych",
            "age": 48,
            "somatic_burden_phq15": 18.0,
            "heart_rate_bpm": 96,
            "sleep_disruption": 3.0,
            "gad7_anxiety": 3,
            "phq9_mood": 4,
            "cognitive_load_tlx": 28.0,
            "triage_notes": "Persistent joint ache and soreness, feeling calm and steady overall.",
        },
        {
            "scenario": "Low Physical / High Anxiety & Distress Note",
            "age": 24,
            "somatic_burden_phq15": 4.0,
            "heart_rate_bpm": 104,
            "sleep_disruption": 8.0,
            "gad7_anxiety": 17,
            "phq9_mood": 14,
            "cognitive_load_tlx": 82.0,
            "triage_notes": "Severe panic and racing thoughts, overwhelmed and unable to concentrate.",
        },
        {
            "scenario": "Low Acuity / Routine Check",
            "age": 29,
            "somatic_burden_phq15": 3.0,
            "heart_rate_bpm": 70,
            "sleep_disruption": 2.0,
            "gad7_anxiety": 2,
            "phq9_mood": 2,
            "cognitive_load_tlx": 20.0,
            "triage_notes": "Routine check-in for slight mild stiffness, sleeping fine and calm.",
        },
    ])
    scenarios["note_valence_score"] = scenarios["triage_notes"].apply(parse_note_valence)
    preds = model_pipeline.predict(scenarios)
    probs = model_pipeline.predict_proba(scenarios)

    scenarios["predicted_tier"] = preds
    scenarios["max_confidence"] = np.round(probs.max(axis=1), 3)

    print("\n--- LIVE 'WHAT-IF' PATIENT SIMULATOR ---")
    show_cols = [
        "scenario",
        "somatic_burden_phq15",
        "gad7_anxiety",
        "cognitive_load_tlx",
        "note_valence_score",
        "predicted_tier",
        "max_confidence",
    ]
    print(scenarios[show_cols].to_string(index=False))
    return scenarios


def save_three_graphs(
    acc_phys: float,
    acc_psych: float,
    acc_full: float,
    cv_mean: float,
    importances: pd.Series,
    y_test: pd.Series,
    y_pred: np.ndarray,
    out_dir: str,
) -> dict:
    """Save 3 separate high-resolution PNG graphs into out_dir."""
    os.makedirs(out_dir, exist_ok=True)
    plt.rcParams["font.sans-serif"] = "DejaVu Sans"

    # 1. 3-Step Accuracy Ablation
    fig1, ax1 = plt.subplots(figsize=(6.8, 4.8))
    fig1.patch.set_facecolor("#FAFAFC")
    ablation_labels = ["Physical\nOnly", "+ Psych\nScales", "+ Note NLP\n(Full Model)"]
    ablation_vals = [acc_phys * 100, acc_psych * 100, acc_full * 100]
    ablation_colors = ["#64748B", "#0284C7", "#0D9488"]

    bars1 = ax1.bar(
        ablation_labels, ablation_vals, color=ablation_colors, edgecolor="#0F172A", linewidth=0.9, width=0.52
    )
    ax1.set_ylim(0, 114)
    ax1.set_ylabel("Held-Out Test Accuracy (%)", fontsize=10, color="#0F172A")
    ax1.set_title("3-Step Accuracy Ablation", fontsize=12, fontweight="bold", color="#0F172A", pad=12)
    ax1.set_facecolor("#FFFFFF")
    ax1.grid(axis="y", linestyle="--", alpha=0.35, color="#CBD5E1")
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)

    for rect, val in zip(bars1, ablation_vals):
        ax1.text(
            rect.get_x() + rect.get_width() / 2,
            val + 2.5,
            f"{val:.1f}%",
            ha="center",
            va="bottom",
            fontsize=10,
            fontweight="bold",
            color="#0F172A",
        )

    path1 = os.path.join(out_dir, "01_accuracy_ablation.png")
    fig1.tight_layout(pad=1.6)
    fig1.savefig(path1, dpi=180, facecolor=fig1.get_facecolor())
    plt.close(fig1)

    # 2. Top 8 Feature Drivers
    fig2, ax2 = plt.subplots(figsize=(7.6, 5.0))
    fig2.patch.set_facecolor("#FAFAFC")
    top8 = importances.sort_values(ascending=False).head(8)[::-1]
    psych_set = {"gad7_anxiety", "phq9_mood", "cognitive_load_tlx", "sleep_disruption"}

    def feature_color(feat_name: str) -> str:
        if feat_name.startswith("note:"):
            return "#D97706"
        if feat_name == "note_valence_score":
            return "#7C3AED"
        if feat_name in psych_set:
            return "#0284C7"
        return "#334155"

    bar_cols2 = [feature_color(name) for name in top8.index]
    bars2 = ax2.barh(
        top8.index, top8.values, color=bar_cols2, edgecolor="#0F172A", linewidth=0.85, height=0.62
    )
    ax2.set_xlim(0, top8.values.max() * 1.24)
    ax2.set_xlabel("Gini Importance", fontsize=10, color="#0F172A")
    ax2.set_title("Top 8 Feature Drivers", fontsize=12, fontweight="bold", color="#0F172A", pad=12)
    ax2.set_facecolor("#FFFFFF")
    ax2.grid(axis="x", linestyle="--", alpha=0.35, color="#CBD5E1")
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)

    for rect, val in zip(bars2, top8.values):
        ax2.text(
            val + 0.0025,
            rect.get_y() + rect.get_height() / 2,
            f"{val:.3f}",
            va="center",
            ha="left",
            fontsize=9,
            fontweight="bold",
            color="#0F172A",
        )

    legend_items = [
        plt.Rectangle((0, 0), 1, 1, facecolor="#334155", edgecolor="#0F172A", label="Physical / Age"),
        plt.Rectangle((0, 0), 1, 1, facecolor="#0284C7", edgecolor="#0F172A", label="Psych Scales"),
        plt.Rectangle((0, 0), 1, 1, facecolor="#7C3AED", edgecolor="#0F172A", label="Note Valence"),
        plt.Rectangle((0, 0), 1, 1, facecolor="#D97706", edgecolor="#0F172A", label="TF-IDF Token"),
    ]
    ax2.legend(handles=legend_items, loc="lower right", frameon=True, facecolor="#FFFFFF", fontsize=8.5)

    path2 = os.path.join(out_dir, "02_top8_feature_drivers.png")
    fig2.tight_layout(pad=1.6)
    fig2.savefig(path2, dpi=180, facecolor=fig2.get_facecolor())
    plt.close(fig2)

    # 3. Test Confusion Matrix
    fig3, ax3 = plt.subplots(figsize=(6.8, 5.0))
    fig3.patch.set_facecolor("#FAFAFC")
    labels = ["Low", "Moderate", "High"]
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    im3 = ax3.imshow(cm, cmap="GnBu")
    ax3.set_xticks(range(len(labels)))
    ax3.set_yticks(range(len(labels)))
    ax3.set_xticklabels(labels, fontsize=10)
    ax3.set_yticklabels(labels, fontsize=10)
    ax3.set_xlabel("Predicted Acuity Tier", fontsize=10, color="#0F172A")
    ax3.set_ylabel("True Acuity Tier", fontsize=10, color="#0F172A")
    ax3.set_title(
        f"Test Confusion Matrix (n={len(y_test)}, CV={cv_mean*100:.1f}%)",
        fontsize=12,
        fontweight="bold",
        color="#0F172A",
        pad=12,
    )

    for i in range(len(labels)):
        for j in range(len(labels)):
            val = cm[i, j]
            txt_col = "#FFFFFF" if val > cm.max() * 0.55 else "#0F172A"
            ax3.text(j, i, str(val), ha="center", va="center", color=txt_col, fontsize=12, fontweight="bold")

    cbar3 = plt.colorbar(im3, ax=ax3, fraction=0.046, pad=0.04)
    cbar3.set_label("Count", fontsize=9.5)

    path3 = os.path.join(out_dir, "03_confusion_matrix.png")
    fig3.tight_layout(pad=1.6)
    fig3.savefig(path3, dpi=180, facecolor=fig3.get_facecolor())
    plt.close(fig3)

    return {"ablation": path1, "features": path2, "confusion_matrix": path3}


def train_and_evaluate(
    dataset_path: str = None,
    out_dir: str = None,
) -> None:
    script_dir = os.path.dirname(os.path.abspath(__file__))
    if out_dir is None:
        out_dir = script_dir
    if dataset_path is None:
        candidates = [
            os.path.join(script_dir, "curaxai_clinical_survey_dataset.csv"),
            os.path.join(script_dir, "curaxai_clinical_survey_dataset_4.csv"),
            "week10-project/curaxai_clinical_survey_dataset.csv",
            "curaxai_clinical_survey_dataset.csv",
        ]
        dataset_path = next((p for p in candidates if os.path.exists(p)), candidates[0])

    df = pd.read_csv(dataset_path)
    if "note_valence_score" not in df.columns:
        df["note_valence_score"] = df["triage_notes"].apply(parse_note_valence)

    phys_features = ["age", "somatic_burden_phq15", "heart_rate_bpm", "sleep_disruption"]
    psych_features = phys_features + ["gad7_anxiety", "phq9_mood", "cognitive_load_tlx"]
    integrated_num_features = psych_features + ["note_valence_score"]

    X_train, X_test, y_train, y_test = train_test_split(
        df[integrated_num_features + ["triage_notes"]],
        df["acuity_tier"],
        test_size=0.25,
        stratify=df["acuity_tier"],
        random_state=42,
    )

    # Step 1: Physical-only Random Forest
    rf_phys = RandomForestClassifier(n_estimators=250, max_depth=8, random_state=42)
    rf_phys.fit(X_train[phys_features], y_train)
    acc_phys = accuracy_score(y_test, rf_phys.predict(X_test[phys_features]))

    # Step 2: Physical + Psychological scales Random Forest
    rf_psych = RandomForestClassifier(n_estimators=250, max_depth=8, random_state=42)
    rf_psych.fit(X_train[psych_features], y_train)
    acc_psych = accuracy_score(y_test, rf_psych.predict(X_test[psych_features]))

    # Step 3: Full Integrated CuraXAI Pipeline (Numeric + Note Valence + TF-IDF + Random Forest)
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), integrated_num_features),
            ("tfidf", TfidfVectorizer(max_features=35, stop_words="english"), "triage_notes"),
        ]
    )
    curaxai_rf = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("rf", RandomForestClassifier(n_estimators=300, max_depth=10, random_state=42)),
        ]
    )
    curaxai_rf.fit(X_train, y_train)
    y_pred = curaxai_rf.predict(X_test)
    acc_full = accuracy_score(y_test, y_pred)

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(
        curaxai_rf, df[integrated_num_features + ["triage_notes"]], df["acuity_tier"], cv=cv
    )

    print(f"Loaded {len(df)} records | Tiers: {df['acuity_tier'].value_counts().to_dict()}")
    print(f"Step 1 (Physical Only) Test Acc:   {acc_phys:.3f} ({acc_phys*100:.1f}%)")
    print(f"Step 2 (+ Psych Scales) Test Acc:  {acc_psych:.3f} ({acc_psych*100:.1f}%)")
    print(f"Step 3 (+ Note NLP Full) Test Acc: {acc_full:.3f} ({acc_full*100:.1f}%)")
    print(f"5-Fold Stratified CV Acc:          {cv_scores.mean():.3f} (+/- {cv_scores.std():.3f})\n")
    print(classification_report(y_test, y_pred))

    tfidf_tokens = [
        f"note:{tok}"
        for tok in curaxai_rf.named_steps["prep"].named_transformers_["tfidf"].get_feature_names_out()
    ]
    importances = pd.Series(
        curaxai_rf.named_steps["rf"].feature_importances_,
        index=integrated_num_features + tfidf_tokens,
    )

    saved_paths = save_three_graphs(
        acc_phys=acc_phys,
        acc_psych=acc_psych,
        acc_full=acc_full,
        cv_mean=cv_scores.mean(),
        importances=importances,
        y_test=y_test,
        y_pred=y_pred,
        out_dir=out_dir,
    )
    print("\nSaved graphs to folder:", saved_paths)

    analyze_errors(X_test, y_test, y_pred)
    simulate_what_if_patients(curaxai_rf)
    print_data_caveat()


if __name__ == "__main__":
    train_and_evaluate()