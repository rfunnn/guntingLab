"""Builds index.html for the GuntingLab storyboard reel (cartoon shop + real app on the phone).

Run:  python gen.py   (from promo/story-reel)
"""
from pathlib import Path

OUT = "#1F2230"
SW = 3.5                      # outline width in character units
SKIN_C, SKIN_B = "#F6C9A0", "#A8673F"
HAIR_C = "#6B4226"
YEL, JEANS = "#F2B33D", "#3E5F8A"
HOOD, PANTS, TEAL, ORANGE = "#2F3445", "#5E7148", "#2BB5A0", "#FF6B4A"
S = 1.75                      # character scale on stage
FEET = 1490                   # floor line for feet


# ---------------------------------------------------------------- parts
def arm(path, end, sleeve, skin, extra=""):
    hx, hy = end
    return (f'<path d="{path}" fill="none" stroke="{OUT}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{path}" fill="none" stroke="{sleeve}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>'
            f'{extra}<circle cx="{hx}" cy="{hy}" r="15" fill="{skin}" stroke="{OUT}" stroke-width="{SW}"/>')


ARMS = {  # local paths, shoulder at 0,0 (left side; mirror with sx=-1)
    "down": ("M0 0 C -6 40 -12 80 -8 122", (-8, 122)),
    "wave": ("M0 0 C -24 -26 -34 -66 -28 -108", (-28, -108)),
    "reach": ("M0 0 C 28 34 70 42 112 30", (112, 30)),
    "selfie": ("M0 0 C 18 -40 26 -92 18 -142", (18, -142)),
    "hold_up": ("M0 0 C 26 -20 44 -60 36 -112", (36, -112)),
    "front": ("M0 0 C 10 40 30 70 64 76", (64, 76)),
    "snip": ("M0 0 C 30 -6 58 -30 70 -72", (70, -72)),
    "tap": ("M0 0 C 30 30 64 30 96 6", (96, 6)),
    "swing_b": ("M0 0 C -14 38 -30 74 -44 110", (-44, 110)),
    "swing_f": ("M0 0 C 14 38 30 74 46 110", (46, 110)),
}


def limb(name, mirror, sleeve, skin, gid, extra=""):
    p, e = ARMS[name]
    sym = name in ("down", "wave", "swing_b", "swing_f")
    sx = (-1 if mirror else 1) if sym else (1 if mirror else -1)  # directional poses always point outward
    inner = arm(p, e, sleeve, skin, extra)
    return f'<g id="{gid}"><g transform="scale({sx} 1)">{inner}</g></g>' if gid else f'<g transform="scale({sx} 1)">{inner}</g>'


def phone_dev(x, y, rot=0, img=None, teal=True):
    scr = (f'<image href="{img}" x="{x-22}" y="{y-44}" width="44" height="88" preserveAspectRatio="xMidYMid slice"/>' if img else
           f'<rect x="{x-22}" y="{y-44}" width="44" height="88" rx="5" fill="#fff"/>'
           f'<rect x="{x-22}" y="{y-44}" width="44" height="16" rx="5" fill="{TEAL if teal else "#7C3AED"}"/>'
           f'<circle cx="{x}" cy="{y+4}" r="12" fill="{SKIN_C}" stroke="{OUT}" stroke-width="2"/>'
           f'<path d="M{x-12} {y} C{x-12} {y-16} {x+12} {y-16} {x+12} {y} Z" fill="{HAIR_C}"/>')
    return (f'<g transform="rotate({rot} {x} {y})"><rect x="{x-30}" y="{y-56}" width="60" height="112" rx="12" fill="#20222E" stroke="{OUT}" stroke-width="{SW}"/>'
            f'{scr}</g>')


def eyes(kind, skin_dark=False):
    if kind == "closed":
        return f'<path d="M-26 2 q8 8 16 0 M10 2 q8 8 16 0" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>'
    if kind == "happy":
        return f'<path d="M-26 4 q8 -12 16 0 M10 4 q8 -12 16 0" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>'
    return f'<circle cx="-18" cy="0" r="6.5" fill="{OUT}"/><circle cx="18" cy="0" r="6.5" fill="{OUT}"/>'


def mouths(prefix, show):
    m = {
        "smile": f'<path d="M-16 20 Q0 34 16 20" fill="none" stroke="{OUT}" stroke-width="5" stroke-linecap="round"/>',
        "grin": f'<path d="M-22 16 Q0 48 22 16 Z" fill="#fff" stroke="{OUT}" stroke-width="4.5" stroke-linejoin="round"/>',
        "o": f'<ellipse cx="0" cy="26" rx="9" ry="11" fill="#7A2E2E" stroke="{OUT}" stroke-width="4"/>',
    }
    return "".join(f'<g id="{prefix}_{k}" opacity="{1 if k == show else 0}">{v}</g>' for k, v in m.items())


