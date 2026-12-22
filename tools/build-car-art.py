#!/usr/bin/env python3
"""Generates the car artwork of Turbo Loop Legends: body sprites and garage previews.

    python3 tools/build-car-art.py public/cars

writes <car>-body.svg and <car>-preview.svg. The game loads <car>-body.png: render each
body SVG at 640x300 with a transparent background (any SVG rasteriser with filter
support, e.g. a headless Chromium screenshot) after changing the artwork.

All lighting is baked into the sprites, so the look costs nothing at run time. The
canvas is 320x150 units; wheel centres sit at x=80/240, y=119, which at bodyScale 0.28
matches the physics wheel offsets (1 m, 0.55 m) at 45 px per metre.
"""
import math, sys, pathlib

W, H = 320, 150
WX = (80.0, 240.0)
WY = 119.0
UNIT_PX = 0.56  # screen px per art unit at bodyScale 0.28 on a 640 px sprite

def hexc(c): return "#%06x" % c
def mix(c, t, f):
    r, g, b = (c >> 16) & 255, (c >> 8) & 255, c & 255
    tr, tg, tb = (t >> 16) & 255, (t >> 8) & 255, t & 255
    return "#%02x%02x%02x" % (round(r + (tr - r) * f), round(g + (tg - g) * f), round(b + (tb - b) * f))
def light(c, f): return mix(c, 0xffffff, f)
def dark(c, f): return mix(c, 0x05070c, f)

