"""Train and evaluate the TrustChain Random Forest phishing URL classifier.

Dataset: PhiUSIIL Phishing URL Dataset (UCI ML Repository #967)
  - Note on label encoding in PhiUSIIL: label=1 is LEGITIMATE, label=0 is PHISHING.
    We invert this explicitly so our model uses: y=1 -> PHISHING, y=0 -> LEGITIMATE.
  - Strictly uses ONLY URL-string-computable features from ml/features.py.
  - Splits train/test by registrable domain (GroupShuffleSplit) so the same site
    never appears in both splits.
  - Evaluates false positives on a separate list of real legitimate URLs with
    long paths and query strings.
"""

from __future__ import annotations

import json
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupShuffleSplit

from ml.features import (
    FEATURE_NAMES,
    extract_url_features,
    features_to_vector,
    get_registrable_domain,
)

ML_DIR = Path(__file__).resolve().parent
DATA_DIR = ML_DIR / "data"
MODELS_DIR = ML_DIR / "models"
ZIP_PATH = DATA_DIR / "phiusiil.zip"
CSV_NAME = "PhiUSIIL_Phishing_URL_Dataset.csv"
DATASET_URL = (
    "https://archive.ics.uci.edu/static/public/967/phiusiil+phishing+url+dataset.zip"
)
MODEL_PATH = MODELS_DIR / "phishing_rf.joblib"
REPORT_PATH = MODELS_DIR / "evaluation_report.json"

# Real legitimate URLs with long paths & query strings to stress-test false positives
LEGITIMATE_LONG_URL_BENCHMARK: list[str] = [
    "https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/oauth2-jwt.md?plain=1#L45",
    "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/script-src?utm_source=docs&ref=search",
    "https://stackoverflow.com/questions/60015000/how-to-configure-cors-in-fastapi-with-credentials?tab=votes&page=2",
    "https://en.wikipedia.org/wiki/Transport_Layer_Security?action=view&oldid=123456789#TLS_1.3",
    "https://docs.python.org/3/library/urllib.parse.html?highlight=urlsplit#urllib.parse.urlsplit",
    "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html?highlight=random+forest",
    "https://www.google.com/search?q=random+forest+phishing+url+detection&hl=en&source=hp&oq=random+forest",
    "https://learn.microsoft.com/en-us/azure/architecture/reference-architectures/identity/azure-ad?tabs=cli&pivots=production",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI&index=1",
    "https://pypi.org/project/scikit-learn/1.6.1/?utm_medium=referral&source=pypi_search#description",
    "https://www.npmjs.com/package/react-router-dom/v/6.28.1?activeTab=readme&ref=docs",
    "https://etherscan.io/tx/0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef?tab=eventlog",
    "https://www.amazon.com/dp/B08N5WRWNW/ref=sr_1_1?keywords=laptop&qid=1700000000&sr=8-1",
    "https://aws.amazon.com/documentation/ec2/latest/userguide/concepts.html?icmpid=docs_ec2_console",
    "https://archive.ics.uci.edu/dataset/967/phiusiil+phishing+url+dataset?tab=files&page=1",
    "https://react.dev/reference/react/useEffect?utm_source=learn&section=troubleshooting#my-effect-runs-twice",
    "https://tailwindcss.com/docs/customizing-colors?ref=nav&section=using-css-variables",
    "https://www.cloudflare.com/learning/ddos/what-is-a-ddos-attack/?utm_campaign=security_center&lang=en",
    "https://kubernetes.io/docs/concepts/security/rbac-good-practices/?page=1&category=security",
    "https://owasp.org/www-community/attacks/Server_Side_Request_Forgery?view=desktop&ref=cheatsheet",
]