def cust_head(pid, hair="messy", eye="dot", mouth="smile"):
    s = [f'<circle cx="-50" cy="6" r="13" fill="{SKIN_C}" stroke="{OUT}" stroke-width="{SW}"/>',
         f'<circle cx="50" cy="6" r="13" fill="{SKIN_C}" stroke="{OUT}" stroke-width="{SW}"/>',
         f'<circle cx="0" cy="0" r="52" fill="{SKIN_C}" stroke="{OUT}" stroke-width="{SW}"/>']
    if hair == "messy":
        s.append(f'<path d="M-56 0 C-66 -52 -28 -82 4 -72 C42 -84 70 -48 56 0 C46 -26 32 -36 16 -30 L4 -42 L-8 -30 C-28 -38 -46 -28 -56 0 Z" fill="{HAIR_C}" stroke="{OUT}" stroke-width="{SW}" stroke-linejoin="round"/>')
        s.append(f'<path d="M-4 -72 c-8 -14 2 -26 12 -18 M14 -74 c6 -14 18 -14 20 -4" fill="none" stroke="{OUT}" stroke-width="{SW}" stroke-linecap="round"/>')
    else:  # fresh short cut
        s.append(f'<path d="M-50 -6 C-54 -30 -50 -40 -44 -44 L44 -44 C50 -40 54 -30 50 -6 C46 -20 42 -28 36 -32 L-36 -32 C-42 -28 -46 -20 -50 -6 Z" fill="#B08A70"/>')
        s.append(f'<path d="M-46 -32 C-48 -70 20 -84 46 -50 C52 -44 50 -36 44 -32 C20 -42 -20 -42 -46 -32 Z" fill="{HAIR_C}" stroke="{OUT}" stroke-width="{SW}" stroke-linejoin="round"/>')
        s.append(f'<path d="M-20 -58 l6 -10 M0 -62 l6 -10 M20 -60 l6 -9" stroke="#8B5A36" stroke-width="4" stroke-linecap="round"/>')
    s.append(f'<path d="M-28 -16 q9 -6 18 0 M10 -16 q9 -6 18 0" fill="none" stroke="{OUT}" stroke-width="4.5" stroke-linecap="round"/>')
    s.append(eyes(eye))
    s.append(f'<ellipse cx="-31" cy="16" rx="10" ry="6" fill="#F28B82" opacity=".6"/><ellipse cx="31" cy="16" rx="10" ry="6" fill="#F28B82" opacity=".6"/>')
    s.append(mouths(pid, mouth))
    return "".join(s)


def barb_head(pid, eye="dot", mouth="grin"):
    s = [f'<path d="M-54 -6 C-60 20 -62 44 -56 60 M-44 10 C-48 36 -48 56 -44 70 M54 -6 C60 20 62 44 56 60 M44 10 C48 36 48 56 44 70" fill="none" stroke="#1B1C24" stroke-width="11" stroke-linecap="round"/>',
         f'<circle cx="-50" cy="8" r="12" fill="{SKIN_B}" stroke="{OUT}" stroke-width="{SW}"/>',
         f'<circle cx="50" cy="8" r="12" fill="{SKIN_B}" stroke="{OUT}" stroke-width="{SW}"/>',
         f'<circle cx="0" cy="0" r="52" fill="{SKIN_B}" stroke="{OUT}" stroke-width="{SW}"/>',
         f'<path d="M-58 4 C-66 -66 66 -66 58 4 C52 -24 30 -40 0 -40 C-30 -40 -52 -24 -58 4 Z" fill="#1B1C24" stroke="{OUT}" stroke-width="{SW}" stroke-linejoin="round"/>',
         f'<path d="M-48 -28 Q0 -62 48 -28" fill="none" stroke="{TEAL}" stroke-width="10" stroke-linecap="round"/>',
         f'<path d="M-30 -48 Q0 -62 30 -48" fill="none" stroke="#4A4D5E" stroke-width="5" stroke-linecap="round"/>',
         f'<path d="M-30 -14 q10 -6 20 0 M10 -14 q10 -6 20 0" fill="none" stroke="{OUT}" stroke-width="6" stroke-linecap="round"/>',
         eyes(eye),
         f'<ellipse cx="34" cy="16" rx="9" ry="6" fill="#D9785F" opacity=".8"/>',
         mouths(pid, mouth)]
    return "".join(s)


def cust_body(seated=False):
    if seated:
        legs = (f'<rect x="-50" y="176" width="150" height="54" rx="24" fill="{JEANS}" stroke="{OUT}" stroke-width="{SW}"/>'
                f'<rect x="72" y="190" width="44" height="150" rx="18" fill="{JEANS}" stroke="{OUT}" stroke-width="{SW}"/>'
                f'<ellipse cx="110" cy="346" rx="34" ry="15" fill="#fff" stroke="{OUT}" stroke-width="{SW}"/>')
    else:
        legs = (f'<rect x="-38" y="190" width="30" height="172" rx="10" fill="{JEANS}" stroke="{OUT}" stroke-width="{SW}"/>'
                f'<rect x="8" y="190" width="30" height="172" rx="10" fill="{JEANS}" stroke="{OUT}" stroke-width="{SW}"/>'
                f'<ellipse cx="-26" cy="368" rx="32" ry="15" fill="#fff" stroke="{OUT}" stroke-width="{SW}"/>'
                f'<ellipse cx="26" cy="368" rx="32" ry="15" fill="#fff" stroke="{OUT}" stroke-width="{SW}"/>')
    torso = (f'<rect x="-66" y="56" width="132" height="152" rx="46" fill="{YEL}" stroke="{OUT}" stroke-width="{SW}"/>'
             f'<path d="M-24 60 L0 90 L24 60" fill="none" stroke="{OUT}" stroke-width="{SW}" stroke-linejoin="round"/>')
    return legs, torso


def barb_body(legs=True):
    lg = (f'<rect x="-40" y="220" width="32" height="150" rx="10" fill="{PANTS}" stroke="{OUT}" stroke-width="{SW}"/>'
          f'<rect x="8" y="220" width="32" height="150" rx="10" fill="{PANTS}" stroke="{OUT}" stroke-width="{SW}"/>'
          f'<path d="M-62 372 q0 -22 34 -22 q34 0 34 22 Z M-6 372 q0 -22 34 -22 q34 0 34 22 Z" fill="#fff" stroke="{OUT}" stroke-width="{SW}"/>'
          f'<path d="M-62 372 h68 M-6 372 h68" stroke="{ORANGE}" stroke-width="6"/>') if legs else ""
    torso = (f'<rect x="-72" y="56" width="144" height="176" rx="48" fill="{HOOD}" stroke="{OUT}" stroke-width="{SW}"/>'
             f'<path d="M-36 66 Q0 104 36 66" fill="none" stroke="{YEL}" stroke-width="7" stroke-dasharray="7 7"/>'
             f'<path d="M-12 70 v44 M12 70 v44" stroke="#8FE3D5" stroke-width="5" stroke-linecap="round"/>'
             f'<rect x="-42" y="164" width="84" height="50" rx="10" fill="#262A38" stroke="{OUT}" stroke-width="3"/>'
             f'<path d="M54 66 L-46 214" stroke="#1B1C24" stroke-width="9" stroke-linecap="round"/>'
             f'<rect x="18" y="170" width="62" height="52" rx="12" fill="{ORANGE}" stroke="{OUT}" stroke-width="{SW}"/>'
             f'<g transform="translate(-40 120)" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"><circle cx="0" cy="-7" r="6"/><circle cx="0" cy="7" r="6"/><path d="M5 -4 L26 8 M5 4 L26 -8"/></g>')
    return lg, torso


