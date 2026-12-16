#!/usr/bin/env python3
"""يولّد palette.css — لوحة كاملة لكل لون تمييز، مشتقّة من درجة اللون (hue) وحدها.

كل سطح ونص وحدّ وظل في التطبيق يُحسب من درجة لون التمييز، ثم يُضبط الإضاءة
حتى يتحقّق تباين WCAG المطلوب لكل زوج (نص/خلفية). شغّله بعد أي تعديل:
    python3 tools/palette.py > palette.css
"""

ACCENTS = [
    ("emerald", 158, 42),
    ("teal", 190, 40),
    ("indigo", 228, 44),
    ("plum", 288, 34),
    ("rose", 345, 38),
    ("amber", 32, 46),
]

# ── لون ────────────────────────────────────────────────
def hsl(h, s, l):
    return (h % 360, max(0.0, min(100.0, s)), max(0.0, min(100.0, l)))

def to_rgb(c):
    h, s, l = c
    s /= 100.0
    l /= 100.0
    k = lambda n: (n + h / 30.0) % 12
    a = s * min(l, 1 - l)
    f = lambda n: l - a * max(-1, min(k(n) - 3, min(9 - k(n), 1)))
    return tuple(round(f(n) * 255) for n in (0, 8, 4))

def hexstr(c):
    return "#%02x%02x%02x" % to_rgb(c)

def lum(c):
    def ch(v):
        v /= 255.0
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = to_rgb(c)
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)

def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

def fit(c, against, want, darker=True):
    """يحرّك الإضاءة خطوة 0.4% حتى يتحقّق التباين مع كل الخلفيات."""
    h, s, l = c
    for _ in range(260):
        if all(ratio((h, s, l), bg) >= want for bg in against):
            return (h, s, l)
        l += -0.4 if darker else 0.4
        if l <= 0 or l >= 100:
            break
    return (h, s, max(0.0, min(100.0, l)))

# ── لوحة لون واحد ──────────────────────────────────────
def light(h, s):
    p = {}
    p["--bg"] = hsl(h, s * 0.55, 96.2)
    p["--bg-tint"] = hsl(h, s * 0.85, 93.4)
    p["--sf"] = hsl(h, s * 0.62, 99.0)
    p["--sf2"] = hsl(h, s * 0.62, 93.6)
    p["--sf3"] = hsl(h, s * 0.62, 89.2)
    p["--sf4"] = hsl(h, s * 0.64, 84.0)
    p["--bd"] = hsl(h, s * 0.52, 84.4)
    p["--divider"] = hsl(h, s * 0.46, 87.2)

    bgs = [p["--bg"], p["--sf"], p["--sf2"]]
    p["--tx"] = fit(hsl(h, s * 0.55, 15.5), bgs, 7.0)
    p["--tx2"] = fit(hsl(h, s * 0.40, 30.0), bgs, 4.8)
    p["--tx3"] = fit(hsl(h, s * 0.34, 38.0), bgs, 4.8)

    ac = fit(hsl(h, s, 32.0), bgs, 4.8)
    p["--ac"] = ac
    p["--ac2"] = fit(hsl(h, s * 1.05, 25.0), bgs, 5.6)
    p["--ac3"] = hsl(h, s * 1.1, 19.0)
    p["--ac4"] = hsl(h, s * 0.9, 90.5)
    p["--ac5"] = hsl(h, s * 0.9, 46.0)
    p["--ac3"] = fit(p["--ac3"], [p["--ac4"]], 4.8)

    p["--on-ac"] = fit(hsl(h, s * 0.5, 98.5), [p["--ac"], p["--ac2"], p["--ac3"]], 4.8, darker=False)

    # مؤشّرات "تم/يعمل" تتبع لون التمييز أيضًا، فلا يبقى أخضر في غير مكانه
    p["--gr"] = fit(hsl(h, s * 1.05, 34.0), bgs, 4.8)
    p["--pr"] = hsl(h, s * 1.1, 21.0)
    p["--rd"] = fit(hsl(356, 48, 40), bgs, 4.8)

    p["--paper"] = hsl(h, s * 0.72, 96.6)
    p["--paper-ink"] = fit(hsl(h, s * 0.5, 14.0), [p["--paper"]], 11.0)
    p["--paper-line"] = hsl(h, s * 0.52, 60.0)
    p["--paper-tint"] = hsl(h, s * 0.75, 85.0)

    p["--hero1"] = hsl(h, s * 1.02, 16.5)
    p["--hero2"] = hsl(h, s * 1.12, 9.5)
    p["--hero-line"] = hsl(h, s * 0.66, 33.0)
    p["--hero-chip"] = hsl(h, s * 1.0, 12.5)
    p["--hero-ink"] = fit(hsl(h, s * 0.45, 97.0), [p["--hero1"], p["--hero2"]], 9.0, darker=False)
    p["--hero-ink2"] = fit(hsl(h, s * 0.38, 88.0), [p["--hero1"], p["--hero2"]], 5.2, darker=False)
    p["--hero-gold"] = fit(hsl(h, s * 1.5, 76.0), [p["--hero1"], p["--hero2"]], 5.2, darker=False)

    p["--ring"] = ac
    p["--shadow"] = hsl(h, s * 1.1, 12.0)
    return p

