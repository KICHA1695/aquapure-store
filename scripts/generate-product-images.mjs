import sharp from "sharp";
import fs from "fs";

const products = JSON.parse(fs.readFileSync(new URL("./products.json", import.meta.url)));
const OUT = process.argv[2] || "./out";
fs.mkdirSync(OUT, { recursive: true });
const W = 800, H = 600, FONT = "Inter, 'DejaVu Sans', Arial, sans-serif";

const clamp = (n) => Math.max(0, Math.min(255, n));
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => clamp(Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((v) => v.toString(16).padStart(2, "0")).join("");
}
let gid = 0;
const gradH = (stops) => { const id = "g" + gid++; return { id, def: `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`, ref: `url(#${id})` }; };
const gradV = (stops) => { const id = "g" + gid++; return { id, def: `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`, ref: `url(#${id})` }; };

function make() {
  const defs = [];
  const h = (stops) => { const g = gradH(stops); defs.push(g.def); return g.ref; };
  const v = (stops) => { const g = gradV(stops); defs.push(g.def); return g.ref; };
  const cyl = (c) => h([[0, shade(c, -0.28)], [0.22, shade(c, 0.35)], [0.5, c], [0.8, shade(c, -0.12)], [1, shade(c, -0.35)]]);
  return { defs, h, v, cyl,
    white: h([[0, "#d5dde3"], [0.22, "#ffffff"], [0.7, "#f0f4f7"], [1, "#c9d4db"]]),
    steel: h([[0, "#79848c"], [0.2, "#eaeff2"], [0.45, "#a2acb3"], [0.7, "#f4f7f9"], [1, "#6c767d"]]),
    dark: h([[0, "#12181e"], [0.3, "#3d4956"], [0.7, "#242d37"], [1, "#0f1419"]]),
    glass: v([[0, "rgba(255,255,255,0.85)"], [1, "rgba(200,230,240,0.35)"]]),
    water: v([[0, "#b8e6f7"], [1, "#4fb6de"]]) };
}

