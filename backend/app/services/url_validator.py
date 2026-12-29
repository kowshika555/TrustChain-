"""SSRF-safe URL validation and DNS resolution.

Blocks non-HTTP(S) schemes, localhost/internal hostnames, and any URL whose
literal IP or resolved DNS records point to private, loopback, link-local,
multicast, reserved, or unspecified address ranges.
"""

from __future__ import annotations

import ipaddress
import socket
from dataclasses import dataclass
from urllib.parse import urlsplit

ALLOWED_SCHEMES = {"http", "https"}
BLOCKED_HOSTNAMES = {"localhost", "localhost.localdomain", "ip6-localhost", "ip6-loopback"}
BLOCKED_SUFFIXES = (".localhost", ".local", ".internal", ".home.arpa")


class UnsafeURLError(ValueError):
    """Raised when a submitted URL is invalid or targets a restricted network address."""


@dataclass(frozen=True)
class ValidatedURL:
    normalized_url: str
    scheme: str
    hostname: str
    resolved_ip: str | None


def _is_disallowed_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_and_resolve_url(raw_url: str, *, resolve_dns: bool = True) -> ValidatedURL:
    url = raw_url.strip()
    if not url:
        raise UnsafeURLError("URL cannot be empty.")
    if len(url) > 2048:
        raise UnsafeURLError("URL exceeds maximum allowed length (2048 characters).")

    if any(ch.isspace() for ch in url):
        raise UnsafeURLError("URL must not contain whitespace.")

    parsed = urlsplit(url)
    scheme = (parsed.scheme or "").lower()
    if scheme not in ALLOWED_SCHEMES:
        raise UnsafeURLError("Only http:// and https:// URLs are permitted.")

    hostname = (parsed.hostname or "").lower().rstrip(".")
    if not hostname:
        raise UnsafeURLError("URL must contain a valid hostname.")

    if hostname in BLOCKED_HOSTNAMES or hostname.endswith(BLOCKED_SUFFIXES):
        raise UnsafeURLError("Scanning internal or localhost addresses is blocked for security.")

    # Direct IP literal check
    try:
        ip_obj = ipaddress.ip_address(hostname.strip("[]"))
    except ValueError:
        ip_obj = None

    if ip_obj is not None:
        if _is_disallowed_ip(str(ip_obj)):
            raise UnsafeURLError(
                f"Scanning private, loopback, or reserved IP address ({ip_obj}) is blocked."
            )
        return ValidatedURL(
            normalized_url=url,
            scheme=scheme,
            hostname=hostname,
            resolved_ip=str(ip_obj),
        )

    # Reject single-label hostnames like http://metadata or http://intranet
    if "." not in hostname:
        raise UnsafeURLError("Single-label internal hostnames are not permitted.")

    resolved_ip: str | None = None
    if resolve_dns:
        try:
            infos = socket.getaddrinfo(hostname, parsed.port or (443 if scheme == "https" else 80), type=socket.SOCK_STREAM)
        except socket.gaierror:
            return ValidatedURL(
                normalized_url=url,
                scheme=scheme,
                hostname=hostname,
                resolved_ip=None,
            )

        ips: list[str] = []
        for info in infos:
            sockaddr = info[4]
            if sockaddr and sockaddr[0]:
                ips.append(sockaddr[0])

        for ip_candidate in ips:
            if _is_disallowed_ip(ip_candidate):
                raise UnsafeURLError(
                    f"Hostname resolves to a blocked internal/private IP ({ip_candidate})."
                )
        resolved_ip = ips[0] if ips else None

    return ValidatedURL(
        normalized_url=url,
        scheme=scheme,
        hostname=hostname,
        resolved_ip=resolved_ip,
    )