CARS = {
  # Long-tail GT with a floating wing and a gold comet swept into the intake.
  "comet": dict(color=0xe5262b, accent=0xffd166, wheel=21, sill=126, spokes=5,
    top="L 8 96 L 16 76 L 76 67 Q 114 40 139 40 L 162 40 Q 179 40 226 70 L 281 81 Q 305 86 313 107 L 309 121 L 286 126",
    glass="M 94 66 Q 117 45 140 45 L 160 45 Q 176 45 209 69 Z", pillars=[(134,45,120,69)],
    seam="M 126 72 L 142 114 L 191 114 L 205 74", handle=(132,77),
    head="M 277 86 L 296 92 L 305 102 L 290 98 Z", tail="M 15 84 L 42 80 L 36 88 L 12 92 Z",
    under='<path d="M20 79L13 57H21L32 76M44 76L38 56H43L53 74"/><path d="M3 48L61 52L53 60H7Z"/><path d="M4 48L60 52L8 54Z" fill="{accent}"/><path d="M277 120L318 117L314 125H275Z"/>',
    extras='<path d="M106 84L155 97L139 114Z M283 103L311 108L304 115H288Z"/><path d="M110 80L165 92L211 79L177 104L126 93L157 94Z" fill="{accent}"/><path d="M128 114L192 107L182 115Z" fill="{accent}"/><path d="M167 84L171 92L182 92L173 98L174 108L166 102L155 106L161 97L156 89L165 92Z" fill="white"/>'),
  # Desert jumper: exposed triangulated cage, coil-over and high nose.
  "lynx": dict(color=0x148bec, accent=0x92faff, wheel=24, sill=108, spokes=6,
    top="L 11 79 L 32 66 L 103 64 L 119 37 L 176 37 L 219 62 L 283 68 L 310 80 L 303 98 L 282 108",
    glass="M 114 63 L 124 42 L 173 42 L 204 62 Z", pillars=[(146,42,135,63)],
    seam="M 137 68 L 144 100 H 181 L 202 67", handle=(145,70),
    head="M 279 73 L 304 81 L 301 88 L 287 85 Z", tail="M 15 80 L 29 73 L 25 82 L 15 86 Z",
    under='<path d="M22 76L55 35H119L82 66L55 35L111 67M122 96L143 119H176L201 94M269 102L300 105L315 86" fill="none" stroke="#101d32" stroke-width="7"/><path d="M27 71L56 35H115M134 108L144 117H174L187 106" stroke="{accent}" fill="none" stroke-width="2"/><path d="M56 39L44 68" stroke="#162239" stroke-width="6"/><path d="M56 39L44 68" stroke="#ff8140" stroke-width="11" stroke-dasharray="3 2"/><path d="M113 38L124 28H177L187 40Z"/><path d="M129 33H176" stroke="#fffbd4" stroke-width="6" stroke-dasharray="9 3"/>',
    extras='<path d="M23 68L151 84L213 65L180 102H132Z"/><path d="M89 68L159 88L212 67L171 97Z" fill="{accent}"/><path d="M136 97L151 79H162L147 97Z M153 97L168 79H179L164 97Z" fill="#ff7633"/>'),
  # Armoured expedition wagon with chamfered armour and a roof carrier.
  "titan": dict(color=0x7741ee, accent=0xf6baff, wheel=21, sill=124, spokes=8,
    top="L 8 68 L 25 32 L 40 26 L 181 26 L 195 31 L 226 63 L 296 68 L 311 81 L 311 115 L 295 124",
    glass="M 29 61 L 39 34 L 181 34 L 211 61 Z", pillars=[(83,34,76,61),(142,34,142,61)],
    seam="M 85 64 V 112 M 142 64 V 116 M 202 65 V 110", handle=(151,69),
    head="M 286 72 L 305 78 L 306 94 L 286 90 Z", tail="M 15 64 L 23 58 L 22 89 L 13 90 Z",
    under='<rect x="45" y="14" width="122" height="16" rx="6"/><path d="M52 19H160" stroke="{accent}" stroke-width="3" stroke-dasharray="22.5 6"/><path d="M1 47H19V99H1Z M285 97H318V119L307 127H281Z"/><path d="M5 51V93M314 101V116L306 122H288" fill="none" stroke="#91a4bc" stroke-width="4"/>',
    extras='<path d="M7 67H111L134 81H189L215 66H286L224 74L192 115H127L104 75Z" fill="#291652"/><path d="M120 78L141 84H182L201 78L183 108H140Z" fill="#955afa"/><path d="M132 84L160 94L189 84L181 95L160 104L140 95Z" fill="{accent}"/><path d="M29 70H91" stroke="#d9cbff" stroke-width="4" stroke-dasharray="8 5.5"/>'),
  # Bubble micro racer with a lightning flash and electric battery cells.
  "spark": dict(color=0xffbe08, accent=0x60faff, wheel=19, sill=126, spokes=3,
    top="L 33 100 Q 34 32 106 31 L 145 31 Q 187 32 215 72 Q 287 76 288 108 L 285 123 L 277 126",
    glass="M 60 69 Q 70 38 109 38 L 144 38 Q 177 38 202 72 Z", pillars=[(112,38,102,71)],
    seam="M 113 75 L 126 117 H 188 Q 194 109 198 76", handle=(122,80),
    head="M 268 87 Q 280 90 282 100 Q 277 99 274 94 Z", tail="M 40 78 L 49 72 L 44 93 L 37 96 Z",
    under='<path d="M46 60L30 37L86 38L78 48H51L56 54Z"/><path d="M34 40H78" stroke="{accent}" stroke-width="4"/><path d="M110 32Q114 13 150 26L158 35Z"/><path d="M121 27H144" stroke="{accent}" stroke-width="3"/>',
    extras='<path d="M78 73Q151 99 237 76L199 118H119Z"/><path d="M127 110L134 96M137 110L142 101M182 110L189 96" stroke="{accent}" stroke-width="6"/><path d="M164 76L143 99H158L151 116L186 88H168L180 76Z" stroke="#171320" stroke-width="3" fill="{accent}"/>'),
  # Track special: forward canopy, dorsal air scoop and deep gills.
  "gecko": dict(color=0x12ca73, accent=0xceff44, wheel=22, sill=127, spokes=7,
    top="L 7 89 L 23 74 L 94 62 L 130 45 L 179 45 Q 210 48 246 72 L 304 91 L 314 109 L 312 123 L 296 127",
    glass="M 124 66 L 150 50 L 179 50 Q 200 50 224 69 Z", pillars=[(164,50,148,67)],
    seam="M 154 74 L 178 111 L 203 77", handle=(175,76),
    head="M 281 90 L 300 96 L 306 103 L 294 100 Z", tail="M 11 89 L 35 79 L 28 88 L 11 94 Z",
    under='<path d="M10 86L4 36L13 42L23 76M39 79L42 46L52 44L57 71M88 68L112 32H149L143 49Z"/><path d="M3 33L64 39L58 49L4 45Z"/><path d="M6 36L56 41M110 39H143" stroke="{accent}" stroke-width="4"/><path d="M281 119L317 114L315 128H278Z"/>',
    extras='<path d="M80 69L145 72L176 111L222 75L192 122H119Z"/><path d="M108 74L132 78L152 111L130 102Z" fill="#086355"/><path d="M119 78L131 97M131 78L145 104M144 79L160 107" stroke="{accent}" stroke-width="5"/><path d="M122 118L177 111L207 85L189 118Z M276 109L314 105L283 114Z" fill="{accent}"/>'),
  # Cab-forward monster truck, twin stacks and exposed ladder chassis.
  "mammoth": dict(color=0xff6815, accent=0xffe458, wheel=27, sill=97, spokes=4,
    top="L 10 54 L 112 55 L 121 22 L 137 15 L 214 15 L 242 51 L 294 54 L 310 69 L 308 93 L 297 97",
    glass="M 130 52 L 137 24 L 209 24 L 230 52 Z", pillars=[(168,24,166,52)],
    seam="M 133 56 V 92 M 198 56 V 91", handle=(143,60),
    head="M 285 59 L 300 65 L 301 77 L 286 74 Z", tail="M 14 58 L 22 58 L 22 78 L 15 77 Z",
    under='<path d="M35 58V39H88V58M111 86L143 128H177L210 86" stroke="#172131" stroke-width="12" fill="none"/><path d="M124 99L145 126H175L196 99M131 98L174 125M189 98L146 125" stroke="#ffab32" stroke-width="5" fill="none"/><path d="M76 58V25L65 20M102 59V14L92 9" stroke="#293142" stroke-width="14" fill="none"/><path d="M74 55V26L65 22M100 55V15L92 11" stroke="#dae8ff" stroke-width="5" fill="none"/><path d="M300 82H313V55M292 97H316" stroke="#263045" stroke-width="8" fill="none"/><path d="M147 13H212" stroke="#161729" stroke-width="12"/><path d="M149 12H210" stroke="#fffbc0" stroke-width="6" stroke-dasharray="9 4"/>',
    extras='<path d="M13 58H105L146 82L215 57H283L215 66L188 93H133L102 65H15Z"/><path d="M121 60L145 87H157L134 60M151 70L167 88H179L164 70M179 63L191 78L201 69L196 63Z" fill="{accent}"/>'),
}

