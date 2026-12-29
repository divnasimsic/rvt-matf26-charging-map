from collections import Counter
from functions.city_resolver import display_city_from_key
from functions.towns import normalize_town

def build_cities_list(chargers):
    counts = Counter()
    for ch in chargers:
        raw = ch.get("city") or ch.get("townRaw") or ch.get("town") or ""
        key = normalize_town(raw)
        label = display_city_from_key(key) or "Nepoznato"
        counts[label] += 1

    # Sortira prvo po broju punjača opadajuće, pa abecedno.
    return [
        {"city": city, "count": count}
        for city, count in sorted(counts.items(), key=lambda x: (-x[1], x[0]))
    ]