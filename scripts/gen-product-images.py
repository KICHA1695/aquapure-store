"""Generates clean studio-style product illustrations (one per catalogue product) into assets/products/<id>.png
and rewrites constants/productImages.ts. Run:  python3 scripts/gen-product-images.py   (needs Pillow)
These are vector-style renders, not photos: swap in real photos via Cloudinary (EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME) any time."""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "products")
os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(ROOT, "constants", "catalog.generated.ts"), encoding="utf-8").read()
i = src.index("export const catalog: CatalogProduct[] = ") + len("export const catalog: CatalogProduct[] = ")
CATALOG = json.JSONDecoder().raw_decode(src[i:])[0]

W = 600; K = 2  # draw at 2x then downscale
def T(v): return int(round(v * K))
FONTS = ["/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
def font(sz):
    for f in FONTS:
        if os.path.exists(f): return ImageFont.truetype(f, T(sz))
    return ImageFont.load_default()

def mix(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
def shade(c, t): return mix(c, (0, 0, 0), t) if t > 0 else mix(c, (255, 255, 255), -t)
WHITE = (246, 248, 250); STEEL = (176, 184, 194); BLACK = (38, 42, 48); BLUE = (30, 136, 229); CYAN = (77, 208, 225)
COPPER = (196, 122, 76); BRASS = (201, 163, 74); NAVY = (24, 60, 110); TEAL = (8, 127, 140); RED = (229, 57, 53)

class C:
    def __init__(s): s.im = Image.new("RGB", (W * K, W * K)); s.d = ImageDraw.Draw(s.im); s.bg()
    def bg(s):
        for y in range(W * K):
            t = y / (W * K); s.d.line([(0, y), (W * K, y)], fill=mix((238, 246, 250), (214, 228, 236), t))
        # floor shadow
        sh = Image.new("L", (W * K, W * K), 0); ImageDraw.Draw(sh).ellipse([T(110), T(500), T(490), T(560)], fill=110)
        sh = sh.filter(ImageFilter.GaussianBlur(T(14))); s.im.paste((90, 110, 125), mask=sh); s.d = ImageDraw.Draw(s.im)
    def rr(s, b, r, fill, outline=None, w=0): s.d.rounded_rectangle([T(b[0]), T(b[1]), T(b[2]), T(b[3])], T(r), fill=fill, outline=outline, width=T(w))
    def el(s, b, fill, outline=None, w=0): s.d.ellipse([T(b[0]), T(b[1]), T(b[2]), T(b[3])], fill=fill, outline=outline, width=T(w))
    def ln(s, pts, fill, w): s.d.line([(T(x), T(y)) for x, y in pts], fill=fill, width=T(w), joint="curve")
    def poly(s, pts, fill): s.d.polygon([(T(x), T(y)) for x, y in pts], fill=fill)
    def tx(s, xy, t, sz, fill, anchor="mm"): s.d.text((T(xy[0]), T(xy[1])), t, font=font(sz), fill=fill, anchor=anchor)
    def vcyl(s, x0, y0, x1, y1, base, r=10):  # vertical cylinder shading (horizontal gradient)
        n = max(2, T(x1 - x0))
        layer = Image.new("RGB", (n, T(y1 - y0)))
        ld = ImageDraw.Draw(layer)
        for i in range(n):
            t = i / (n - 1); ld.line([(i, 0), (i, layer.height)], fill=mix(shade(base, -0.35), shade(base, 0.3), abs(t - 0.35) * 1.6))
        m = Image.new("L", layer.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, layer.width - 1, layer.height - 1], T(r), fill=255)
        s.im.paste(layer, (T(x0), T(y0)), m); s.d = ImageDraw.Draw(s.im)
    def hcyl(s, x0, y0, x1, y1, base, r=10):  # horizontal cylinder (vertical gradient)
        n = max(2, T(y1 - y0))
        layer = Image.new("RGB", (T(x1 - x0), n))
        ld = ImageDraw.Draw(layer)
        for i in range(n):
            t = i / (n - 1); ld.line([(0, i), (layer.width, i)], fill=mix(shade(base, -0.35), shade(base, 0.3), abs(t - 0.3) * 1.6))
        m = Image.new("L", layer.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, layer.width - 1, layer.height - 1], T(r), fill=255)
        s.im.paste(layer, (T(x0), T(y0)), m); s.d = ImageDraw.Draw(s.im)
    def save(s, path): s.im.resize((W, W), Image.LANCZOS).save(path, optimize=True)

