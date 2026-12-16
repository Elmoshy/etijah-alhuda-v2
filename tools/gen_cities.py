import json, sqlite3, unicodedata, re, difflib, sys
import pytz
from datetime import datetime

db = sqlite3.connect('/tmp/locations.db')
iso = {}
alias = {
    "bosnia and herzevina": "BA", "brunei": "BN", "djibouti": "DJ", "eswatini": "SZ",
    "fiji islands": "FJ", "honduras": "HN", "hong kong s.a.r.": "HK", "man (isle of)": "IM",
    "israel": "IL", "kyrgyzstan": "KG", "laos": "LA", "nauru": "NR", "nigeria": "NG",
    "north macedonia": "MK", "palestinian territory occupied": "PS", "russia": "RU",
    "south korea": "KR", "north korea": "KP", "syria": "SY", "tanzania": "TZ",
    "turkey": "TR", "united states": "US", "united kingdom": "GB", "vietnam": "VN",
    "czech republic": "CZ", "ivory coast": "CI", "cape verde": "CV", "moldova": "MD",
    "bolivia": "BO", "venezuela": "VE", "iran": "IR", "taiwan": "TW", "macau s.a.r.": "MO",
    "congo": "CG", "democratic republic of the congo": "CD", "east timor": "TL",
    "micronesia": "FM", "palestine": "PS", "sao tome and principe": "ST",
    "st. lucia": "LC", "st. vincent and the grenadines": "VC", "st. kitts and nevis": "KN",
    "united states minor outlying islands": "UM", "western sahara": "EH", "kosovo": "XK",
    "anguilla": "AI", "aruba": "AW", "bermuda": "BM", "british virgin islands": "VG",
    "cayman islands": "KY", "curacao": "CW", "faroe islands": "FO", "gibraltar": "GI",
    "greenland": "GL", "guadeloupe": "GP", "guam": "GU", "jersey": "JE", "kuwait": "KW",
    "paraguay": "PY", "slovakia": "SK", "south sudan": "SS", "timor-leste": "TL",
    "uganda": "UG", "ukraine": "UA", "honduras": "HN", "nauru": "NR",
    "bosnia and herzevina": "BA", "brunei": "BN", "djibouti": "DJ", "eswatini": "SZ",
    "fiji islands": "FJ", "hong kong s.a.r.": "HK", "israel": "IL", "kyrgyzstan": "KG",
    "laos": "LA", "man (isle of)": "IM", "nigeria": "NG", "north macedonia": "MK",
    "palestinian territory occupied": "PS", "russia": "RU", "syria": "SY",
    "united kingdom": "GB", "united states": "US",
}
for code, en in db.execute("select Code, En_Name from Countries"):
    iso[en.strip().lower()] = code

def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = s.replace("'", " ").replace("-", " ")
    s = re.sub(r'[^a-z0-9 ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

REF = datetime(2026, 1, 15, 12, 0, 0, tzinfo=pytz.utc)

def pick_zone(cc, lat, lon, offset):
    zones = pytz.country_timezones.get(cc) or []
    if not zones:
        return 'UTC'
    if len(zones) == 1:
        return zones[0]
    try:
        off = float(offset)
    except (TypeError, ValueError):
        off = None
    best, best_score = zones[0], 1e9
    for z in zones:
        try:
            tzinfo = pytz.timezone(z)
            local = REF.astimezone(tzinfo)
            hours = local.utcoffset().total_seconds() / 3600.0
            zlon = local.longitude if hasattr(local, 'longitude') else None
        except Exception:
            continue
        score = abs(hours - off) * 100 if off is not None else 0
        # أقرب منطقة زمنية في نفس خط الطول التقريبي
        center_lon = hours * 15
        score += abs(((lon - center_lon + 180) % 360) - 180)
        if score < best_score:
            best, best_score = z, score
    return best

coords = {}
by_country = {}
for cc, city, lat, lon, tz in db.execute("select country, city, latitude, longitude, time_zone from cityd"):
    k = norm(city)
    coords.setdefault((cc, k), (lat, lon, tz))
    by_country.setdefault(cc, []).append(k)

world = json.load(open('/tmp/wc.json'))
out = {}
stats = {'total': 0, 'exact': 0, 'fuzzy': 0, 'dropped': 0}
dropped = []
for c in world:
    en_name = c['CountryNameEn'].strip()
    cc = iso.get(en_name.lower()) or alias.get(en_name.lower())
    if not cc:
        dropped.append(('country', en_name))
        continue
    entry = out.setdefault(cc, {"ar": c['CountryNameAr'].strip(), "en": en_name, "cities": []})
    for city in c['Cities']:
        en = city['CityNameEn'].strip()
        ar = (city.get('CityNameAr') or '').strip() or en
        ar = re.sub(r'^(ولاية|منطقة|محافظة)\s+', '', ar)
        k = norm(en)
        stats['total'] += 1
        hit = coords.get((cc, k))
        if hit:
            stats['exact'] += 1
        else:
            cands = by_country.get(cc, [])
            best = difflib.get_close_matches(k, cands, n=1, cutoff=0.88)
            if best:
                hit = coords.get((cc, best[0]))
                stats['fuzzy'] += 1
        if not hit:
            stats['dropped'] += 1
            continue
        lat, lon, offset = hit
        tz = pick_zone(cc, lat, lon, offset)
        entry['cities'].append([ar, en, round(lat, 4), round(lon, 4), tz])

# dedupe + sort by nothing (keep population order)
for cc, e in out.items():
    seen = set()
    uniq = []
    for row in e['cities']:
        key = norm(row[1])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(row)
    e['cities'] = uniq

print(json.dumps(stats, ensure_ascii=False), file=sys.stderr)
print('countries', len(out), 'cities', sum(len(e['cities']) for e in out.values()), file=sys.stderr)
print('dropped countries', dropped[:10], file=sys.stderr)
fix_ar = {'Medina': 'المدينة المنورة', 'Mecca': 'مكة المكرمة', 'Riyadh': 'الرياض', 'Jeddah': 'جدة',
          'Cairo': 'القاهرة', 'Alexandria': 'الإسكندرية', 'Istanbul': 'إسطنبول', 'Ankara': 'أنقرة',
          'Bursa': 'بورصة', 'Izmir': 'إزمير', 'Dubai': 'دبي', 'Abu Dhabi': 'أبو ظبي',
          'Casablanca': 'الدار البيضاء', 'Rabat': 'الرباط', 'Marrakech': 'مراكش', 'Tangier': 'طنجة'}
for cc, e in out.items():
    for row in e['cities']:
        if row[1] in fix_ar:
            row[0] = fix_ar[row[1]]
json.dump(out, open('/tmp/world_cities.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('size', len(open('/tmp/world_cities.json').read()), file=sys.stderr)
for cc in ['EG', 'SA', 'TR', 'AE', 'MA', 'ID', 'PK', 'GB', 'US']:
    e = out.get(cc)
    print(cc, e['ar'] if e else None, len(e['cities']) if e else 0, [x[:2] for x in (e['cities'][:4] if e else [])], file=sys.stderr)
