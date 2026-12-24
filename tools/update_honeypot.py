"""Read today's figures from the public honeypot dashboard into _data/honeypot.json.

The daily build (.github/workflows/publish.yml) runs this just before Jekyll.
The pages use that file when it exists, and the typed figures under "honeypot"
in _data/resume.yml when it does not. Needs nothing beyond Python itself:

    python tools/update_honeypot.py

Attackers choose some of what the dashboard shows, such as the usernames they
try. So no text from it is ever copied: only whole numbers that pass the checks
below, the number of countries, and the date.

If the dashboard is down, stale or odd, this writes nothing, says why and exits
with 1.
"""

import json
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

SOURCE = "https://threat.beardlab.us/api/public/summary"
TARGET = Path(__file__).resolve().parent.parent / "_data" / "honeypot.json"
MAX_BYTES = 2_000_000
MAX_AGE = timedelta(hours=6)
MAX_ATTACKS = 50_000_000


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "site-build/1.0", "Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=20) as response:
        body = response.read(MAX_BYTES + 1)
    if len(body) > MAX_BYTES:
        raise ValueError("the reply is too large")
    return json.loads(body)


def panel(summary, panel_id):
    for item in summary["panels"]:
        if item.get("id") == panel_id:
            if item.get("window") != "24h":
                raise ValueError(f"{panel_id} no longer covers 24 hours")
            return item
    raise ValueError(f"{panel_id} is missing")


def whole_number(value, name, highest):
    if type(value) is not int or not 1 <= value <= highest:
        raise ValueError(f"{name} is not a number from 1 to {highest:,}")
    return value


def short(number):
    """Round down for the About tile: 308,738 becomes 300K+."""
    if number >= 1_000_000:
        return f"{number // 1_000_000}M+"
    if number >= 10_000:
        return f"{number // 10_000 * 10}K+"
    if number >= 1_000:
        return f"{number // 1_000}K+"
    return str(number)


def attacks_per_dot(total):
    """100, unless a very busy or very quiet day needs another scale."""
    step = 100
    while total / step > 8_000:
        step *= 10
    if total / step < 40:
        step = 10
    return step


def figures(summary, now):
    if summary.get("stale") is not False or summary.get("loki_ok") is not True:
        raise ValueError("the dashboard says its own data is out of date")

    # Seven decimal places of a second is more than some Pythons accept.
    made = datetime.fromisoformat(re.sub(r"\.\d+", "", summary["generated_at"]))
    if made.tzinfo is None or not -MAX_AGE < now - made < MAX_AGE:
        raise ValueError("the figures are not from the last few hours")

    total = whole_number(panel(summary, "total-24h")["total"], "the attack count", MAX_ATTACKS)
    attackers = whole_number(panel(summary, "unique-ips-24h")["total"], "the attacker count", total)
    codes = panel(summary, "attack-map")["map"]["countries"]
    countries = whole_number(sum(1 for c in codes if re.fullmatch("[A-Z]{2}", c)), "the country count", 250)

    return {
        "total": f"{total:,}",
        "short": short(total),
        "attackers": f"{attackers:,}",
        "countries": str(countries),
        "as_of": f"{made:%B} {made.day}, {made.year}",
        "per_dot": attacks_per_dot(total),
    }


def main():
    try:
        result = figures(fetch(SOURCE), datetime.now(timezone.utc))
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
        # Printable characters only, so an odd reply can't write its own lines into the build log.
        reason = re.sub(r"[^ -~]", " ", str(error))[:200]
        print(f"::warning title=Honeypot figures not updated::{type(error).__name__}: {reason}")
        return 1
    TARGET.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