def person(gid, x, kind, pose, head_kw, seated=False, scale=S, extra_front="", body=True, flip=False):
    """kind: 'c' customer or 'b' barber. pose: (left_arm, right_arm, extras_left, extras_right)."""
    la, ra, ex_l, ex_r = pose
    if kind == "c":
        legs, torso = cust_body(seated)
        sleeve, skin = YEL, SKIN_C
        head = cust_head(gid, **head_kw)
        sh = 60
    else:
        legs, torso = barb_body(body)
        sleeve, skin = HOOD, SKIN_B
        head = barb_head(gid, **head_kw)
        sh = 66
    base_y = FEET - (346 if seated else 370) * scale
    left = f'<g transform="translate({-sh} 84)">{limb(la, False, sleeve, skin, gid + "_la", ex_l)}</g>' if la else ""
    right = f'<g transform="translate({sh} 84)">{limb(ra, True, sleeve, skin, gid + "_ra", ex_r)}</g>' if ra else ""
    fx = -1 if flip else 1
    return (f'<g id="{gid}"><g transform="translate({x} {base_y}) scale({scale*fx} {scale})">'
            f'{legs}{torso}{left}{right}<g id="{gid}_head">{head}</g>{extra_front}</g></g>')


# ---------------------------------------------------------------- props
def chair(x, scale=S):
    y = FEET
    return (f'<g transform="translate({x} {y}) scale({scale})">'
            f'<ellipse cx="0" cy="-6" rx="96" ry="18" fill="#A5ADBA" stroke="{OUT}" stroke-width="{SW}"/>'
            f'<rect x="-12" y="-120" width="24" height="112" fill="#C9CED8" stroke="{OUT}" stroke-width="{SW}"/>'
            f'<rect x="-104" y="-170" width="190" height="56" rx="22" fill="#C2413B" stroke="{OUT}" stroke-width="{SW}"/>'
            f'<rect x="-120" y="-380" width="56" height="250" rx="26" fill="#C2413B" stroke="{OUT}" stroke-width="{SW}"/>'
            f'<rect x="-70" y="-236" width="120" height="16" rx="8" fill="#C9CED8" stroke="{OUT}" stroke-width="3"/></g>')


def cape(x, top_y, w=300, h=420):
    return (f'<path d="M{x-40} {top_y} L{x-w/2} {top_y+h} L{x+w/2} {top_y+h} L{x+40} {top_y} Z" fill="#F3F6FB" stroke="{OUT}" stroke-width="7" stroke-linejoin="round"/>'
            f'<path d="M{x-60} {top_y+40} L{x-90} {top_y+h-20} M{x+60} {top_y+40} L{x+90} {top_y+h-20}" stroke="#BFE8E0" stroke-width="16" stroke-linecap="round"/>')


def bench(x1, x2, y):
    return (f'<rect x="{x1}" y="{y}" width="{x2-x1}" height="40" rx="16" fill="#8B5A36" stroke="{OUT}" stroke-width="7"/>'
            f'<rect x="{x1+40}" y="{y+36}" width="30" height="{FEET-y-36}" fill="#5C3A22" stroke="{OUT}" stroke-width="7"/>'
            f'<rect x="{x2-70}" y="{y+36}" width="30" height="{FEET-y-36}" fill="#5C3A22" stroke="{OUT}" stroke-width="7"/>')


def door(x, light=True):
    return (f'<rect x="{x}" y="760" width="230" height="{1380-760}" fill="#FFF1C9" stroke="{OUT}" stroke-width="7"/>'
            f'<path d="M{x+230} 760 L{x+290} 730 L{x+290} 1410 L{x+230} 1380 Z" fill="#8B5A36" stroke="{OUT}" stroke-width="7" stroke-linejoin="round"/>'
            + (f'<path d="M{x} 1380 L{x+230} 1380 L{x+300} 1560 L{x-60} 1560 Z" fill="#FFE9A8" opacity=".55"/>' if light else ""))


def sparkle(x, y, r, gid="", c="#F7C948"):
    idattr = f' id="{gid}"' if gid else ""
    return (f'<path{idattr} d="M{x} {y-r} Q{x+r*.16} {y-r*.16} {x+r} {y} Q{x+r*.16} {y+r*.16} {x} {y+r} Q{x-r*.16} {y+r*.16} {x-r} {y} Q{x-r*.16} {y-r*.16} {x} {y-r} Z" '
            f'fill="{c}" stroke="{OUT}" stroke-width="5" stroke-linejoin="round"/>')


def svg(inner):
    return f'<svg class="stage" viewBox="0 0 1080 1920" width="1080" height="1920" aria-hidden="true">{inner}</svg>'


# ---------------------------------------------------------------- background
checker = []
for r in range(0, 8):
    for c in range(0, 16):
        if (r + c) % 2 == 0:
            checker.append(f'<rect x="{c*72}" y="{1380+r*72}" width="72" height="72" fill="#2B2E3B"/>')