def wheel_units(car): return car["wheel"] / UNIT_PX

def body_path(car):
    r = wheel_units(car); R = r + 5; sill = car["sill"]
    a = math.sqrt(max(1.0, R * R - (sill - WY) ** 2))
    large_arc = int(sill > WY)
    start = car["top"].split()[1:3]
    rear_x = float(start[0]) + 2
    d = f"M {rear_x:.1f} {sill} {car['top']} "
    d += f"L {WX[1] + a:.5f} {sill} A {R:.5f} {R:.5f} 0 {large_arc} 0 {WX[1] - a:.5f} {sill} "
    d += f"L {WX[0] + a:.5f} {sill} A {R:.5f} {R:.5f} 0 {large_arc} 0 {WX[0] - a:.5f} {sill} Z"
    return d, R

def body_group(cid, car, uid):
    c = car["color"]; accent = hexc(car["accent"]); d, R = body_path(car); sill = car["sill"]
    top_y = min(float(v) for v in car["glass"].replace("M", " ").replace("L", " ").replace("Q", " ").replace("Z", " ").split()[1::2]) - 8
    shoulder = max(y2 for _, _, _, y2 in car["pillars"]) + 5
    # Keep the metallic horizon below the glazing, even on the high truck cab.
    belt = (shoulder - top_y) / (sill - top_y)
    defs = f'''
    <linearGradient id="{uid}paint" x1="0" y1="{top_y}" x2="0" y2="{sill}" gradientUnits="userSpaceOnUse">
      <stop stop-color="{light(c, .66)}"/><stop offset=".19" stop-color="{hexc(c)}"/>
      <stop offset="{belt-.09}" stop-color="{light(c, .14)}"/><stop offset="{belt}" stop-color="{light(c, .59)}"/>
      <stop offset="{belt+.06}" stop-color="{hexc(c)}"/><stop offset=".78" stop-color="{dark(c, .34)}"/>
      <stop offset=".89" stop-color="{hexc(c)}"/><stop offset="1" stop-color="{dark(c, .66)}"/>
    </linearGradient>
    <linearGradient id="{uid}trim" x2="0" y2="1">
      <stop stop-color="#576782"/><stop offset=".32" stop-color="#21304a"/>
      <stop offset=".76" stop-color="#091124"/><stop offset="1" stop-color="#394865"/>
    </linearGradient>
    <linearGradient id="{uid}foil" x2=".22" y2="1">
      <stop stop-color="{light(car['accent'], .78)}"/><stop offset=".44" stop-color="{accent}"/>
      <stop offset=".48" stop-color="{dark(car['accent'], .22)}"/><stop offset="1" stop-color="{accent}"/>
    </linearGradient>
    <linearGradient id="{uid}lens" x2="0" y2="1">
      <stop stop-color="#8aeaff"/><stop offset=".45" stop-color="white"/><stop offset=".65" stop-color="white"/><stop offset="1" stop-color="#44b6ff"/>
    </linearGradient>
    <linearGradient id="{uid}brake" x2="0" y2="1">
      <stop stop-color="#ff4270"/><stop offset=".35" stop-color="#fff6af"/><stop offset=".48" stop-color="#ff4426"/><stop offset="1" stop-color="#a40032"/>
    </linearGradient>
    <radialGradient id="{uid}flare" cx=".44" cy=".1" r=".5">
      <stop stop-color="white" stop-opacity=".88"/><stop offset=".5" stop-color="{light(c,.35)}"/><stop offset="1" stop-color="{dark(c,.55)}"/>
    </radialGradient>
    <linearGradient id="{uid}curve">
      <stop stop-color="#070627" stop-opacity=".52"/><stop offset=".11" stop-color="#fff" stop-opacity=".14"/>
      <stop offset=".34" stop-color="#060923" stop-opacity=".18"/><stop offset=".63" stop-color="#fff" stop-opacity=".06"/>
      <stop offset=".86" stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#0d082a" stop-opacity=".5"/>
    </linearGradient>
    <linearGradient id="{uid}sky" x1="0" y1="{top_y}" x2="0" y2="{shoulder}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".7" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="{uid}floor" x1="0" y1="{shoulder + 6}" x2="0" y2="{sill}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#05070c" stop-opacity=".22"/><stop offset=".5" stop-color="#05070c" stop-opacity=".06"/><stop offset="1" stop-color="{light(c, .3)}" stop-opacity=".22"/>
    </linearGradient>
    <linearGradient id="{uid}glass" x2="0" y2="1">
      <stop stop-color="#183357"/><stop offset=".15" stop-color="#5093bb"/><stop offset=".54" stop-color="#1e587e"/>
      <stop offset=".57" stop-color="#102445"/><stop offset=".91" stop-color="#060f21"/><stop offset="1" stop-color="#33618e"/>
    </linearGradient>
    <linearGradient id="{uid}rim" x1="0" y1="{top_y - 6}" x2="0" y2="{shoulder}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="{uid}ao"><stop offset=".62" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <filter id="{uid}soft" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="{uid}softer" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="4"/></filter>
    <clipPath id="{uid}body"><path d="{d}"/></clipPath>
    <clipPath id="{uid}win"><path d="{car['glass']}"/></clipPath>
    <clipPath id="{uid}well"><rect x="0" y="0" width="{W + 20}" height="{sill + 1}"/></clipPath>'''
    hx, hy = car["handle"]
    pillars = "".join(f'<path d="M {x1} {y1} L {x2} {y2}" stroke="#0a0d13" stroke-width="6"/>' for x1, y1, x2, y2 in car["pillars"])
    # Rear outlets follow the lower bumper, clear of the rotating wheels.
    pipe_x = 15
    pipe_y = sill - (12 if cid == "mammoth" else 16)
    pipe_width = {"gecko": 11, "mammoth": 8, "lynx": 12}.get(cid, 15)
    outlets = "".join(f'''<g transform="translate({pipe_x} {pipe_y + offset})">
      <rect width="{pipe_width}" height="5" rx="2.5" fill="#080e1c" stroke="#90a5be"/>
      <path d="M2 2H{pipe_width-2}" stroke="{accent}" stroke-width="1.4"/>
    </g>''' for offset in ([0] if cid == "mammoth" else [0, 7]))
    if cid == "spark":
        outlets = '<path d="M37 103V113" stroke="#111d34" stroke-width="3" stroke-linecap="round"/>'
    arches = "".join(f'''<g transform="translate({x} {WY})" fill="none">
      <circle r="{R+4}" stroke="url(#{uid}flare)" stroke-width="8"/>
      <circle r="{R+1}" stroke="#10182c" stroke-width="6"/>
      <circle r="{R+4}" stroke="{accent}" stroke-width="1.6"/>
      <circle r="{R+6.5}" stroke="#fff" stroke-opacity=".66" stroke-width="1.2" stroke-dasharray="48 400" transform="rotate(-120)"/>
    </g>''' for x in WX)
    extras = car["extras"].format(accent=f"url(#{uid}foil)")
    g = f'''
    <g clip-path="url(#{uid}well)"><circle cx="{WX[0]}" cy="{WY}" r="{R - 0.5:.1f}" fill="#07090d"/><circle cx="{WX[1]}" cy="{WY}" r="{R - 0.5:.1f}" fill="#07090d"/></g>
    <g fill="url(#{uid}trim)" stroke-linejoin="round">{car["under"].format(accent=accent)}</g>
    <path d="{d}" fill="url(#{uid}paint)"/>
    <g clip-path="url(#{uid}body)">
      <rect x="0" y="{top_y - 10}" width="{W + 20}" height="{shoulder - top_y + 10}" fill="url(#{uid}sky)"/>
      <path d="M -10 {shoulder + 7} Q {W / 2} {shoulder - 3} {W + 20} {shoulder + 9} L {W + 20} {sill + 4} L -10 {sill + 4} Z" fill="url(#{uid}floor)"/>
      <path d="M 20 {shoulder + 1.5} Q {W / 2} {shoulder - 7} {W - 16} {shoulder + 3}" stroke="#fff" stroke-width="5" fill="none" opacity=".75" filter="url(#{uid}soft)"/>
      <path d="M 40 {shoulder + 4.5} Q {W / 2} {shoulder - 3} {W - 40} {shoulder + 6}" stroke="#fff" stroke-width="1.3" fill="none" opacity=".85"/>
      <ellipse cx="{W * 0.72}" cy="{shoulder - 12}" rx="46" ry="5" fill="#fff" opacity=".4" filter="url(#{uid}softer)"/>
      <circle cx="{WX[0]}" cy="{WY}" r="{R + 15:.1f}" fill="url(#{uid}ao)"/><circle cx="{WX[1]}" cy="{WY}" r="{R + 15:.1f}" fill="url(#{uid}ao)"/>
      <rect x="0" y="{sill - 9}" width="{W + 20}" height="12" fill="#0d1016"/>
      <rect x="0" y="{sill - 9.6}" width="{W + 20}" height="1.4" fill="#fff" opacity=".28"/>
      <path d="M0 {shoulder} Q157 {shoulder+17} 320 {shoulder-4} L320 {sill} H0Z" fill="#160e36" opacity=".14"/>
      <path d="{car['seam']}" stroke="#05070c" stroke-width="1.5" fill="none" opacity=".5"/>
      <path d="{car['seam']}" stroke="#fff" stroke-width=".7" fill="none" opacity=".22" transform="translate(1.2 0)"/>
      <rect x="{hx}" y="{hy}" width="13" height="3.6" rx="1.8" fill="#0a0d13" opacity=".8"/><rect x="{hx}" y="{hy}" width="13" height="1.2" rx=".6" fill="#fff" opacity=".5"/>
      <g fill="url(#{uid}trim)" stroke-linejoin="round">{extras}</g>
      <rect width="320" height="{sill}" fill="url(#{uid}curve)"/>
      <path d="M118 {sill-6} H202 L187 {sill-3} H135Z" fill="{accent}"/>
      {outlets}
      {arches}
      <path d="{car['tail']}" fill="url(#{uid}brake)" stroke="#55112c" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="{car['head']}" fill="url(#{uid}lens)" stroke="#10203a" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="{car['head']}" fill="#e3fbff" opacity=".48" filter="url(#{uid}soft)"/>
    </g>
    <path d="{car['glass']}" fill="url(#{uid}glass)" stroke="#081220" stroke-width="3.5" stroke-linejoin="round"/>
    <g clip-path="url(#{uid}win)">
      <path d="M112 10H140L91 80H63Z M176 10H193L144 80H127Z M199 10H204L155 80H150Z" fill="#beefff" opacity=".29"/>
      <path d="{car['glass']}" stroke="#a9edff" stroke-width="3" fill="none" opacity=".62"/>
      <path d="M0 {shoulder-14} Q175 {shoulder-7} 232 {shoulder-21} V80 H0Z" fill="#4a91e7" opacity=".23"/>
      {pillars}
    </g>
    <path d="{d}" fill="none" stroke="url(#{uid}rim)" stroke-width="6" stroke-linejoin="round" clip-path="url(#{uid}body)"/>
    <path d="{d}" fill="none" stroke="{dark(c, .79)}" stroke-width="2.4" stroke-linejoin="round"/>'''
    return defs, g

