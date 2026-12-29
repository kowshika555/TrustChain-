"""Single source of truth for URL-computable phishing features.

Imported identically by BOTH:
- ml/train.py (training & evaluation)
- backend/app/services/ml_service.py (real-time scan inference)

NO HTML fetching, DOM stats, WHOIS, or external network data is used here.
"""

from __future__ import annotations

import ipaddress
import math
import re
from collections import Counter
from typing import Any
from urllib.parse import parse_qs, urlsplit

SUSPICIOUS_KEYWORDS = (
    "login",
    "signin",
    "verify",
    "verification",
    "secure",
    "account",
    "update",
    "bank",
    "password",
    "credential",
    "paypal",
    "wallet",
    "billing",
    "confirm",
    "suspended",
    "unlock",
    "webscr",
)

SUSPICIOUS_TLDS = {
    "tk",
    "ml",
    "ga",
    "cf",
    "gq",
    "zip",
    "mov",
    "xyz",
    "top",
    "click",
    "link",
    "work",
    "support",
    "rest",
    "cfd",
    "sbs",
}

TARGET_BRANDS = (
    "paypal",
    "google",
    "microsoft",
    "apple",
    "amazon",
    "netflix",
    "facebook",
    "instagram",
    "chase",
    "wellsfargo",
    "citibank",
    "bankofamerica",
    "coinbase",
    "binance",
    "github",
    "dropbox",
)

URL_SHORTENERS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "is.gd",
    "rb.gy",
    "ow.ly",
    "buff.ly",
    "tiny.cc",
}

# Common multi-part public suffixes so domain grouping is accurate without extra deps
MULTIPART_SUFFIXES = {
    "co.uk",
    "org.uk",
    "ac.uk",
    "gov.uk",
    "com.au",
    "net.au",
    "org.au",
    "co.in",
    "net.in",
    "org.in",
    "ac.in",
    "gov.in",
    "co.jp",
    "co.nz",
    "com.br",
    "com.cn",
    "co.za",
    "com.sg",
}

FEATURE_NAMES: list[str] = [
    "url_length",
    "hostname_length",
    "path_length",
    "query_length",
    "num_dots",
    "num_hyphens",
    "num_underscores",
    "num_slashes",
    "num_question_marks",
    "num_ampersands",
    "num_equals",
    "num_at",
    "num_percent",
    "num_digits",
    "digit_ratio",
    "is_https",
    "has_ip_address",
    "has_port",
    "has_punycode",
    "subdomain_count",
    "query_param_count",
    "path_depth",
    "hostname_entropy",
    "url_entropy",
    "suspicious_keyword_count",
    "has_suspicious_tld",
    "brand_in_subdomain",
    "has_double_slash_in_path",
    "has_url_shortener",
]


def _shannon_entropy(text: str) -> float:
    if not text:
        return 0.0
    counts = Counter(text)
    length = len(text)
    return -sum((c / length) * math.log2(c / length) for c in counts.values())


def _is_ip_literal(hostname: str) -> bool:
    if not hostname:
        return False
    stripped = hostname.strip("[]")
    try:
        ipaddress.ip_address(stripped)
        return True
    except ValueError:
        return False


def get_registrable_domain(url_or_host: str) -> str:
    """Return lowercase registrable domain (eTLD+1 approx) for domain-grouped splitting."""
    raw = url_or_host.strip()
    if "://" in raw:
        host = (urlsplit(raw).hostname or "").lower().rstrip(".")
    else:
        host = (urlsplit(f"//{raw}").hostname or raw).lower().rstrip(".")
    if not host or _is_ip_literal(host):
        return host
    parts = host.split(".")
    if len(parts) <= 2:
        return host
    last_two = ".".join(parts[-2:])
    if last_two in MULTIPART_SUFFIXES and len(parts) >= 3:
        return ".".join(parts[-3:])
    return last_two


