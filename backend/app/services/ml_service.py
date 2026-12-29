"""ML phishing URL inference service using the shared ml/features.py extractor."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np

ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ml.features import (  # noqa: E402
    FEATURE_NAMES,
    explain_features,
    extract_url_features,
    features_to_vector,
)

MODEL_PATH = ROOT_DIR / "ml" / "models" / "phishing_rf.joblib"
REPORT_PATH = ROOT_DIR / "ml" / "models" / "evaluation_report.json"

_cached_artifact: dict[str, Any] | None = None


def is_model_available() -> bool:
    return MODEL_PATH.exists()


def load_model_artifact() -> dict[str, Any] | None:
    global _cached_artifact
    if _cached_artifact is not None:
        return _cached_artifact
    if not MODEL_PATH.exists():
        return None
    _cached_artifact = joblib.load(MODEL_PATH)
    return _cached_artifact


def predict_url(url: str) -> dict[str, Any]:
    features = extract_url_features(url)
    reasons = explain_features(features)

    artifact = load_model_artifact()
    if artifact is None:
        return {
            "status": "unconfigured",
            "model_version": None,
            "phishing_probability": None,
            "score": None,
            "detail": "Random Forest model file is not trained yet. Run: python -m ml.train",
            "features": features,
            "reasons": reasons,
        }

    model = artifact["model"]
    vector = np.array([features_to_vector(features)], dtype=np.float32)
    prob = float(model.predict_proba(vector)[0][1])
    score = round(prob * 100.0, 2)
    return {
        "status": "ok",
        "model_version": artifact.get("model_version", "rf-url-only"),
        "phishing_probability": round(prob, 4),
        "score": score,
        "detail": f"Model ({artifact.get('model_version', 'rf-url-only')}) estimated {score:.1f}% phishing probability.",
        "features": features,
        "reasons": reasons,
        "feature_names": FEATURE_NAMES,
    }