def dark(h, s):
    p = {}
    p["--bg"] = hsl(h, s * 0.45, 9.2)
    p["--bg-tint"] = hsl(h, s * 0.55, 11.2)
    p["--sf"] = hsl(h, s * 0.40, 13.6)
    p["--sf2"] = hsl(h, s * 0.40, 17.2)
    p["--sf3"] = hsl(h, s * 0.40, 21.2)
    p["--sf4"] = hsl(h, s * 0.44, 27.0)
    p["--bd"] = hsl(h, s * 0.38, 26.5)
    p["--divider"] = hsl(h, s * 0.38, 22.5)

    bgs = [p["--bg"], p["--sf"], p["--sf2"]]
    p["--tx"] = fit(hsl(h, s * 0.30, 96.0), bgs, 7.0, darker=False)
    p["--tx2"] = fit(hsl(h, s * 0.26, 84.0), bgs, 4.8, darker=False)
    p["--tx3"] = fit(hsl(h, s * 0.22, 75.0), bgs, 4.8, darker=False)

    ac = fit(hsl(h, s * 1.25, 78.0), bgs, 4.8, darker=False)
    p["--ac"] = ac
    p["--ac2"] = fit(hsl(h, s * 1.35, 84.0), bgs, 5.6, darker=False)
    p["--ac3"] = hsl(h, s * 1.3, 91.0)
    p["--ac4"] = hsl(h, s * 0.55, 23.0)
    p["--ac5"] = hsl(h, s * 1.2, 62.0)
    p["--ac3"] = fit(p["--ac3"], [p["--ac4"]], 4.8, darker=False)

    p["--on-ac"] = fit(hsl(h, s * 0.4, 11.0), [p["--ac"], p["--ac2"], p["--ac3"]], 4.8)

    p["--gr"] = fit(hsl(h, s * 1.3, 78.0), bgs, 4.8, darker=False)
    p["--pr"] = hsl(h, s * 1.3, 88.0)
    p["--rd"] = fit(hsl(356, 62, 76), bgs, 4.8, darker=False)

    p["--paper"] = hsl(h, s * 0.36, 16.5)
    p["--paper-ink"] = fit(hsl(h, s * 0.35, 92.0), [p["--paper"]], 9.0, darker=False)
    p["--paper-line"] = hsl(h, s * 0.42, 52.0)
    p["--paper-tint"] = hsl(h, s * 0.45, 29.0)

    p["--hero1"] = hsl(h, s * 0.85, 13.0)
    p["--hero2"] = hsl(h, s * 0.95, 8.0)
    p["--hero-line"] = hsl(h, s * 0.55, 29.0)
    p["--hero-chip"] = hsl(h, s * 0.80, 10.5)
    p["--hero-ink"] = fit(hsl(h, s * 0.30, 96.0), [p["--hero1"], p["--hero2"]], 9.0, darker=False)
    p["--hero-ink2"] = fit(hsl(h, s * 0.26, 84.0), [p["--hero1"], p["--hero2"]], 5.2, darker=False)
    p["--hero-gold"] = fit(hsl(h, s * 1.25, 76.0), [p["--hero1"], p["--hero2"]], 5.2, darker=False)

    p["--ring"] = p["--ac"]
    p["--shadow"] = hsl(h, s * 0.6, 4.0)
    return p