def extract_url_features(raw_url: str) -> dict[str, float]:
    """Extract strictly URL-string-computable features from a URL."""
    url = raw_url.strip()
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        parsed = urlsplit(f"http://{url}")
    else:
        parsed = urlsplit(url)

    scheme = (parsed.scheme or "").lower()
    hostname = (parsed.hostname or "").lower().rstrip(".")
    path = parsed.path or ""
    query = parsed.query or ""
    url_lower = url.lower()

    is_ip = _is_ip_literal(hostname)
    registrable = get_registrable_domain(hostname)
    subdomain = ""
    if not is_ip and hostname.endswith(registrable) and len(hostname) > len(registrable):
        subdomain = hostname[: -(len(registrable) + 1)]

    tld = hostname.rsplit(".", 1)[-1] if "." in hostname and not is_ip else ""
    url_len = max(len(url), 1)
    num_digits = sum(ch.isdigit() for ch in url)
    keyword_hits = sum(1 for kw in SUSPICIOUS_KEYWORDS if kw in url_lower)
    brand_in_sub = 1.0 if any(b in subdomain for b in TARGET_BRANDS) else 0.0

    try:
        has_port = 1.0 if parsed.port is not None else 0.0
    except ValueError:
        has_port = 1.0

    path_segments = [seg for seg in path.split("/") if seg]
    query_params = parse_qs(query, keep_blank_values=True)

    return {
        "url_length": float(len(url)),
        "hostname_length": float(len(hostname)),
        "path_length": float(len(path)),
        "query_length": float(len(query)),
        "num_dots": float(url.count(".")),
        "num_hyphens": float(hostname.count("-")),
        "num_underscores": float(url.count("_")),
        "num_slashes": float(url.count("/")),
        "num_question_marks": float(url.count("?")),
        "num_ampersands": float(url.count("&")),
        "num_equals": float(url.count("=")),
        "num_at": float(url.count("@")),
        "num_percent": float(url.count("%")),
        "num_digits": float(num_digits),
        "digit_ratio": float(num_digits / url_len),
        "is_https": 1.0 if scheme == "https" else 0.0,
        "has_ip_address": 1.0 if is_ip else 0.0,
        "has_port": has_port,
        "has_punycode": 1.0 if "xn--" in hostname else 0.0,
        "subdomain_count": float(len([s for s in subdomain.split(".") if s])) if subdomain else 0.0,
        "query_param_count": float(len(query_params)),
        "path_depth": float(len(path_segments)),
        "hostname_entropy": round(_shannon_entropy(hostname), 4),
        "url_entropy": round(_shannon_entropy(url), 4),
        "suspicious_keyword_count": float(keyword_hits),
        "has_suspicious_tld": 1.0 if tld in SUSPICIOUS_TLDS else 0.0,
        "brand_in_subdomain": brand_in_sub,
        "has_double_slash_in_path": 1.0 if "//" in path else 0.0,
        "has_url_shortener": 1.0 if registrable in URL_SHORTENERS else 0.0,
    }


def features_to_vector(feature_map: dict[str, float]) -> list[float]:
    return [float(feature_map[name]) for name in FEATURE_NAMES]


def explain_features(feature_map: dict[str, float]) -> list[dict[str, Any]]:
    """Human-readable risk indicators extracted directly from the URL features."""
    reasons: list[dict[str, Any]] = []
    if feature_map["has_ip_address"] > 0:
        reasons.append({"feature": "has_ip_address", "severity": "high", "message": "URL uses a raw IP address instead of a domain name."})
    if feature_map["brand_in_subdomain"] > 0:
        reasons.append({"feature": "brand_in_subdomain", "severity": "high", "message": "A well-known brand name appears in the subdomain rather than the primary domain."})
    if feature_map["has_punycode"] > 0:
        reasons.append({"feature": "has_punycode", "severity": "high", "message": "Hostname contains punycode (xn--), which can indicate a look-alike domain."})
    if feature_map["num_at"] > 0:
        reasons.append({"feature": "num_at", "severity": "high", "message": "URL contains an '@' symbol, which can obscure the true destination host."})
    if feature_map["has_suspicious_tld"] > 0:
        reasons.append({"feature": "has_suspicious_tld", "severity": "medium", "message": "URL uses a top-level domain frequently abused in phishing campaigns."})
    if feature_map["has_url_shortener"] > 0:
        reasons.append({"feature": "has_url_shortener", "severity": "medium", "message": "URL uses a link shortener that hides the final destination."})
    if feature_map["is_https"] == 0:
        reasons.append({"feature": "is_https", "severity": "medium", "message": "URL does not use HTTPS encryption."})
    if feature_map["suspicious_keyword_count"] >= 2:
        reasons.append({"feature": "suspicious_keyword_count", "severity": "medium", "message": f"URL contains {int(feature_map['suspicious_keyword_count'])} credential/account keywords."})
    if feature_map["subdomain_count"] >= 3:
        reasons.append({"feature": "subdomain_count", "severity": "medium", "message": f"Hostname has {int(feature_map['subdomain_count'])} nested subdomains."})
    if feature_map["has_double_slash_in_path"] > 0:
        reasons.append({"feature": "has_double_slash_in_path", "severity": "low", "message": "URL path contains '//', which can signal an open redirect."})
    return reasons