def wheel_svg(cx, cy, r, car, uid):
    accent = hexc(car["accent"])
    count = car["spokes"]
    offroad = car["wheel"] >= 24
    blocks = 20 if offroad else 36
    tread = "".join(f'<path transform="rotate({i*360/blocks:g})" d="M-4 -49L2 -50L5 -42L0 -40Z" fill="#333f52" stroke="#0a101b" stroke-width="1.3"/>' for i in range(blocks))
    spokes = "".join(f'''<g transform="rotate({i*360/count:.2f})">
      <path d="M-6 -6L-4 -29L7 -31L2 -9Z" fill="url(#{uid}alloy)" stroke="#142137"/>
      <path d="M-3 -12L-1 -27L3 -28Z" fill="#35425c"/>
      <circle cy="-7" r="1.4" fill="white"/>
    </g>''' for i in range(count))
    return f'''<g transform="translate({cx} {cy}) scale({r/50:.5f})">
      <circle r="{46 if offroad else 49}" fill="#080c16"/>{tread}
      <circle r="43" fill="url(#{uid}tire)" stroke="#080b11" stroke-width="2"/>
      <circle r="39" fill="none" stroke="{accent}" stroke-width="2" stroke-dasharray="27 6 4 85.52"/>
      <g transform="scale({.87 if offroad else 1})">
        <circle r="33" fill="#0c1322" stroke="url(#{uid}alloy)" stroke-width="3"/>
        <circle r="23" fill="#333c50" stroke="#8892a5" stroke-width="4"/>
        <circle r="20" fill="none" stroke="#111826" stroke-width="3" stroke-dasharray="3 4"/>
        <path d="M14 -18Q32 -6 23 11L15 7L9 -12Z" fill="{accent}"/>
        {spokes}
        <circle r="30" fill="none" stroke="{accent}" stroke-width="2"/>
        <circle r="10" fill="#111827" stroke="url(#{uid}alloy)" stroke-width="2"/>
        <circle r="5" fill="{accent}"/>
      </g>
      <path d="M-42 -10Q-35 -41 0 -43" stroke="white" stroke-width="2" opacity=".52" fill="none"/>
    </g>'''