BG = svg(
    '<rect width="1080" height="1380" fill="#E4EEF6"/>'
    '<rect y="1150" width="1080" height="230" fill="#CFDFEC"/>'
    f'<path d="M0 1150 H1080" stroke="{OUT}" stroke-width="6"/>'
    '<rect y="1380" width="1080" height="540" fill="#F3F4EE"/>' + "".join(checker) +
    f'<path d="M0 1380 H1080" stroke="{OUT}" stroke-width="8"/>'
)
POLE = (f'<g><rect x="56" y="560" width="64" height="430" rx="32" fill="#fff" stroke="{OUT}" stroke-width="7"/>'
        f'<clipPath id="pc"><rect x="56" y="560" width="64" height="430" rx="32"/></clipPath>'
        f'<g clip-path="url(#pc)"><g id="poleStripes">' +
        "".join(f'<path d="M40 {560+k*60} l100 -50 v22 l-100 50 Z" fill="#D94C4C"/><path d="M40 {590+k*60} l100 -50 v14 l-100 50 Z" fill="#3B6CC4"/>' for k in range(-3, 12)) +
        f'</g></g><rect x="50" y="534" width="76" height="34" rx="14" fill="#C9CED8" stroke="{OUT}" stroke-width="7"/>'
        f'<rect x="50" y="982" width="76" height="34" rx="14" fill="#C9CED8" stroke="{OUT}" stroke-width="7"/>'
        f'<circle cx="88" cy="516" r="20" fill="#C9CED8" stroke="{OUT}" stroke-width="7"/></g>')

# ---------------------------------------------------------------- scenes
NONE = (None, None, "", "")

# S1 arrival
s1 = svg(
    door(790) + POLE +
    f'<g transform="translate(905 612)"><rect x="-80" y="0" width="160" height="60" rx="14" fill="{ORANGE}" stroke="{OUT}" stroke-width="7"/>'
    f'<text x="0" y="44" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="40" fill="{OUT}">OPEN</text></g>' +
    person("b1", 330, "b", ("wave", "reach", "", phone_dev(112, 30, 8)), {"mouth": "o"}) +
    person("c1", 770, "c", ("down", "wave", "", ""), {"mouth": "smile"})
)

# S2 selfie on bench
s2 = svg(
    POLE + bench(250, 830, 1240) +
    person("c2", 540, "c", ("front", "selfie", "", phone_dev(18, -160, -6, teal=False)), {"mouth": "grin"}, seated=True) +
    f'<g id="scan" opacity="0"><path d="M410 600 h-40 v40 M670 600 h40 v40 M410 920 h-40 v-40 M670 920 h40 v-40" fill="none" stroke="{TEAL}" stroke-width="12" stroke-linecap="round"/></g>' +
    sparkle(760, 500, 26, "sp2a") + sparkle(820, 580, 16, "sp2b")
)

# S3 pick together
s3 = svg(
    POLE +
    f'<g transform="translate(700 1060)"><rect x="-90" y="40" width="320" height="22" fill="#8B5A36" stroke="{OUT}" stroke-width="6"/>'
    f'<rect x="-70" y="-30" width="44" height="70" rx="10" fill="#56C2B8" stroke="{OUT}" stroke-width="6"/>'
    f'<rect x="-14" y="-10" width="44" height="50" rx="10" fill="{ORANGE}" stroke="{OUT}" stroke-width="6"/>'
    f'<rect x="42" y="-44" width="44" height="84" rx="10" fill="#F7C948" stroke="{OUT}" stroke-width="6"/></g>' +
    chair(330) +
    person("c3", 330, "c", ("down", "reach", "", phone_dev(112, 30, -4)), {"mouth": "grin"}, seated=True) +
    person("b3", 840, "b", ("front", "hold_up", "", f'<circle cx="40" cy="-130" r="16" fill="none" stroke="{OUT}" stroke-width="6"/>'), {"mouth": "grin"}) +
    f'<path id="look3" d="M560 820 L700 820" stroke="{TEAL}" stroke-width="8" stroke-dasharray="14 14" stroke-linecap="round" opacity="0"/>'
)

# S4 the cut
hair_bits = "".join(
    f'<path class="bit" d="M{x} {y} q8 -10 16 0" fill="none" stroke="{HAIR_C}" stroke-width="7" stroke-linecap="round"/>'
    for x, y in [(410, 980), (520, 1040), (450, 1120), (560, 1180), (380, 1240), (500, 1290), (600, 1010)])
s4 = svg(
    POLE +
    f'<rect x="660" y="520" width="380" height="520" rx="40" fill="#B8894E" stroke="{OUT}" stroke-width="7"/>'
    f'<rect x="690" y="550" width="320" height="460" rx="26" fill="#D6EAF7" stroke="{OUT}" stroke-width="6"/>'
    f'<path d="M730 600 h60 M730 630 h40" stroke="#fff" stroke-width="12" stroke-linecap="round"/>'
    f'<rect x="640" y="1060" width="440" height="40" rx="10" fill="#6E4527" stroke="{OUT}" stroke-width="7"/>'
    f'<rect x="660" y="1100" width="400" height="290" fill="#8B5A36" stroke="{OUT}" stroke-width="7"/>'
    f'<path d="M700 1190 h320 M700 1290 h320" stroke="#5C3A22" stroke-width="6"/>'
    f'<path d="M840 1060 l-30 -30 h80 l-30 30 Z" fill="#C9CED8" stroke="{OUT}" stroke-width="6"/>'
    f'<g id="refPhone"><rect x="762" y="660" width="156" height="340" rx="26" fill="#20222E" stroke="{OUT}" stroke-width="7"/>'
    f'<image href="assets/app_front.jpg" x="774" y="676" width="132" height="296" preserveAspectRatio="xMidYMid slice"/>'
    f'<rect x="774" y="936" width="132" height="44" fill="#fff"/>'
    f'<text x="840" y="967" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="28" fill="#0F766E">RUJUKAN</text></g>'
    f'<path id="look4" d="M620 760 C660 700 700 700 740 740" fill="none" stroke="{TEAL}" stroke-width="7" stroke-dasharray="12 12" stroke-linecap="round"/>' +
    chair(470) + cape(470, 860, 330, 430) +
    f'<g transform="translate(470 {FEET - 346*S}) scale({S})"><g transform="translate(0 0)">{cust_head("c4", eye="closed", mouth="grin")}</g></g>' +
    f'<g id="bits">{hair_bits}</g>' +
    person("b4", 165, "b", ("down", "snip", "", ""), {"mouth": "smile"}) +
    f'<g id="scis" transform="translate(352 852)"><g id="scisR"><circle cx="-18" cy="10" r="14" fill="none" stroke="{ORANGE}" stroke-width="8"/>'
    f'<path d="M-6 2 L60 -40" stroke="#C9CED8" stroke-width="10" stroke-linecap="round"/><path d="M-6 2 L60 -40" stroke="{OUT}" stroke-width="3"/></g></g>'
    f'<text id="snip" x="330" y="640" font-family="Fredoka" font-weight="700" font-size="52" fill="#C2410C" transform="rotate(-10 330 640)">snip snip!</text>'
)

