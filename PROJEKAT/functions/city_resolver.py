import math
from decimal import Decimal

from functions.towns import(
    BELGRADE_POSTCODE_PREFIX,
    TOWN_ALIASES,
    normalize_town
)

# lista većih gradova u Srbiji (lat, lon) 
MAJOR_CITIES_SRB = {
    "Beograd": (44.8176, 20.4633),
    "Novi Sad": (45.2671, 19.8335),
    "Niš": (43.3209, 21.8958),
    "Kragujevac": (44.0128, 20.9114),
    "Subotica": (46.1005, 19.6676),
    "Zrenjanin": (45.3814, 20.3686),
    "Pančevo": (44.8708, 20.6403),
    "Čačak": (43.8914, 20.3497),
    "Kraljevo": (43.7258, 20.6894),
    "Novi Pazar": (43.1367, 20.5122),
    "Kruševac": (43.5800, 21.3339),
    "Užice": (43.8556, 19.8425),
    "Šabac": (44.7467, 19.6900),
    "Leskovac": (42.9981, 21.9461),
    "Valjevo": (44.2750, 19.8981),
}

#prikaz kanonskih imena preko kljuceva
DISPLAY_NAMES = {
    **{alias: "Beograd" for alias in TOWN_ALIASES},
    "beograd": "Beograd",
    "novi sad": "Novi Sad",
    "nis": "Niš",
    "kragujevac": "Kragujevac",
    "subotica": "Subotica",
    "zrenjanin": "Zrenjanin",
    "pancevo": "Pančevo",
    "cacak": "Čačak",
    "kraljevo": "Kraljevo",
    "novi pazar": "Novi Pazar",
    "krusevac": "Kruševac",
    "uzice": "Užice",
    "sabac": "Šabac",
    "leskovac": "Leskovac",
    "valjevo": "Valjevo",
}

INVALID_KEYS = {"", "unknown", "n/a", "none", "-", "srbija", "serbia"}


def display_city_from_key(key):
    if not key or key in INVALID_KEYS:
        return ""
    return DISPLAY_NAMES.get(key,key.title())

def _to_float(val):
    if val is None:
        return None
    return float(val) if isinstance(val, Decimal) else float(val)


def _dist_sq(lat1, lon1, lat2, lon2):
    
    dlat = lat1 - lat2
    #aproksimacija kvadrata rastojanja na sferi sa korekcijom geografske širine
    dlon = (lon1 - lon2) * math.cos(math.radians((lat1 + lat2) / 2.0))
    return dlat * dlat + dlon * dlon

def resolve_city(charger, cities=MAJOR_CITIES_SRB):
    # Prvo townRaw pa town/city
    raw_candidate = (
        charger.get("townRaw")
        or charger.get("city")
        or charger.get("town")
        or ""
    )
    key = normalize_town(raw_candidate)
    if not key and str(charger.get("postcode") or "").startswith(BELGRADE_POSTCODE_PREFIX):
        key = "beograd"
    resolved = display_city_from_key(key)
    if resolved:
        return resolved

    lat = _to_float(charger.get("latitude"))
    lon = _to_float(charger.get("longitude"))
    if lat is None or lon is None:
        return "Nepoznato"

    best_city, _ = min(
        cities.items(),
        key=lambda kv: _dist_sq(lat, lon, kv[1][0], kv[1][1]),
    )
    return best_city


def enrich_chargers_with_city(chargers, cities=MAJOR_CITIES_SRB):
    result = []
    for ch in chargers:
        item = dict(ch)
        resolved = resolve_city(item, cities=cities)#city for one charger
        item["city"] = resolved
        result.append(item)
    return result