WHEEL_DEFS = '''<radialGradient id="{uid}tire"><stop offset=".7" stop-color="#1b1f26"/><stop offset=".9" stop-color="#2d333c"/><stop offset="1" stop-color="#101318"/></radialGradient>
    <linearGradient id="{uid}alloy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#b9c3cd"/><stop offset="1" stop-color="#6c7682"/></linearGradient>'''

def body_svg(cid, car):
    defs, g = body_group(cid, car, "")
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">\n  <defs>{defs}\n  </defs>{g}\n</svg>\n'

def preview_svg(cid, car):
    uid = cid[:2]
    defs, g = body_group(cid, car, uid)
    r = wheel_units(car); ground = WY + r
    wheels = wheel_svg(WX[0], WY, r, car, uid) + wheel_svg(WX[1], WY, r, car, uid)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 {W + 12} {ground + 14:.0f}">
  <defs>{defs}
    {WHEEL_DEFS.format(uid=uid)}
    <radialGradient id="{uid}shadow"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="{W / 2}" cy="{ground + 2:.1f}" rx="{W * .47}" ry="9" fill="url(#{uid}shadow)"/>{g}
  {wheels}
</svg>
'''

if __name__ == "__main__":
    out = pathlib.Path(sys.argv[1])
    for cid, car in CARS.items():
        (out / f"{cid}-body.svg").write_text(body_svg(cid, car))
        (out / f"{cid}-preview.svg").write_text(preview_svg(cid, car))
    print("written", len(CARS) * 2)