# S5 compare
s5 = svg(
    POLE + chair(340) +
    person("c5", 340, "c", ("down", "hold_up", "", ""), {"hair": "fresh", "eye": "happy", "mouth": "grin"}, seated=True) +
    f'<g id="thumb"><circle cx="{340 + 60*S + 36*S}" cy="{FEET - 346*S + (84-112)*S}" r="0"/></g>' +
    person("b5", 820, "b", ("hold_up", "down", phone_dev(36, -160, 0, img="assets/app_front.jpg"), ""), {"mouth": "smile"}, flip=False) +
    sparkle(200, 560, 26, "sp5a") + sparkle(560, 520, 18, "sp5b") + sparkle(250, 760, 14, "sp5c")
)

# S6a checkout
s6a = svg(
    POLE + door(790, light=False) +
    person("b6", 330, "b", (None, "tap", "", ""), {"mouth": "grin"}, body=False) +
    f'<rect x="90" y="1060" width="520" height="330" fill="#8B5A36" stroke="{OUT}" stroke-width="7"/>'
    f'<rect x="70" y="1030" width="560" height="44" rx="12" fill="#6E4527" stroke="{OUT}" stroke-width="7"/>'
    f'<text x="350" y="1250" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="64" fill="#FCE9C8">BARBER</text>'
    f'<rect x="470" y="940" width="70" height="96" rx="14" fill="#3A3F52" stroke="{OUT}" stroke-width="6"/><rect x="482" y="954" width="46" height="34" rx="6" fill="#9FE5D9"/>'
    f'<g id="nfc" opacity="0"><path d="M560 960 q14 22 0 44 M580 948 q24 34 0 68" fill="none" stroke="{TEAL}" stroke-width="7" stroke-linecap="round"/></g>' +
    person("c6", 720, "c", ("tap", "down", phone_dev(96, 6, 0, teal=True), ""), {"hair": "fresh", "mouth": "smile"})
)

# S6b walk out proud
s6b = svg(
    POLE + door(790) +
    f'<g id="walker">' + person("c7", 0, "c", ("swing_b", "swing_f", "", ""), {"hair": "fresh", "eye": "dot", "mouth": "grin"}).replace('<g id="c7">', '<g id="c7in">') + '</g>' +
    f'<g id="speed"><path d="M140 1000 h90 M110 1080 h110 M140 1160 h90" stroke="{OUT}" stroke-width="10" stroke-linecap="round"/></g>' +
    sparkle(300, 560, 26, "sp6a") + sparkle(720, 600, 20, "sp6b") + sparkle(620, 470, 14, "sp6c")
)


# ---------------------------------------------------------------- html
SCENES = [
    # id, start, dur, svg, number, title, sub
    ("s1", 0.0, 4.8, s1, "01", "Sambut pelanggan", "Buka GuntingLab, tunjuk pada pelanggan"),
    ("s2", 4.8, 5.6, s2, "02", "Selfie, terus nampak gaya", "77 gaya dijana pada muka sendiri"),
    ("s3", 10.4, 5.2, s3, "03", "Pilih gaya bersama", "Pelanggan tunjuk, barber setuju"),
    ("s4", 15.6, 4.4, s4, "04", "Gunting ikut rujukan", "Gaya pilihan sentiasa di skrin"),
    ("s5", 20.0, 5.6, s5, "05", "Banding &amp; puas hati", "Pusing 360°: depan, sisi, belakang"),
    ("s6", 25.6, 2.2, s6a, "06", "Bayar &amp; keluar yakin", "Pengalaman barber moden"),
    ("s7", 27.8, 2.2, s6b, "06", "Bayar &amp; keluar yakin", "Pengalaman barber moden"),
]

BUBBLES = {
    "s1": [("bb1", 60, 380, "Selamat datang!<br>Jom cari gaya sesuai.", "l"), ("bc1", 600, 470, "Wah, app apa tu?", "r")],
    "s2": [],
    "s3": [("bc3", 70, 420, "Yang ni, bang!", "l"), ("bb3", 590, 440, "OK! Pilihan mantap.", "r")],
    "s4": [],
    "s5": [("bc5", 60, 420, "Memang ini yang<br>saya nak!", "l")],
    "s6": [("bb6", 60, 420, "Terima kasih!<br>Datang lagi.", "l")],
    "s7": [("bc7", 520, 420, "Gaya baru,<br>yakin baru!", "r")],
}