def download_dataset_if_missing() -> Path:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = DATA_DIR / CSV_NAME
    if csv_path.exists():
        return csv_path

    print(f"Downloading PhiUSIIL dataset from {DATASET_URL} ...")
    urllib.request.urlretrieve(DATASET_URL, ZIP_PATH)
    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        zf.extractall(DATA_DIR)

    if not csv_path.exists():
        matches = list(DATA_DIR.glob("*.csv"))
        if not matches:
            raise FileNotFoundError("No CSV found after extracting PhiUSIIL archive.")
        csv_path = matches[0]
    print(f"Dataset ready at {csv_path}")
    return csv_path


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = download_dataset_if_missing()

    print("Loading URL and label columns only (ignoring HTML/page-derived columns)...")
    df = pd.read_csv(csv_path, usecols=["URL", "label"]).dropna()
    df["URL"] = df["URL"].astype(str).str.strip()
    df = df[df["URL"].str.len() > 0].drop_duplicates(subset=["URL"]).reset_index(drop=True)

    # PhiUSIIL label: 1 = legitimate, 0 = phishing. Invert -> 1 = phishing, 0 = legitimate.
    y = (df["label"].astype(int) == 0).astype(int).to_numpy()
    urls = df["URL"].tolist()

    # Cap to a clean stratified sample only? No — extract full or large sample fast!
    # Check size: PhiUSIIL has ~235k rows; extracting 235k pure-Python takes ~10-20s.
    print(f"Extracting {len(FEATURE_NAMES)} URL-only features for {len(urls):,} unique URLs...")
    groups = np.array([get_registrable_domain(u) for u in urls])
    X = np.array(
        [features_to_vector(extract_url_features(u)) for u in urls],
        dtype=np.float32,
    )

    # Domain-grouped split so NO registrable domain appears in both train and test
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_idx, test_idx = next(splitter.split(X, y, groups=groups))

    X_train, X_test = X[train_idx], X[test_idx]
    y_train, y_test = y[train_idx], y[test_idx]
    train_domains = set(groups[train_idx])
    test_domains = set(groups[test_idx])
    domain_overlap = len(train_domains & test_domains)
    assert domain_overlap == 0, f"Domain leakage detected: {domain_overlap} shared domains!"

    print(
        f"Split complete — Train: {len(train_idx):,} URLs ({len(train_domains):,} domains), "
        f"Test: {len(test_idx):,} URLs ({len(test_domains):,} domains), "
        f"Overlap: {domain_overlap}"
    )

    clf = RandomForestClassifier(
        n_estimators=200,
        max_depth=24,
        min_samples_leaf=2,
        class_weight="balanced_subsample",
        n_jobs=-1,
        random_state=42,
    )
    print("Training Random Forest classifier...")
    clf.fit(X_train, y_train)

    y_prob = clf.predict_proba(X_test)[:, 1]
    y_pred = (y_prob >= 0.5).astype(int)

    tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()
    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0

    # Dedicated long legitimate URL false-positive benchmark
    bench_X = np.array(
        [features_to_vector(extract_url_features(u)) for u in LEGITIMATE_LONG_URL_BENCHMARK],
        dtype=np.float32,
    )
    bench_probs = clf.predict_proba(bench_X)[:, 1]
    bench_results = []
    bench_fps = 0
    for url, prob in zip(LEGITIMATE_LONG_URL_BENCHMARK, bench_probs):
        predicted_phishing = bool(prob >= 0.5)
        if predicted_phishing:
            bench_fps += 1
        bench_results.append(
            {
                "url": url,
                "phishing_probability": round(float(prob), 4),
                "predicted_label": "phishing" if predicted_phishing else "legitimate",
            }
        )

    importances = sorted(
        [
            {"feature": name, "importance": round(float(imp), 6)}
            for name, imp in zip(FEATURE_NAMES, clf.feature_importances_)
        ],
        key=lambda item: item["importance"],
        reverse=True,
    )

    model_version = "rf-url-only-v1.0"
    artifact = {
        "model": clf,
        "model_version": model_version,
        "feature_names": FEATURE_NAMES,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    joblib.dump(artifact, MODEL_PATH, compress=3)

    report = {
        "model_version": model_version,
        "trained_at": artifact["trained_at"],
        "dataset": {
            "name": "PhiUSIIL Phishing URL Dataset (UCI #967)",
            "source_url": DATASET_URL,
            "total_unique_urls": int(len(urls)),
            "phishing_count": int(y.sum()),
            "legitimate_count": int((y == 0).sum()),
            "label_note": "PhiUSIIL uses 1=legitimate, 0=phishing; inverted to 1=phishing, 0=legitimate during training.",
            "features_used": FEATURE_NAMES,
            "feature_count": len(FEATURE_NAMES),
            "url_only_guarantee": True,
        },
        "split": {
            "strategy": "GroupShuffleSplit by registrable domain",
            "test_size": 0.2,
            "random_state": 42,
            "train_samples": int(len(train_idx)),
            "test_samples": int(len(test_idx)),
            "train_unique_domains": int(len(train_domains)),
            "test_unique_domains": int(len(test_domains)),
            "domain_overlap": int(domain_overlap),
        },
        "metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "f1": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
            "false_positive_rate": round(fpr, 4),
        },
        "confusion_matrix": {
            "true_negatives": int(tn),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_positives": int(tp),
        },
        "legitimate_long_url_benchmark": {
            "total_urls": len(LEGITIMATE_LONG_URL_BENCHMARK),
            "false_positives": bench_fps,
            "false_positive_rate": round(bench_fps / len(LEGITIMATE_LONG_URL_BENCHMARK), 4),
            "results": bench_results,
        },
        "feature_importances": importances,
    }

    REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Saved model to {MODEL_PATH}")
    print(f"Saved evaluation report to {REPORT_PATH}")
    print(json.dumps(report["metrics"], indent=2))
    print(
        f"Legitimate long-URL FP benchmark: {bench_fps}/{len(LEGITIMATE_LONG_URL_BENCHMARK)} "
        f"({report['legitimate_long_url_benchmark']['false_positive_rate'] * 100:.1f}%)"
    )


if __name__ == "__main__":
    main()