SHADOWS_LIGHT = ("0 22px 52px {s}1f", "0 5px 14px {s}16", "0 5px 15px {s}10")
SHADOWS_DARK = ("0 22px 52px #0007", "0 5px 14px #0005", "0 5px 15px #0004")

def block(p, shadows, tint):
    out = []
    for k in ["--bg", "--bg-tint", "--sf", "--sf2", "--sf3", "--sf4", "--bd", "--divider",
              "--tx", "--tx2", "--tx3", "--ac", "--ac2", "--ac3", "--ac4", "--ac5", "--on-ac",
              "--gr", "--rd", "--pr", "--paper", "--paper-ink", "--paper-line", "--paper-tint",
              "--hero1", "--hero2", "--hero-line", "--hero-chip", "--hero-ink", "--hero-ink2",
              "--hero-gold", "--ring"]:
        out.append("%s:%s" % (k, hexstr(p[k])))
    sh = [t.format(s=hexstr(p["--shadow"])) for t in shadows]
    out.append("--sh:%s" % sh[0])
    out.append("--sh2:%s" % sh[1])
    out.append("--sh3:%s" % sh[2])
    return ";".join(out)

def main():
    lines = [
        "/* palette.css — مولَّد آليًا بـ tools/palette.py. لا تعدّله يدويًا.",
        "   كل لون في الموقع مشتق من درجة لون التمييز (hue) مع تباين WCAG ≥ 4.5:1 للنصوص. */",
    ]
    for aid, h, s in ACCENTS:
        lines.append("body[data-accent=\"%s\"]{%s}" % (aid, block(light(h, s), SHADOWS_LIGHT, aid)))
    # الوضع الداكن: الافتراضي ثم كل لون تمييز
    lines.append("body.dark{%s}" % block(dark(*ACCENTS[0][1:]), SHADOWS_DARK, "dark"))
    for aid, h, s in ACCENTS:
        lines.append("body.dark[data-accent=\"%s\"]{%s}" % (aid, block(dark(h, s), SHADOWS_DARK, aid)))
    print("\n".join(lines))

    # تقرير التباين
    import sys
    for aid, h, s in ACCENTS:
        for mode, p in (("light", light(h, s)), ("dark", dark(h, s))):
            checks = [
                ("tx/bg", p["--tx"], p["--bg"]), ("tx2/bg", p["--tx2"], p["--bg"]),
                ("tx3/bg", p["--tx3"], p["--bg"]), ("tx3/sf2", p["--tx3"], p["--sf2"]),
                ("ac/bg", p["--ac"], p["--bg"]), ("ac/sf", p["--ac"], p["--sf"]),
                ("ac/sf2", p["--ac"], p["--sf2"]), ("ac/ac4", p["--ac"], p["--ac4"]),
                ("ac2/bg", p["--ac2"], p["--bg"]), ("ac3/ac4", p["--ac3"], p["--ac4"]),
                ("onac/ac", p["--on-ac"], p["--ac"]), ("onac/ac2", p["--on-ac"], p["--ac2"]),
                ("hink/h1", p["--hero-ink"], p["--hero1"]), ("hink2/h1", p["--hero-ink2"], p["--hero1"]),
                ("hgold/h1", p["--hero-gold"], p["--hero1"]), ("pink/paper", p["--paper-ink"], p["--paper"]),
                ("gr/bg", p["--gr"], p["--bg"]), ("pr/bg", p["--pr"], p["--bg"]), ("rd/bg", p["--rd"], p["--bg"]),
            ]
            worst = min(checks, key=lambda c: ratio(c[1], c[2]))
            bad = [c[0] for c in checks if ratio(c[1], c[2]) < 4.5]
            print("%-8s %-5s worst=%s %.2f %s" % (aid, mode, worst[0], ratio(worst[1], worst[2]),
                  ("FAIL:" + ",".join(bad)) if bad else "ok"), file=sys.stderr)

if __name__ == "__main__":
    main()