sections = []
for sid, st, du, art, num, title, sub in SCENES:
    bub = "".join(f'<div class="bubble {side}" id="{bid}" style="left:{x}px;top:{y}px">{txt}</div>'
                  for bid, x, y, txt, side in BUBBLES[sid])
    extra = ""
    if sid == "s2":
        extra = '<div class="chip" id="scanChip" style="left:350px;top:1010px">Imbas muka…</div><div class="flash" id="flash2"></div>'
    if sid == "s6":
        extra = '<div class="chip ok" id="paid" style="left:400px;top:640px">✓ Dibayar</div>'
    sections.append(
        f'''      <section id="{sid}" class="clip scene" data-start="{st}" data-duration="{du}" data-track-index="1">
        {art}
        <div class="cap" id="{sid}cap"><span class="num">{num}</span><div><h2>{title}</h2><p>{sub}</p></div></div>
        {bub}{extra}
      </section>''')

PHONE_WINDOWS = [  # start, end, label
    (1.8, 4.8, "Dalam app · Skrin utama"),
    (6.4, 10.4, "Dalam app · Selfie → 77 gaya"),
    (12.0, 15.6, "Dalam app · Pilih gaya"),
    (21.6, 25.6, "Dalam app · Pandangan 360°"),
]
VIDEOS = [  # id, src, start, dur
    ("vHome", "assets/app_home.mp4", 1.8, 3.0),
    ("vSelfie", "assets/app_selfie.mp4", 6.4, 2.5),
    ("vGrid", "assets/app_grid.mp4", 8.9, 1.5),
    ("vPick", "assets/app_pick.mp4", 12.0, 3.6),
    ("vSpin", "assets/app_spin.mp4", 21.6, 4.0),
]
videos = "\n".join(f'          <video id="{i}" class="clip" data-start="{s}" data-duration="{d}" data-track-index="3" src="{src}" muted playsinline></video>'
                   for i, src, s, d in VIDEOS)
labels = "".join(f'<div class="applabel" id="lab{k}">{t}</div>' for k, (_, _, t) in enumerate(PHONE_WINDOWS))

AUDIO = [("music", "assets/music.wav", 0, 33.2, 4, 0.7)]
for k, (s0, _, _) in enumerate(PHONE_WINDOWS):
    AUDIO.append((f"sw{k}", "assets/swoosh.wav", s0, 0.5, 5, 0.35))
for k, t in enumerate([6.0, 13.3, 26.2]):
    AUDIO.append((f"ck{k}", "assets/click.wav", t, 0.08, 6, 0.7))
AUDIO.append(("swEnd", "assets/swoosh.wav", 30.0, 0.5, 5, 0.4))
audio = "\n".join(f'      <audio id="{i}" data-start="{s}" data-duration="{d}" data-track-index="{tr}" data-volume="{v}" src="{src}"></audio>'
                  for i, src, s, d, tr, v in AUDIO)

phone_js = "\n".join(
    f'      phoneIn({s0}); phoneOut({s1}); tl.fromTo("#lab{k}", {{opacity: 0, y: 20}}, {{opacity: 1, y: 0, duration: .3, ease: E}}, {s0 + .35}); tl.set("#lab{k}", {{opacity: 0}}, {s1 - .05});'
    for k, (s0, s1, _) in enumerate(PHONE_WINDOWS))

