#!/usr/bin/env python3
"""SoloTick Labs — Automated Verification Suite (Stargate QA Standard)."""

from pathlib import Path
import re
import subprocess
import sys
import tomllib

ROOT = Path(__file__).resolve().parent


def assert_true(cond: bool, msg: str, failures: list[str]) -> None:
    if cond:
        print(f"  [PASS] {msg}")
    else:
        print(f"  [FAIL] {msg}")
        failures.append(msg)


def main() -> int:
    failures: list[str] = []
    print("Running SoloTick Labs Verification Suite...\n")

    # 1. Required Files & Self-Hosted Assets
    required_files = [
        "index.html",
        "styles.css",
        "app.js",
        "webgl-bg.js",
        "tailwind.css",
        "tailwind.config.js",
        "tailwind.input.css",
        "netlify.toml",
        "manifest.webmanifest",
        "images/favicon.svg",
        "pinescript/SoloTick_Labs_Pro.pine",
        "lib/lightweight-charts.js",
        "lib/lenis.min.js",
        "lib/lenis.css",
        "lib/open-forms.js",
        "lib/open-book.js",
        "fonts/inter-latin.woff2",
        "fonts/inter-latin-ext.woff2",
        "fonts/jakarta-latin.woff2",
        "fonts/jakarta-latin-ext.woff2",
    ]
    for rel in required_files:
        p = ROOT / rel
        assert_true(p.exists() and p.stat().st_size > 0, f"Asset exists and non-empty: {rel}", failures)

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    js = (ROOT / "app.js").read_text(encoding="utf-8")

    # 2. Brand & Domain Integrity
    assert_true("SoloTick Labs" in html, "Brand name SoloTick Labs present in index.html", failures)
    assert_true("Convertix" not in html and "Project Stargate" not in html, "No leftover Stargate/Convertix branding in index.html", failures)
    assert_true("https://t.me/SoloTickLabs" in html, "Telegram @SoloTickLabs link present in index.html", failures)
    assert_true("whatsapp" not in html.lower() and "wa.me" not in html.lower() and "mailto:" not in html.lower(), "No WhatsApp or email contact left in index.html", failures)
    assert_true("₹0" in html and "NIFTY" in html and "BANK NIFTY" in html, "Indian market focus (Nifty/Bank Nifty/₹0) present", failures)
    assert_true("XAUUSD" not in html and "EURUSD" not in html and "NAS100" not in html, "No international symbols left in index.html", failures)
    assert_true("mouseWheel: false" in js, "Chart mouse-wheel scroll/zoom disabled in app.js", failures)
    assert_true("Risk &amp; Partner Disclosure" in html, "Compliance & risk disclosure present", failures)

    # 3. Zero External CDN Dependencies (Strict CSP Check)
    ext_refs = re.findall(r'(?:src|href)=["\']https?://(?!(?:t\.me/))', html)
    assert_true(len(ext_refs) == 0, f"Zero external HTTP/CDN script/style dependencies ({len(ext_refs)} found)", failures)

    toml_data = tomllib.loads((ROOT / "netlify.toml").read_text(encoding="utf-8"))
    headers = toml_data.get("headers", [{}])[0].get("values", {})
    csp = headers.get("Content-Security-Policy", "")
    assert_true("default-src 'self'" in csp and "frame-ancestors 'self'" in csp, "Strict Netlify CSP configured", failures)

    # 4. Glassmorphism Design System & OpenSuite Integration
    assert_true("backdrop-filter: blur(" in css and "saturate(" in css, "Glassmorphism blur + saturate rules present in styles.css", failures)
    assert_true(".glass-specular::before" in css, "Specular cursor refraction border styling present", failures)
    assert_true("@media (prefers-reduced-motion: reduce)" in css, "Reduced-motion accessibility rule present", failures)
    assert_true("<open-forms" in html and "<open-book" in html, "Stargate OpenSuite <open-forms> & <open-book> embedded", failures)
    assert_true('id="lwc-chart-container"' in html, "TradingView Lightweight Charts v5 container present", failures)
    assert_true('id="simulator"' in html and 'data-cap=' in html, "Indian Capital & Risk sizing simulator present", failures)

    # 5. JavaScript Syntax Check
    res = subprocess.run(["node", "--check", str(ROOT / "app.js")], capture_output=True, text=True)
    assert_true(res.returncode == 0, "app.js passes Node syntax check", failures)

    print("\nSummary:")
    if failures:
        print(f"FAILED ({len(failures)} issues):")
        for f in failures:
            print(f" - {f}")
        return 1
    print("ALL CHECKS PASSED (100%).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