def has(n, *w): return any(x in n for x in w)

def tap(c, x, y, col=STEEL):
    c.rr((x - 5, y, x + 5, y + 26), 3, col); c.rr((x - 9, y + 20, x + 9, y + 30), 3, shade(col, 0.2))
    c.el((x - 3, y + 34, x + 3, y + 44), CYAN)

def purifier(c, p):
    n = p["name"].lower(); body = WHITE
    if "copper" in n: acc = COPPER
    elif "alkaline" in n: acc = (96, 190, 140)
    elif "elite" in n or "max" in n: acc = NAVY
    elif "urban" in n: body = (60, 66, 74); acc = CYAN
    else: acc = TEAL
    compact = has(n, "compact", "pearl", "7l", "crystal")
    x0, x1 = (170, 430) if compact else (140, 460); y0, y1 = (130, 500) if compact else (100, 505)
    c.rr((x0, y0, x1, y1), 34, body, outline=shade(body, 0.18), w=2)
    c.rr((x0, y0, x1, y0 + 46), 30, shade(body, 0.08)); c.rr((x0 + 16, y0 + 40, x1 - 16, y0 + 48), 4, acc)
    # front glass window with tank and water
    wx0, wy0, wx1, wy1 = x0 + 30, y0 + 70, x1 - 30, y0 + (y1 - y0) * 0.62
    c.rr((wx0, wy0, wx1, wy1), 22, (34, 48, 60))
    c.rr((wx0 + 10, wy0 + (wy1 - wy0) * 0.35, wx1 - 10, wy1 - 10), 14, (66, 165, 220))
    c.rr((wx0 + 10, wy0 + 10, wx1 - 10, wy0 + (wy1 - wy0) * 0.35), 14, (52, 74, 92))
    c.ln([(wx0 + 22, wy0 + 22), (wx0 + 22, wy1 - 24)], (255, 255, 255), 4)
    # display + LEDs
    c.rr((x0 + 30, wy1 + 18, x0 + 30 + (x1 - x0) * 0.42, wy1 + 50), 8, (20, 28, 36))
    badge = "RO+UV" if "ro+uv" in n else "UV+UF" if "uv+uf" in n else "RO" if "ro" in n.split() or " ro" in n else "UV" if "uv" in n else "pH+" if "alkaline" in n else "RO"
    c.tx((x0 + 30 + (x1 - x0) * 0.21, wy1 + 34), badge, 15, (120, 230, 240))
    for i, col in enumerate([(76, 217, 100), acc, (255, 193, 7)]): c.el((x1 - 78 + i * 20, wy1 + 28, x1 - 66 + i * 20, wy1 + 40), col)
    # dispensing tap
    tap(c, (x0 + x1) // 2, y1 - 52, STEEL)
    m = re.search(r"(\d+)l", n)
    if m: c.tx(((x0 + x1) / 2, y0 + 24), m.group(1) + " L", 15, acc)
    else: c.tx(((x0 + x1) / 2, y0 + 24), "AquaPure", 13, acc)

def dispenser(c, p):
    n = p["name"].lower(); body = WHITE; acc = BLUE
    if "stainless" in n: body = (190, 198, 208)
    if "touchless" in n or "chill" in n: body = (54, 60, 68)
    if "child" in n: acc = (255, 167, 38)
    short = has(n, "tabletop", "countertop", "mini")
    bottom = has(n, "bottom")
    tower = has(n, "tower", "floor", "family")
    if short:
        w = (230, 370) if "mini" in n else (200, 400); y0, y1 = (260, 500) if "mini" in n else (200, 500)
    else:
        w = (190, 410); y0, y1 = (180, 545) if not tower else (150, 545)
    x0, x1 = w
    top_bottle = not bottom and not has(n, "family", "office", "tower", "floor")
    if top_bottle or "tabletop" in n or "countertop" in n or "mini" in n:
        bx0, bx1 = x0 + 28, x1 - 28; by0 = y0 - (110 if not short else 80)
        c.rr((bx0, by0, bx1, y0 + 10), 40, (96, 180, 235)); c.rr((bx0 + 14, by0 + 26, bx0 + 28, y0 - 14), 6, (200, 232, 250))
        c.rr(((bx0 + bx1) / 2 - 22, by0 - 12, (bx0 + bx1) / 2 + 22, by0 + 8), 6, (64, 150, 210))
    c.rr((x0, y0, x1, y1), 24, body, outline=shade(body, 0.2), w=2)
    c.rr((x0 + 22, y0 + 26, x1 - 22, y0 + 90), 12, (26, 34, 44))
    c.tx(((x0 + x1) / 2, y0 + 58), "4°C   ·   90°C" if not has(n, "chill", "touchless") else "TOUCHLESS" if "touchless" in n else "CHILL 4°C", 13, (120, 230, 240))
    ty = y0 + 118
    off = min(62, (x1 - x0) / 4)
    for tx_, col in (((x0 + x1) / 2 - off, RED), ((x0 + x1) / 2 + off, BLUE)):
        c.rr((tx_ - 22, ty, tx_ + 22, ty + 20), 5, col); c.rr((tx_ - 8, ty + 20, tx_ + 8, ty + 42), 4, shade(col, 0.15))
    if bottom:
        c.rr((x0 + 22, y1 - 150, x1 - 22, y1 - 24), 14, shade(body, 0.1), outline=shade(body, 0.25), w=2)
        c.rr(((x0 + x1) / 2 - 34, y1 - 126, (x0 + x1) / 2 + 34, y1 - 108), 8, acc)
    c.rr((x0 + 40, y0 + 168, x1 - 40, y0 + 176), 4, shade(body, 0.22))
    if "child" in n: c.el(((x0 + x1) / 2 - 12, y0 + 128, (x0 + x1) / 2 + 12, y0 + 152), (255, 167, 38)); c.tx(((x0 + x1) / 2, y0 + 140), "🔒" if False else "L", 12, WHITE)
    c.rr((x0 + 30, y1 - 22, x1 - 30, y1 - 12), 4, STEEL)

def pump(c, p):
    n = p["name"].lower(); mot = NAVY; 
    if "silent" in n: mot = (60, 70, 80)
    elif "high" in n or "commercial" in n: mot = (170, 45, 45)
    elif "smart" in n: mot = TEAL
    elif "motor" in n: mot = (45, 52, 62)
    big = has(n, "commercial", "high")
    sc = 1.15 if big else 1.0
    cx, cy = 300, 330
    hw, hh = int(150 * sc), int(80 * sc)
    c.rr((cx - hw - 20, cy + hh + 24, cx + hw + 20, cy + hh + 44), 8, (90, 98, 108))  # base plate
    c.hcyl(cx - hw, cy - hh, cx + hw, cy + hh, mot, r=28)
    c.rr((cx - hw - 14, cy - hh + 12, cx - hw + 10, cy + hh - 12), 6, STEEL)
    c.rr((cx + hw - 10, cy - hh + 12, cx + hw + 14, cy + hh - 12), 6, STEEL)
    for i in range(7): c.ln([(cx - hw + 30 + i * 8 * sc, cy - hh + 14), (cx - hw + 30 + i * 8 * sc, cy + hh - 14)], shade(mot, 0.35), 2)
    # head with fittings
    c.rr((cx + hw - 20, cy - hh - 38, cx + hw + 52, cy - hh + 30), 14, BRASS)
    c.rr((cx + hw + 20, cy - hh - 62, cx + hw + 36, cy - hh - 36), 4, (30, 136, 229)); c.rr((cx + hw + 50, cy - 10, cx + hw + 72, cy + 8), 4, (30, 136, 229))
    c.rr((cx - 70, cy - 28, cx + 40, cy + 30), 8, (240, 244, 247))
    m = re.search(r"(\d+)\s*gpd", n); v = re.search(r"(\d+)v", n)
    lab = f"{m.group(1)} GPD" if m else f"{v.group(1)}V DC" if v else "24V DC"
    c.tx((cx - 15, cy - 8), lab, 15, NAVY); c.tx((cx - 15, cy + 14), "AquaPure", 11, (90, 100, 110))
    c.ln([(cx - hw - 14, cy + 4), (cx - hw - 50, cy + 30), (cx - hw - 60, cy + 70)], (35, 35, 38), 5)

def filt(c, p):
    n = p["name"].lower()
    if has(n, "membrane"):
        col = (232, 236, 240); c.vcyl(255, 130, 345, 480, col, r=14)
        c.rr((255, 130, 345, 170), 12, BLUE); c.rr((255, 440, 345, 480), 12, BLUE)
        for y in range(190, 430, 22): c.ln([(255, y), (345, y + 14)], (200, 208, 216), 3)
        c.rr((286, 100, 314, 134), 5, (230, 230, 232)); c.rr((286, 476, 314, 500), 5, (230, 230, 232))
        m = re.search(r"(\d+)\s*gpd", n); c.tx((300, 300), (m.group(1) + " GPD") if m else "UF", 20, NAVY); c.tx((300, 328), "MEMBRANE", 10, (90, 100, 110)); return
    inline = has(n, "post carbon", "alkaline", "mineral")
    if inline:
        col = {"alk": (80, 190, 150), "min": (230, 170, 70), "pos": (40, 44, 50)}[n[9:12] if False else ("alk" if "alkaline" in n else "min" if "mineral" in n else "pos")]
        c.hcyl(150, 250, 450, 350, col, r=26); c.rr((120, 282, 156, 318), 6, WHITE); c.rr((444, 282, 480, 318), 6, WHITE)
        c.rr((200, 276, 400, 324), 8, (245, 247, 249)); c.tx((300, 300), p["name"].replace("AquaPure ", "").upper()[:20], 13, NAVY); return
    base = (236, 238, 238)
    if "carbon block" in n: base = (34, 36, 40)
    elif "cto" in n: base = (70, 74, 80)
    elif "gac" in n: base = (52, 56, 62)
    elif "iron" in n: base = (214, 118, 56)
    big = "iron" in n
    x0, x1 = (230, 370) if not big else (205, 395); y0, y1 = (120, 490)
    cap = BLUE if "iron" not in n else (60, 66, 74)
    c.vcyl(x0, y0, x1, y1, base, r=16)
    c.rr((x0 - 6, y0 - 8, x1 + 6, y0 + 22), 10, cap); c.rr((x0 - 6, y1 - 22, x1 + 6, y1 + 8), 10, cap)
    if "spun" in n or "sediment" in n:
        for y in range(y0 + 34, y1 - 26, 12): c.ln([(x0 + 4, y), (x1 - 4, y + 5)], (206, 210, 212), 2)
    if "gac" in n:
        import random; random.seed(3)
        for _ in range(140): a, b = random.randint(x0 + 6, x1 - 8), random.randint(y0 + 30, y1 - 30); c.el((a, b, a + 4, b + 4), (92, 98, 106))
    lab = c.rr((x0 + 14, 270, x1 - 14, 338), 8, (248, 250, 251)); 
    nm = p["name"].replace("AquaPure ", "")
    parts = nm.replace(" 10in", "").replace(" 5 Micron", "").split(" ")
    c.tx((300, 292), " ".join(parts[:2]).upper() if len(parts) > 1 else nm.upper(), 12, NAVY); c.tx((300, 316), ("10 in" if "10in" in n else "5 µm" if "5 micron" in n else "FILTER"), 12, (90, 100, 110))

def spare(c, p):
    n = p["name"].lower(); pid = p["id"]
    if "housing" in n:
        for i, x in enumerate((130, 245, 360)):
            c.vcyl(x, 190, x + 100, 430, (220, 236, 245), r=18); c.rr((x - 6, 170, x + 106, 205), 10, BLUE)
            c.rr((x + 14, 330, x + 86, 420), 10, (100, 190, 235) if i != 1 else (232, 190, 120))
    elif "faucet" in n:
        c.ln([(300, 470), (300, 260), (400, 190), (400, 250)], (205, 212, 220), 26); c.ln([(300, 470), (300, 260), (400, 190), (400, 250)], (150, 160, 172), 6)
        c.rr((276, 440, 324, 500), 8, STEEL); c.rr((384, 244, 416, 276), 6, (150, 160, 172)); c.rr((250, 238, 350, 262), 10, (190, 198, 208))
    elif "tank" in n:
        big = "8l" in n; w = 140 if big else 112; h = 230 if big else 190
        c.hcyl(300 - w, 330 - h // 2, 300 + w, 330 + h // 2, (60, 150, 225), r=60)
        c.rr((300 - w + 20, 330 - h // 2 + 12, 300 + w - 20, 330 - h // 2 + 24), 6, (150, 205, 245)); c.rr((276, 330 - h // 2 - 26, 324, 330 - h // 2 + 6), 6, (230, 235, 240))
        c.tx((300, 335), "8 L" if big else "4 L", 34, WHITE); c.rr((300 + w - 6, 350, 300 + w + 28, 366), 4, (230, 235, 240))
    elif "shut off" in n or "solenoid" in n:
        sol = "solenoid" in n
        c.hcyl(170, 290, 430, 370, BRASS if sol else (230, 236, 240), r=22)
        c.rr((130, 308, 172, 352), 6, BLUE); c.rr((428, 308, 470, 352), 6, BLUE)
        if sol: c.vcyl(250, 160, 350, 295, (36, 40, 46), r=16); c.ln([(300, 165), (320, 110), (380, 100)], RED, 5); c.ln([(310, 165), (340, 120), (400, 118)], (40, 40, 40), 5)
        else: c.vcyl(265, 200, 335, 295, (96, 190, 235), r=14); c.rr((255, 186, 345, 212), 8, BLUE)
    elif "flow" in n:
        c.hcyl(200, 280, 400, 340, (244, 246, 248), r=22); c.rr((150, 296, 204, 324), 6, (30, 136, 229)); c.rr((396, 296, 450, 324), 6, (30, 136, 229))
        c.tx((300, 310), "300 ml", 18, NAVY); c.ln([(130, 310), (100, 400)], (200, 205, 210), 8); c.ln([(470, 310), (500, 400)], (200, 205, 210), 8)
    elif "pressure switch" in n:
        c.el((190, 200, 410, 420), (200, 208, 218), outline=(150, 160, 172), w=4); c.el((214, 224, 386, 396), (236, 240, 244))
        c.rr((276, 400, 324, 470), 8, BRASS); c.ln([(300, 230), (300, 310)], RED, 6); c.tx((300, 340), "PSI", 20, NAVY)
        c.ln([(210, 380), (150, 450)], (40, 40, 40), 5); c.ln([(390, 380), (450, 450)], (40, 40, 40), 5)
    elif "tubing" in n:
        for i, col in enumerate(((30, 136, 229), (240, 244, 247), (60, 66, 74))):
            r0 = 70 + i * 28; c.el((300 - r0, 330 - r0, 300 + r0, 330 + r0), None, outline=col, w=14)
        c.rr((420, 390, 520, 410), 6, (30, 136, 229)); c.rr((470, 330, 530, 348), 6, (60, 66, 74)); c.rr((150, 250, 230, 266), 6, (240, 244, 247))
    elif "leak" in n:
        for i in range(3): c.el((140 + i * 130, 200, 240 + i * 130, 300), None, outline=BLUE, w=16); c.rr((170 + i * 130, 280, 210 + i * 130, 330), 6, STEEL)
        c.rr((150, 380, 450, 430), 16, (255, 193, 7)); c.tx((300, 405), "LEAK STOP", 22, BLACK)
    elif "tds" in n:
        c.rr((245, 100, 355, 500), 36, (30, 136, 229)); c.rr((258, 150, 342, 250), 10, (190, 220, 190)); c.tx((300, 200), "042", 30, (30, 60, 40)); c.tx((300, 235), "ppm", 12, (30, 60, 40))
        c.el((270, 290, 330, 350), (230, 240, 250)); c.rr((282, 470, 318, 520), 4, STEEL); c.tx((300, 410), "TDS", 22, WHITE)
    elif "installation" in n:
        c.rr((120, 260, 480, 450), 22, (255, 193, 7)); c.rr((120, 260, 480, 300), 14, (230, 160, 0)); c.rr((250, 230, 350, 270), 14, None, outline=BLACK, w=10)
        c.ln([(170, 215), (260, 130), (300, 150)], STEEL, 16); c.el((290, 130, 340, 180), None, outline=STEEL, w=12); c.tx((300, 375), "INSTALL KIT", 24, BLACK)
        c.ln([(150, 440), (80, 500)], BLUE, 8)
    else:
        c.rr((200, 200, 400, 440), 20, WHITE, outline=STEEL, w=3); c.tx((300, 320), "SPARE", 30, NAVY)

DRAW = {"Purifiers": purifier, "Dispensers": dispenser, "Pumps": pump, "Filters": filt, "Spares": spare}
lines = ["// GENERATED by scripts/gen-product-images.py. Bundled product images used when no Cloudinary URL is set.",
         "export const localProductImages: Record<string, number> = {"]
for p in CATALOG:
    c = C(); DRAW[p["category"]](c, p); c.save(os.path.join(OUT, p["id"] + ".png"))
    lines.append(f'  "{p["id"]}": require("../assets/products/{p["id"]}.png"),')
lines.append("};\n")
open(os.path.join(ROOT, "constants", "productImages.ts"), "w", encoding="utf-8").write("\n".join(lines))
print("wrote", len(CATALOG), "images")