HTML = f'''<!doctype html>
<html lang="ms" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@700;800&display=block" rel="stylesheet" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: #E4EEF6; }}
      #root {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; font-family: 'Nunito', sans-serif; color: {OUT}; }}
      .clip {{ position: absolute; inset: 0; }}
      .stage {{ position: absolute; inset: 0; display: block; }}
      .layer {{ position: absolute; inset: 0; }}
      .cap {{ position: absolute; left: 60px; right: 60px; top: 190px; display: flex; gap: 26px; align-items: center;
        background: #fff; border: 7px solid {OUT}; border-radius: 40px; padding: 26px 34px; box-shadow: 0 12px 0 {OUT}; }}
      .cap .num {{ flex: none; width: 104px; height: 104px; border-radius: 52px; background: {ORANGE}; border: 6px solid {OUT};
        font: 700 52px/92px 'Fredoka', sans-serif; text-align: center; color: {OUT}; }}
      .cap h2 {{ font: 700 64px/1.05 'Fredoka', sans-serif; }}
      .cap p {{ font: 800 34px/1.25 'Nunito', sans-serif; color: #3B4256; margin-top: 6px; }}
      .bubble {{ position: absolute; background: #fff; border: 6px solid {OUT}; border-radius: 40px; padding: 22px 34px;
        font: 800 42px/1.2 'Nunito', sans-serif; text-align: center; box-shadow: 0 8px 0 rgba(31,34,48,.18); }}
      .bubble::after {{ content: ""; position: absolute; bottom: -34px; width: 40px; height: 40px; background: #fff;
        border-right: 6px solid {OUT}; border-bottom: 6px solid {OUT}; transform: skewX(30deg) rotate(45deg); }}
      .bubble.l::after {{ left: 120px; }}
      .bubble.r::after {{ right: 120px; }}
      .chip {{ position: absolute; background: #0F766E; color: #fff; border: 6px solid {OUT}; border-radius: 40px; padding: 12px 30px;
        font: 800 38px 'Nunito', sans-serif; }}
      .chip.ok {{ background: #fff; color: {OUT}; }}
      .flash {{ position: absolute; inset: 0; background: #fff; opacity: 0; }}
      #scrim {{ position: absolute; left: 0; right: 0; top: 480px; bottom: 0; background: rgba(20,22,34,.55); opacity: 0; }}
      #phoneWrap {{ position: absolute; inset: 0; perspective: 2000px; visibility: hidden; }}
      #phone {{ position: absolute; left: 310px; top: 560px; width: 460px; height: 1000px; border-radius: 66px; background: #14151C;
        padding: 14px; border: 7px solid {OUT}; box-shadow: 0 24px 0 rgba(0,0,0,.25), 0 0 0 12px rgba(255,255,255,.12); }}
      #screen {{ position: relative; width: 100%; height: 100%; border-radius: 52px; overflow: hidden; background: #0B0A14; }}
      #screen video {{ width: 100%; height: 100%; object-fit: cover; }}
      .applabel {{ position: absolute; left: 50%; top: 470px; transform: translateX(-50%); white-space: nowrap; opacity: 0;
        background: #0F766E; color: #fff; border: 6px solid {OUT}; border-radius: 40px; padding: 10px 30px; font: 800 34px 'Nunito', sans-serif; }}
      #match {{ position: absolute; left: 50%; top: 1380px; transform: translateX(-50%); white-space: nowrap; opacity: 0;
        background: #fff; border: 7px solid {OUT}; border-radius: 44px; padding: 14px 36px; font: 700 46px 'Fredoka', sans-serif; color: #0F766E; }}
      #endcard {{ background: radial-gradient(800px 800px at 50% 30%, rgba(124,58,237,.45), transparent 70%), #0F1020; color: #fff; text-align: center; }}
      #endcard img {{ position: absolute; left: 50%; top: 300px; width: 420px; height: 420px; margin-left: -210px; border-radius: 96px; border: 6px solid rgba(255,255,255,.2); }}
      #endcard h1 {{ position: absolute; left: 0; right: 0; top: 790px; font: 700 96px/1.05 'Fredoka', sans-serif; }}
      #endcard .t2 {{ position: absolute; left: 0; right: 0; top: 920px; font: 800 44px 'Nunito', sans-serif; color: #C4B5FD; }}
      #endcard .offer {{ position: absolute; left: 50%; top: 1030px; transform: translateX(-50%); white-space: nowrap; background: #22C55E; color: #0F1020;
        border-radius: 48px; padding: 18px 44px; font: 700 52px 'Fredoka', sans-serif; }}
      #endcard .url {{ position: absolute; left: 0; right: 0; top: 1170px; font: 800 44px 'Nunito', sans-serif; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="33.2" data-width="1080" data-height="1920">
      <section id="bg" class="clip" data-start="0" data-duration="30" data-track-index="0">{BG}</section>
{chr(10).join(sections)}
      <div id="overlay" class="layer">
        <div id="scrim"></div>
        <div id="phoneWrap">
          {labels}
          <div id="phone"><div id="screen">
{videos}
          </div></div>
          <div id="match">✓ Sama macam pilihan!</div>
        </div>
      </div>
      <section id="endcard" class="clip" data-start="30" data-duration="3.2" data-track-index="1">
        <img id="logo" src="assets/logo.png" alt="GuntingLab logo" />
        <h1 id="e1">Barbershop moden<br>bermula di sini</h1>
        <div class="offer" id="e3">Cuba PERCUMA 14 hari</div>
        <div class="url" id="e4">guntinglab.my · WhatsApp 012-919 0025</div>
      </section>
{audio}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      const E = "power3.out", POP = "back.out(2)", B = 0.4;
      const pop = (sel, t) => tl.fromTo(sel, {{ opacity: 0, scale: .6 }}, {{ opacity: 1, scale: 1, duration: .4, ease: POP, transformOrigin: "50% 100%" }}, t);
      const capIn = (sid, t) => tl.fromTo(`#${{sid}}cap`, {{ y: -60, opacity: 0 }}, {{ y: 0, opacity: 1, duration: .45, ease: POP }}, t);
      const rot = (sel, from, to, t, d, rep = 0, ease = "sine.inOut") =>
        tl.fromTo(sel, {{ rotation: from, svgOrigin: "0 0" }}, {{ rotation: to, svgOrigin: "0 0", duration: d, ease, yoyo: rep > 0, repeat: rep }}, t);
      const say = (id, t) => {{ tl.set(`#${{id}}_smile, #${{id}}_grin, #${{id}}_o`, {{ opacity: 0 }}, t); }};

      /* barber pole stripes run the whole time */
      tl.fromTo("#poleStripes", {{ y: -120 }}, {{ y: 0, duration: 1.2, ease: "none", repeat: 24 }}, 0);

      /* S1 0–4.8 arrival */
      capIn("s1", 0.05);
      tl.fromTo("#c1", {{ x: 420 }}, {{ x: 0, duration: 1.1, ease: "power2.out" }}, 0);
      tl.fromTo("#c1", {{ y: 0 }}, {{ y: -16, duration: .18, ease: "sine.inOut", yoyo: true, repeat: 5 }}, 0);
      rot("#b1_la", -10, 8, 0, .3, 5);
      rot("#b1_ra", 40, 0, 0.9, .45, 0, POP);
      rot("#c1_ra", 0, 0, 0, .1);
      tl.fromTo("#c1_ra", {{ opacity: 0 }}, {{ opacity: 1, duration: .01 }}, 1.0);
      rot("#c1_ra", -10, 12, 1.0, .25, 3);
      pop("#bb1", 0.35); pop("#bc1", 1.05);
      say("b1", 0.9); tl.set("#b1_grin", {{ opacity: 1 }}, 0.9);
      say("c1", 1.25); tl.set("#c1_o", {{ opacity: 1 }}, 1.25);

      /* S2 4.8–10.4 selfie */
      capIn("s2", 4.85);
      rot("#c2_ra", 50, 0, 4.8, .6, 0, POP);
      tl.fromTo("#scan", {{ opacity: 0, scale: 1.2, transformOrigin: "50% 50%" }}, {{ opacity: 1, scale: 1, duration: .4, ease: E }}, 5.3);
      pop("#scanChip", 5.4);
      tl.fromTo("#flash2", {{ opacity: 0 }}, {{ opacity: .9, duration: .06 }}, 6.0); tl.to("#flash2", {{ opacity: 0, duration: .3 }}, 6.06);
      tl.fromTo(["#sp2a", "#sp2b"], {{ scale: 0, transformOrigin: "50% 50%" }}, {{ scale: 1, duration: .35, ease: POP, stagger: .1 }}, 5.9);

      /* S3 10.4–15.6 pick */
      capIn("s3", 10.45);
      rot("#c3_ra", 30, 0, 10.4, .5, 0, POP);
      pop("#bc3", 10.6);
      tl.fromTo("#look3", {{ opacity: 0 }}, {{ opacity: 1, duration: .3 }}, 10.9);
      tl.fromTo("#b3_head", {{ rotation: 0, svgOrigin: "0 40" }}, {{ rotation: -8, svgOrigin: "0 40", duration: .3, ease: "sine.inOut", yoyo: true, repeat: 1 }}, 10.9);
      rot("#b3_ra", 30, 0, 11.3, .4, 0, POP);
      pop("#bb3", 11.35);

      /* S4 15.6–20 cut */
      capIn("s4", 15.65);
      rot("#b4_ra", -6, 6, 15.6, .2, 21);
      tl.fromTo("#scis", {{ rotation: -8, transformOrigin: "0% 50%" }}, {{ rotation: 8, duration: .2, ease: "sine.inOut", yoyo: true, repeat: 21 }}, 15.6);
      tl.fromTo("#scisR", {{ rotation: 0, svgOrigin: "-6 2" }}, {{ rotation: -18, svgOrigin: "-6 2", duration: .1, yoyo: true, repeat: 43 }}, 15.6);
      tl.fromTo(".bit", {{ y: -60, opacity: 0 }}, {{ y: 120, opacity: 1, duration: 1.2, ease: "power1.in", stagger: {{ each: .25, repeat: 2 }} }}, 15.8);
      tl.fromTo("#snip", {{ opacity: 0, scale: .6, transformOrigin: "50% 50%" }}, {{ opacity: 1, scale: 1, duration: .35, ease: POP }}, 16.0);
      tl.fromTo("#refPhone", {{ scale: 1, transformOrigin: "50% 50%" }}, {{ scale: 1.12, duration: .4, ease: "sine.inOut", yoyo: true, repeat: 1 }}, 17.6);
      tl.fromTo("#look4", {{ strokeDashoffset: 200 }}, {{ strokeDashoffset: 0, duration: 1.2, ease: "none", repeat: 2 }}, 16.2);

      /* S5 20–25.6 compare */
      capIn("s5", 20.05);
      rot("#b5_la", -30, 0, 20.0, .5, 0, POP);
      rot("#c5_ra", 20, 0, 20.3, .45, 0, POP);
      pop("#bc5", 20.5);
      tl.fromTo(["#sp5a", "#sp5b", "#sp5c"], {{ scale: 0, transformOrigin: "50% 50%" }}, {{ scale: 1, duration: .35, ease: POP, stagger: .12 }}, 20.6);
      tl.fromTo("#match", {{ opacity: 0, y: 40 }}, {{ opacity: 1, y: 0, duration: .45, ease: POP }}, 23.2);
      tl.set("#match", {{ opacity: 0 }}, 25.55);

      /* S6 25.6–27.8 pay */
      capIn("s6", 25.65);
      rot("#c6_la", -20, 0, 25.6, .5, 0, POP);
      tl.fromTo("#nfc", {{ opacity: 0 }}, {{ opacity: 1, duration: .15, yoyo: true, repeat: 3 }}, 26.1);
      pop("#bb6", 25.95);
      pop("#paid", 26.3);

      /* S7 27.8–30 walk out */
      tl.set("#s7cap", {{ opacity: 1 }}, 27.8);
      tl.fromTo("#walker", {{ x: 360 }}, {{ x: 560, duration: 2.2, ease: "none" }}, 27.8);
      tl.fromTo("#c7in", {{ y: 0 }}, {{ y: -18, duration: .2, ease: "sine.inOut", yoyo: true, repeat: 10 }}, 27.8);
      rot("#c7_la", -18, 18, 27.8, .4, 5);
      rot("#c7_ra", 18, -18, 27.8, .4, 5);
      pop("#bc7", 28.0);
      tl.fromTo(["#sp6a", "#sp6b", "#sp6c"], {{ scale: 0, transformOrigin: "50% 50%" }}, {{ scale: 1, duration: .35, ease: POP, stagger: .12 }}, 28.2);

      /* phone overlays with real app footage */
      const phoneIn = (t) => {{
        tl.set("#phoneWrap", {{ visibility: "visible" }}, t);
        tl.to(".bubble", {{ opacity: 0, duration: .2 }}, t);
        tl.fromTo("#scrim", {{ opacity: 0 }}, {{ opacity: 1, duration: .3 }}, t);
        tl.fromTo("#phone", {{ y: 900, rotation: 8, scale: .8 }}, {{ y: 0, rotation: 0, scale: 1, duration: .55, ease: "back.out(1.3)" }}, t);
      }};
      const phoneOut = (t) => {{
        tl.to("#phone", {{ y: 1000, rotation: -6, duration: .35, ease: "power2.in" }}, t - .35);
        tl.to("#scrim", {{ opacity: 0, duration: .3 }}, t - .3);
        tl.set("#phoneWrap", {{ visibility: "hidden" }}, t);
      }};
{phone_js}

      /* end card 30–33.2 */
      tl.fromTo("#logo", {{ opacity: 0, scale: .6 }}, {{ opacity: 1, scale: 1, duration: .5, ease: POP }}, 30.0);
      tl.fromTo("#e1", {{ opacity: 0, y: 40 }}, {{ opacity: 1, y: 0, duration: .4, ease: E }}, 30.25);
      tl.fromTo("#e3", {{ opacity: 0, scale: .7 }}, {{ opacity: 1, scale: 1, duration: .45, ease: POP }}, 30.6);
      tl.fromTo("#e4", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: .4, ease: E }}, 30.9);
      tl.to("#e3", {{ scale: 1.05, duration: B, ease: "sine.inOut", yoyo: true, repeat: 3 }}, 31.2);

      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
'''
Path(__file__).with_name("index.html").write_text(HTML, encoding="utf-8")
print("ok", len(HTML))