const T = (x, y, s, fill, text, w = 700, anchor = "middle") => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${s}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}">${text}</text>`;
const drop = (x, y, s, c) => `<path d="M${x} ${y - s} C${x + s * 0.9} ${y - s * 0.1} ${x + s * 0.7} ${y + s * 0.8} ${x} ${y + s * 0.8} C${x - s * 0.7} ${y + s * 0.8} ${x - s * 0.9} ${y - s * 0.1} ${x} ${y - s}Z" fill="${c}"/>`;
const rr = (x, y, w, h, r, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

// ---------- Purifiers ----------
function purifier(p, G) {
  const n = p.name;
  const accent = /UV\+UF/.test(n) ? "#00a9c0" : /UV/.test(n) ? "#7e57c2" : /Alkaline/.test(n) ? "#43a047" : /Copper/.test(n) ? "#c9814e" : "#1e88e5";
  const tech = /RO\+UV/.test(n) ? "RO+UV" : /UV\+UF/.test(n) ? "UV+UF" : /Alkaline/.test(n) ? "ALKALINE" : /UV/.test(n) ? "UV" : /Copper/.test(n) ? "RO + Cu" : /RO/.test(n) ? "RO" : "RO+UV";
  const lit = (n.match(/(\d+)L/) || [])[1];
  const w = /Compact|Mini/.test(n) ? 250 : /Elite|Max/.test(n) ? 330 : 290;
  const x = 400 - w / 2, top = /Elite|Classic/.test(n) ? 60 : 85, bot = 500;
  const glassFront = /Crystal|Pearl|Edge/.test(n);
  const body = /Classic/.test(n) ? G.h([[0, "#cfc7b8"], [0.25, "#f7f1e4"], [0.75, "#ece4d3"], [1, "#bdb4a3"]]) : G.white;
  const cap = G.cyl(accent);
  let s = `<ellipse cx="400" cy="${bot + 28}" rx="${w / 2 + 40}" ry="20" fill="rgba(20,50,60,0.18)"/>`;
  s += rr(x, top, w, bot - top, 38, body, `stroke="#c3ced5" stroke-width="2"`);
  s += `<path d="M${x} ${top + 70} V${top + 38} a38 38 0 0 1 38 -38 H${x + w - 38} a38 38 0 0 1 38 38 V${top + 70}Z" fill="${cap}"/>`;
  s += T(400, top + 48, 24, "#ffffff", "AQUAPURE", 800);
  const py = top + 95, ph = 200;
  s += rr(x + 26, py, w - 52, ph, 26, glassFront ? "#14303b" : G.dark);
  s += rr(x + 34, py + 8, w - 68, 36, 18, "rgba(255,255,255,0.10)");
  s += `<circle cx="400" cy="${py + 92}" r="50" fill="none" stroke="${accent}" stroke-width="8"/><circle cx="400" cy="${py + 92}" r="38" fill="#0b1a22"/>`;
  s += drop(400, py + 86, 20, "#6fd2f5");
  s += T(400, py + 140, /ALKALINE/.test(tech) ? 17 : 22, "#e8f6fb", tech, 700);
  s += [0, 1, 2].map((i) => `<circle cx="${x + 62 + i * 18}" cy="${py + 26}" r="5" fill="${i === 2 ? "#ffb74d" : "#69f0ae"}"/>`).join("");
  if (lit) s += T(x + w - 70, py + 32, 19, "#9fdcf2", `${lit} L`, 700);
  if (/Smart/.test(n)) s += `<circle cx="${x + w - 62}" cy="${py + 26}" r="9" fill="none" stroke="#69f0ae" stroke-width="3"/>`;
  s += rr(400 - 34, top + 318, 68, 46, 12, G.steel);
  s += rr(400 - 9, top + 360, 18, 34, 7, G.steel);
  s += rr(x + 30, bot - 40, w - 60, 12, 6, "#aeb9c0");
  s += `<path d="M${x + 12} ${top + 90} V${bot - 50}" stroke="rgba(255,255,255,0.8)" stroke-width="6" stroke-linecap="round"/>`;
  return s;
}

// ---------- Dispensers ----------
function dispenser(p, G) {
  const n = p.name;
  const kind = /Bottom Load/.test(n) ? "bottom" : /Tabletop|Countertop|Mini/.test(n) ? "short" : "tall";
  const body = /Stainless/.test(n) ? G.steel : /Chill Pro/.test(n) ? G.h([[0, "#0e2a45"], [0.25, "#2b5c8f"], [0.75, "#1b4670"], [1, "#0b2238"]]) : /Office Tower/.test(n) ? G.dark : G.white;
  const w = /Mini/.test(n) ? 190 : kind === "short" ? 240 : /Office Tower/.test(n) ? 230 : 280;
  const x = 400 - w / 2;
  const top = kind === "short" ? 270 : kind === "bottom" ? 70 : 210;
  const bot = 500;
  let s = `<ellipse cx="400" cy="${bot + 26}" rx="${w / 2 + 40}" ry="18" fill="rgba(20,50,60,0.18)"/>`;
  if (kind !== "bottom") {
    const bw = w * 0.62, bt = top - (kind === "short" ? 175 : 165);
    s += `<path d="M${400 - bw / 2} ${top} V${bt + 60} Q${400 - bw / 2} ${bt} ${400 - bw / 2 + 36} ${bt} H${400 + bw / 2 - 36} Q${400 + bw / 2} ${bt} ${400 + bw / 2} ${bt + 60} V${top}Z" fill="${G.water}" stroke="#7ec9e6" stroke-width="3" opacity="0.95"/>`;
    s += rr(400 - 26, bt - 14, 52, 22, 8, "#2a8fbd");
    s += `<path d="M${400 - bw / 2 + 14} ${bt + 60} V${top - 20}" stroke="rgba(255,255,255,0.7)" stroke-width="8" stroke-linecap="round"/>`;
  }
  s += rr(x, top, w, bot - top, 26, body, `stroke="rgba(0,0,0,0.12)" stroke-width="2"`);
  const light = /Office Tower|Chill Pro/.test(n);
  const txt = light ? "#e8f1f7" : "#40525c";
  s += T(400, top + 40, 22, txt, "AQUAPURE", 800);
  if (/Touchless/.test(n)) {
    s += rr(400 - 22, top + 120, 44, 56, 12, G.steel);
    s += `<circle cx="400" cy="${top + 80}" r="8" fill="#69f0ae"/><path d="M370 ${top + 80} a30 30 0 0 1 60 0" fill="none" stroke="#69f0ae" stroke-width="3" opacity="0.7"/>`;
  } else {
    const ty = top + (kind === "short" ? 70 : 90);
    s += rr(400 - 74, ty, 52, 60, 12, G.cyl("#e53935")) + rr(400 + 22, ty, 52, 60, 12, G.cyl("#1e88e5"));
    s += T(400 - 48, ty + 38, 16, "#fff", "HOT", 800) + T(400 + 48, ty + 38, 16, "#fff", "COLD", 800);
    if (/Child Safe/.test(n)) s += `<rect x="${400 - 84}" y="${ty - 12}" width="24" height="18" rx="4" fill="#ffd54f"/><path d="M${400 - 79} ${ty - 12} v-8 a7 7 0 0 1 14 0 v8" fill="none" stroke="#ffd54f" stroke-width="4"/>`;
  }
  if (kind === "bottom") {
    s += rr(x + 22, top + 215, w - 44, bot - top - 240, 16, light ? "#1d2833" : "#e3eaee", `stroke="rgba(0,0,0,0.12)" stroke-width="2"`);
    s += rr(400 - 40, top + 232, 80, 10, 5, "#9aa6ad");
    s += rr(400 - 34, top + 270, 68, 118, 24, G.water, `opacity="0.85"`);
  }
  s += rr(x + 36, bot - 58 + (kind === "bottom" ? 0 : 0), w - 72, 12, 4, "#b4bfc6") + rr(x + 36, bot - 46, w - 72, 22, 6, "#8f9aa2");
  if (/Family/.test(n)) s += T(400, bot - 70, 18, txt, "15 L", 700);
  return s;
}

// ---------- Pumps ----------
function pump(p, G) {
  const n = p.name;
  const gpd = (n.match(/(\d+) GPD/) || [])[1];
  const volt = (n.match(/(\d+)V/) || [])[1];
  const col = /High Pressure|Pressure Pump/.test(n) ? "#c62828" : /Silent/.test(n) ? "#546e7a" : /Commercial/.test(n) ? "#263238" : "#1565c0";
  const sc = /Compact|Motor/.test(n) ? 0.8 : /Commercial/.test(n) ? 1.12 : 1;
  const vertical = /RO Motor/.test(n);
  let s = `<ellipse cx="400" cy="520" rx="${300 * sc}" ry="20" fill="rgba(20,50,60,0.18)"/>`;
  s += `<g transform="translate(400 330) scale(${sc}) translate(-400 -330)">`;
  if (!vertical) {
    s += rr(200, 400, 420, 24, 8, "#9aa6ad") + rr(230, 424, 40, 70, 6, "#78858d") + rr(550, 424, 40, 70, 6, "#78858d");
    s += rr(190, 230, 340, 170, 70, G.cyl(col));
    s += rr(520, 258, 100, 120, 14, G.steel);
    s += `<rect x="552" y="222" width="36" height="40" rx="6" fill="${G.cyl("#1e88e5")}"/><rect x="598" y="300" width="36" height="36" rx="6" fill="${G.cyl("#eceff1")}"/>`;
    s += rr(250, 290, 170, 76, 10, "#ffffff", `opacity="0.92"`);
    s += T(335, 322, 24, "#102a43", gpd ? `${gpd} GPD` : "RO BOOSTER", 800) + T(335, 352, 17, "#52606d", volt ? `${volt}V DC` : "24V DC", 600);
    if (/Smart/.test(n)) s += rr(440, 270, 60, 36, 6, "#0b1a22") + T(470, 296, 18, "#69f0ae", "OK", 700);
    if (/High Pressure|Pressure Pump/.test(n)) s += `<circle cx="470" cy="215" r="34" fill="#fff" stroke="#546e7a" stroke-width="6"/><path d="M470 215 L492 195" stroke="#c62828" stroke-width="4" stroke-linecap="round"/><rect x="460" y="238" width="20" height="14" fill="#78858d"/>`;
    if (/Auto Flush/.test(n)) s += rr(300, 180, 80, 52, 8, G.dark) + `<circle cx="340" cy="206" r="9" fill="#69f0ae"/>` + T(340, 168, 16, "#455a64", "FLUSH", 700);
    if (/Commercial/.test(n)) s += `<rect x="562" y="440" width="36" height="36" rx="6" fill="${G.cyl("#eceff1")}"/>`;
  } else {
    s += rr(300, 440, 200, 24, 8, "#9aa6ad");
    s += rr(325, 90, 150, 270, 50, G.cyl(col));
    s += rr(310, 350, 180, 100, 14, G.steel);
    s += `<rect x="270" y="372" width="48" height="34" rx="6" fill="${G.cyl("#1e88e5")}"/><rect x="482" y="372" width="48" height="34" rx="6" fill="${G.cyl("#eceff1")}"/>`;
    s += rr(345, 150, 110, 110, 10, "#ffffff", `opacity="0.92"`) + T(400, 198, 24, "#102a43", "RO MOTOR", 800) + T(400, 232, 26, "#c62828", `${volt}V`, 800);
  }
  s += `</g>`;
  return s;
}

// ---------- Filters ----------
function filter(p, G) {
  const n = p.name;
  const cx = 400;
  let s = "";
  const shadow = (rx) => `<ellipse cx="400" cy="540" rx="${rx}" ry="16" fill="rgba(20,50,60,0.18)"/>`;
  const label = (x, y, w, h, t1, t2) => rr(x, y, w, h, 8, "#ffffff", `opacity="0.95"`) + T(x + w / 2, y + h / 2 - 2, 22, "#102a43", t1, 800) + T(x + w / 2, y + h / 2 + 24, 15, "#52606d", t2, 600);
  const capsV = (x, w, top, bot, c) => rr(x - 4, top - 18, w + 8, 26, 8, c) + rr(x - 4, bot - 8, w + 8, 26, 8, c);
  const housing = (x, w, top, bot, fillCol, dots) => {
    let t = rr(x, top, w, bot - top, 16, "rgba(200,235,245,0.5)", `stroke="#8fc3d6" stroke-width="3"`) + rr(x + 8, top + 8, w - 16, bot - top - 16, 10, fillCol);
    t += dots;
    t += capsV(x, w, top, bot, "#1e88e5");
    t += `<path d="M${x + 12} ${top + 20} V${bot - 24}" stroke="rgba(255,255,255,0.7)" stroke-width="6" stroke-linecap="round"/>`;
    return t;
  };
  const rnd = (seed) => { let a = seed; return () => (a = (a * 1664525 + 1013904223) % 4294967296) / 4294967296; };
  const granules = (x, w, top, bot, c, seed) => { const r = rnd(seed); let t = ""; for (let i = 0; i < 150; i++) t += `<circle cx="${x + 12 + r() * (w - 24)}" cy="${top + 14 + r() * (bot - top - 28)}" r="${3 + r() * 4}" fill="${shade(c, (r() - 0.5) * 0.35)}"/>`; return t; };

  if (/Membrane/.test(n) && !/UF/.test(n)) {
    const g = (n.match(/(\d+) GPD/) || [])[1];
    s += shadow(280);
    s += rr(210, 245, 380, 120, 24, G.cyl("#f1f4f6"));
    s += rr(210, 245, 380, 120, 24, "none", `stroke="#b8c3ca" stroke-width="2"`);
    s += rr(210, 280, 380, 12, 2, "#1e88e5") + rr(210, 318, 380, 12, 2, "#1e88e5");
    s += rr(180, 255, 34, 100, 10, G.cyl("#e0e6ea")) + rr(586, 255, 34, 100, 10, G.cyl("#e0e6ea"));
    s += rr(150, 290, 38, 30, 6, G.cyl("#455a64")) + rr(612, 290, 38, 30, 6, G.cyl("#455a64"));
    s += label(300, 338, 200, 0, "", "");
    s += T(400, 306, 32, "#102a43", `${g} GPD`, 800) + T(400, 350, 18, "#52606d", "RO MEMBRANE", 700);
    return s;
  }
  if (/UF Membrane/.test(n)) {
    s += shadow(280);
    s += rr(210, 245, 380, 120, 60, G.cyl("#f6f1de"), `stroke="#cfc7a6" stroke-width="2"`);
    for (let i = 0; i < 9; i++) s += `<path d="M${240 + i * 5} 262 V348" stroke="rgba(160,150,110,0.35)" stroke-width="2"/>`;
    s += rr(180, 258, 40, 94, 12, G.cyl("#1e88e5")) + rr(580, 258, 40, 94, 12, G.cyl("#1e88e5"));
    s += T(410, 312, 34, "#102a43", "UF", 800) + T(410, 346, 18, "#52606d", "ULTRA FILTRATION", 700);
    return s;
  }
  if (/Post Carbon/.test(n)) {
    s += shadow(240);
    s += rr(260, 235, 280, 130, 30, G.cyl("#2b3138"));
    s += rr(240, 262, 40, 76, 10, G.cyl("#1e88e5")) + rr(520, 262, 40, 76, 10, G.cyl("#1e88e5"));
    s += rr(180, 290, 70, 20, 8, "#90a4ae") + rr(550, 290, 70, 20, 8, "#90a4ae");
    s += T(400, 310, 26, "#ffffff", "POST CARBON", 800) + T(400, 340, 16, "#b0bec5", "INLINE", 600);
    return s;
  }
  if (/Alkaline|Mineral/.test(n)) {
    const c = /Alkaline/.test(n) ? "#66bb6a" : "#f5a742";
    s += shadow(240);
    s += rr(260, 235, 280, 130, 30, "rgba(200,235,245,0.55)", `stroke="#8fc3d6" stroke-width="3"`);
    let t = ""; const r = rnd(7); for (let i = 0; i < 90; i++) t += `<circle cx="${285 + r() * 230}" cy="${255 + r() * 90}" r="${5 + r() * 5}" fill="${shade(c, (r() - 0.5) * 0.3)}"/>`;
    s += t + rr(240, 262, 40, 76, 10, G.cyl("#1e88e5")) + rr(520, 262, 40, 76, 10, G.cyl("#1e88e5")) + rr(180, 290, 70, 20, 8, "#90a4ae") + rr(550, 290, 70, 20, 8, "#90a4ae");
    s += rr(325, 205, 150, 30, 8, "#fff", `opacity="0.95"`) + T(400, 227, 18, "#102a43", /Alkaline/.test(n) ? "ALKALINE" : "MINERAL", 800);
    return s;
  }
  const w = 150, x = cx - w / 2, top = 100, bot = 505;
  s += shadow(130);
  if (/GAC/.test(n)) {
    s += housing(x, w, top, bot, "#eef3f5", granules(x, w, top, bot, "#2b2f33", 3));
    s += label(x + 14, 270, w - 28, 80, "GAC", "CARBON");
  } else if (/Iron/.test(n)) {
    s += housing(x, w, top, bot, "#f3e6d8", granules(x, w, top, bot, "#b4622f", 5));
    s += label(x + 14, 270, w - 28, 80, "IRON", "REMOVAL");
  } else if (/Sediment|Spun/.test(n)) {
    const fine = /Spun/.test(n);
    s += rr(x, top, w, bot - top, 14, G.cyl("#f7f7f2"));
    for (let y = top + 8; y < bot - 6; y += fine ? 7 : 13) s += `<path d="M${x} ${y} q${w / 2} 8 ${w} 0" stroke="rgba(150,150,130,${fine ? 0.35 : 0.5})" stroke-width="${fine ? 1.5 : 3}" fill="none"/>`;
    s += capsV(x, w, top, bot, "#dfe5e8");
    s += label(x + 14, 270, w - 28, 80, fine ? "SPUN" : "SEDIMENT", fine ? "5 MICRON" : "10 INCH");
  } else {
    const dark = /Carbon Block/.test(n);
    s += rr(x, top, w, bot - top, 14, G.cyl(dark ? "#262b30" : "#6a737c"));
    if (dark) { const r = rnd(11); for (let i = 0; i < 90; i++) s += `<circle cx="${x + r() * w}" cy="${top + r() * (bot - top)}" r="1.6" fill="#4c555e"/>`; }
    s += capsV(x, w, top, bot, "#f1f4f6");
    s += label(x + 14, 270, w - 28, 80, /CTO/.test(n) ? "CTO" : "CARBON", /CTO/.test(n) ? "CARBON" : "BLOCK");
  }
  s += T(400, 58, 18, "#52606d", "10 INCH CARTRIDGE", 700);
  return s;
}

// ---------- Spares ----------
function spare(p, G) {
  const n = p.name;
  let s = "";
  const shadow = (rx) => `<ellipse cx="400" cy="540" rx="${rx}" ry="16" fill="rgba(20,50,60,0.18)"/>`;
  const brass = G.cyl("#c9a24d");
  s += shadow(260);
  if (/Housing/.test(n)) {
    s += rr(170, 180, 460, 18, 6, "#9aa6ad");
    for (let i = 0; i < 3; i++) {
      const x = 205 + i * 140;
      s += rr(x, 170, 110, 56, 14, G.cyl("#1e88e5")) + rr(x + 6, 226, 98, 280, 18, "rgba(200,235,245,0.55)", `stroke="#8fc3d6" stroke-width="3"`) + rr(x + 28, 246, 54, 240, 10, i === 1 ? "#222" : "#f4f4ef");
      s += `<path d="M${x + 16} 244 V480" stroke="rgba(255,255,255,0.75)" stroke-width="6" stroke-linecap="round"/>`;
      s += rr(x + 36, 140, 38, 32, 6, "#eceff1");
    }
    s += T(400, 88, 22, "#52606d", "3-STAGE HOUSING SET", 700);
  } else if (/Faucet/.test(n)) {
    s += `<path d="M330 520 V300 Q330 170 450 170 Q560 170 560 270 V330" fill="none" stroke="#6c767d" stroke-width="52" stroke-linecap="round"/>`;
    s += `<path d="M330 520 V300 Q330 170 450 170 Q560 170 560 270 V330" fill="none" stroke="${G.steel}" stroke-width="42" stroke-linecap="round"/>`;
    s += `<path d="M322 500 V300 Q322 180 450 180 Q548 180 548 270" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="7" stroke-linecap="round"/>`;
    s += rr(290, 495, 80, 28, 8, G.steel) + rr(300, 130, 120, 22, 10, G.steel) + `<rect x="352" y="100" width="16" height="40" rx="6" fill="#9aa6ad"/>`;
  } else if (/Tank/.test(n)) {
    const big = /8L/.test(n), tw = big ? 250 : 200, th = big ? 340 : 270, x = 400 - tw / 2, top = 520 - th - 40;
    s += rr(x, top, tw, th, tw / 2.2, G.cyl("#1565c0")) + rr(x, top + th * 0.45, tw, 20, 2, "#fff", `opacity="0.9"`);
    s += T(400, top + th * 0.45 + 16, 17, "#1565c0", /8L/.test(n) ? "8 L STORAGE" : "4 L STORAGE", 800);
    s += rr(400 - 26, 500, 52, 28, 6, G.steel) + rr(400 - 12, top - 20, 24, 24, 5, "#2f3b44");
  } else if (/Shut Off/.test(n)) {
    s += rr(250, 250, 300, 100, 24, G.cyl("#eceff1"), `stroke="#b8c3ca" stroke-width="2"`) + rr(340, 190, 120, 70, 14, G.cyl("#1e88e5"));
    s += rr(190, 285, 70, 32, 8, G.cyl("#455a64")) + rr(540, 285, 70, 32, 8, G.cyl("#455a64"));
    s += T(400, 310, 22, "#102a43", "AUTO SHUT-OFF", 800);
  } else if (/Solenoid/.test(n)) {
    s += rr(330, 120, 140, 190, 18, G.dark) + rr(310, 300, 180, 90, 12, brass) + rr(260, 322, 60, 46, 8, brass) + rr(480, 322, 60, 46, 8, brass);
    s += `<circle cx="400" cy="215" r="34" fill="none" stroke="#69f0ae" stroke-width="4" opacity="0.8"/>` + T(400, 222, 22, "#e0f2f1", "24V", 800);
    s += `<path d="M370 120 C370 80 300 80 300 40 M430 120 C430 80 500 80 500 40" stroke="#c62828" stroke-width="6" fill="none"/>`;
  } else if (/Flow Restrictor/.test(n)) {
    s += rr(300, 260, 200, 80, 40, G.cyl("#f5f1e4"), `stroke="#cdc6a8" stroke-width="2"`) + rr(210, 288, 100, 24, 8, "#90a4ae") + rr(490, 288, 100, 24, 8, "#90a4ae");
    s += T(400, 310, 22, "#102a43", "300 ml", 800);
    s += `<path d="M120 300 H210 M590 300 H690" stroke="#1e88e5" stroke-width="14" stroke-linecap="round"/>`;
  } else if (/Pressure Switch/.test(n)) {
    s += rr(300, 150, 200, 190, 22, G.dark) + rr(345, 340, 110, 60, 8, brass) + rr(365, 400, 70, 50, 6, brass);
    s += rr(330, 190, 140, 60, 10, "#ffffff", `opacity="0.92"`) + T(400, 218, 20, "#102a43", "LOW/HIGH", 800) + T(400, 240, 14, "#52606d", "PRESSURE SWITCH", 600);
    s += `<path d="M360 150 C360 100 300 100 300 60 M440 150 C440 100 500 100 500 60" stroke="#1565c0" stroke-width="6" fill="none"/>`;
  } else if (/Tubing/.test(n)) {
    for (let i = 0; i < 5; i++) s += `<ellipse cx="290" cy="${360 - i * 6}" rx="${120 - i * 14}" ry="${70 - i * 8}" fill="none" stroke="#1e88e5" stroke-width="14"/>`;
    for (let i = 0; i < 5; i++) s += `<ellipse cx="520" cy="${380 - i * 6}" rx="${110 - i * 14}" ry="${64 - i * 8}" fill="none" stroke="#eef2f4" stroke-width="14"/><ellipse cx="520" cy="${380 - i * 6}" rx="${110 - i * 14}" ry="${64 - i * 8}" fill="none" stroke="#b6c3ca" stroke-width="2"/>`;
    s += rr(380, 420, 44, 30, 6, G.cyl("#1e88e5")) + rr(430, 430, 44, 30, 6, G.cyl("#eceff1"));
    s += T(400, 100, 22, "#52606d", "RO TUBING KIT 1/4\"", 700);
  } else if (/Leak Stop/.test(n)) {
    s += rr(290, 230, 220, 110, 22, G.white, `stroke="#b8c3ca" stroke-width="2"`) + `<circle cx="400" cy="285" r="30" fill="#e53935"/>` + T(400, 292, 15, "#fff", "STOP", 800);
    s += rr(210, 270, 90, 30, 8, G.cyl("#455a64")) + rr(500, 270, 90, 30, 8, G.cyl("#455a64"));
    s += rr(330, 400, 140, 70, 10, "#ffd54f") + T(400, 444, 18, "#5d4037", "LEAK SENSOR", 800);
    s += `<path d="M400 340 V400" stroke="#263238" stroke-width="6"/>`;
  } else if (/TDS/.test(n)) {
    s += `<g transform="rotate(-14 400 320)">` + rr(355, 70, 90, 100, 14, G.cyl("#1565c0")) + rr(360, 160, 80, 330, 20, G.white, `stroke="#b8c3ca" stroke-width="2"`) + rr(372, 190, 56, 70, 8, "#0b1a22") + T(400, 236, 26, "#69f0ae", "045", 800) + T(400, 252, 11, "#69f0ae", "ppm", 600) + `<circle cx="400" cy="320" r="14" fill="#1e88e5"/>` + `<rect x="388" y="480" width="24" height="46" rx="6" fill="#9aa6ad"/></g>`;
    s += T(560, 300, 28, "#1565c0", "TDS", 800) + T(560, 330, 16, "#52606d", "WATER TESTER", 700);
  } else if (/Installation/.test(n)) {
    s += rr(180, 190, 440, 300, 22, G.dark) + rr(200, 210, 400, 260, 14, "#2c3946");
    s += rr(215, 225, 170, 110, 8, "#394a59") + rr(395, 225, 190, 110, 8, "#394a59") + rr(215, 345, 370, 110, 8, "#394a59");
    s += `<circle cx="270" cy="280" r="34" fill="#eceff1"/><circle cx="270" cy="280" r="14" fill="#2c3946"/><circle cx="340" cy="290" r="24" fill="#1e88e5"/>`;
    s += [0, 1, 2, 3].map((i) => rr(415 + i * 42, 250, 30, 60, 6, G.cyl("#c9a24d"))).join("");
    s += rr(235, 370, 300, 22, 11, "#90a4ae") + rr(235, 408, 220, 22, 11, "#1e88e5") + `<circle cx="510" cy="420" r="26" fill="#eceff1"/>`;
    s += T(400, 150, 24, "#52606d", "INSTALLATION KIT", 700);
  } else {
    s += rr(300, 240, 200, 120, 24, G.steel);
  }
  return s;
}

const draw = { Purifiers: purifier, Dispensers: dispenser, Pumps: pump, Filters: filter, Spares: spare };
const accentBg = { Purifiers: ["#eef7fb", "#d7ebf3"], Dispensers: ["#f1f6f8", "#dde9ee"], Pumps: ["#f3f5f7", "#dfe5ea"], Filters: ["#eff7f6", "#d8ebe9"], Spares: ["#f6f5f1", "#e6e4da"] };

for (const p of products) {
  const G = make();
  const body = draw[p.category](p, G);
  const [c1, c2] = accentBg[p.category];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><radialGradient id="bg" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>${G.defs.join("")}</defs><rect width="${W}" height="${H}" fill="url(#bg)"/>${body}</svg>`;
  await sharp(Buffer.from(svg), { density: 96 }).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(`${OUT}/${p.id}.png`);
}
console.log("done", products.length);
