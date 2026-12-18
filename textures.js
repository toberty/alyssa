// Canvas painters for every printed surface in the library: covers, pages,
// spines, wood, rugs. Each returns a <canvas>; library.js turns them into textures.

export const FONTS = {
  display: '"Cormorant Garamond", Georgia, serif',
  caps: '"Cinzel", "Times New Roman", serif',
  body: '"EB Garamond", Georgia, serif',
  script: '"Pinyon Script", "Brush Script MT", cursive',
};

export async function loadFonts() {
  if (!document.fonts) return;
  const faces = [
    `600 40px ${FONTS.display}`,
    `italic 500 40px ${FONTS.display}`,
    `300 40px ${FONTS.display}`,
    `500 40px ${FONTS.caps}`,
    `700 40px ${FONTS.caps}`,
    `400 30px ${FONTS.body}`,
    `italic 400 30px ${FONTS.body}`,
    `400 40px ${FONTS.script}`,
  ];
  await Promise.all(faces.map((f) => document.fonts.load(f).catch(() => null)));
}

export function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const rng = (seed = 1) => {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

const make = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};

const noise1D = (seed) => {
  const r = rng(seed);
  const pts = Array.from({ length: 512 }, () => r() * 2 - 1);
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = pts[((i % 512) + 512) % 512];
    const b = pts[(((i + 1) % 512) + 512) % 512];
    const t = f * f * (3 - 2 * f);
    return a + (b - a) * t;
  };
};

const hexToRgb = (hex) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const shade = (hex, k) => {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.round(Math.min(255, Math.max(0, k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};

/* Surfaces */

export function paperFill(ctx, w, h, { seed = 3, tone = "#f2e7cf", gutter = null, age = 1 } = {}) {
  const r = rng(seed);
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 60 + r() * 260;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(160,118,62,${0.035 * age})`);
    g.addColorStop(1, "rgba(160,118,62,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < w * h * 0.0022; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(90,60,30,0.10)" : "rgba(255,255,255,0.25)";
    ctx.fillRect(r() * w, r() * h, 1 + r() * 1.4, 1 + r() * 1.4);
  }
  const edge = (x0, y0, x1, y1, a) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(125,82,38,${a})`);
    g.addColorStop(1, "rgba(125,82,38,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  const e = Math.min(w, h) * 0.06;
  edge(0, 0, 0, e, 0.16 * age);
  edge(0, h, 0, h - e, 0.16 * age);
  edge(0, 0, e, 0, 0.12 * age);
  edge(w, 0, w - e, 0, 0.12 * age);
  if (gutter) {
    const gx = gutter === "left" ? 0 : w;
    const gw = w * 0.16;
    const g = ctx.createLinearGradient(gx, 0, gutter === "left" ? gw : w - gw, 0);
    g.addColorStop(0, "rgba(70,45,20,0.30)");
    g.addColorStop(0.35, "rgba(70,45,20,0.08)");
    g.addColorStop(1, "rgba(70,45,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

export function clothFill(ctx, w, h, color, seed = 5) {
  const r = rng(seed);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = "#000";
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = "#fff";
  for (let x = 0; x < w; x += 3) ctx.fillRect(x, 0, 1, h);
  ctx.globalAlpha = 1;
  for (let i = 0; i < w * h * 0.004; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.07)";
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1);
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 80 + r() * 200;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(255,255,255,${0.02 + r() * 0.03})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.38)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}

const gold = (ctx, x0, y0, x1, y1) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#8a6526");
  g.addColorStop(0.25, "#f5dc9a");
  g.addColorStop(0.5, "#c69a46");
  g.addColorStop(0.72, "#ffefbf");
  g.addColorStop(1, "#9c7431");
  return g;
};

function foilText(ctx, text, x, y, font, { align = "center", spacing = 0, size = 0 } = {}) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing}px`;
  const m = ctx.measureText(text);
  const h = size || 60;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillText(text, x + 1, y + 3);
  ctx.fillStyle = gold(ctx, x - m.width / 2, y - h, x + m.width / 2, y);
  ctx.fillText(text, x, y);
  ctx.restore();
}

function inkText(ctx, text, x, y, font, color = "#2b2118", { align = "center", spacing = 0, baseline = "alphabetic" } = {}) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function paragraph(ctx, text, x, y, maxWidth, lh, { font, color = "#2e241a", align = "left", dropCap = null } = {}) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  let body = text;
  let indentLines = 0;
  let indent = 0;
  if (dropCap) {
    const first = text[0];
    body = text.slice(1);
    ctx.save();
    ctx.font = `600 ${lh * 2.9}px ${FONTS.display}`;
    ctx.fillStyle = dropCap;
    ctx.fillText(first, x, y + lh * 1.75);
    indent = ctx.measureText(first).width + 10;
    ctx.restore();
    indentLines = 3;
  }
  const words = body.split(/\s+/);
  let line = "";
  let n = 0;
  const widthFor = (i) => maxWidth - (i < indentLines ? indent : 0);
  const flush = (txt) => {
    const ox = n < indentLines ? indent : 0;
    const tx = align === "center" ? x + maxWidth / 2 : x + ox;
    ctx.fillText(txt, tx, y + n * lh);
    n++;
  };
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > widthFor(n) && line) {
      flush(line);
      line = w;
    } else line = test;
  }
  if (line) flush(line);
  ctx.restore();
  return y + n * lh;
}

function goldBorder(ctx, w, h, inset = 44) {
  ctx.save();
  ctx.strokeStyle = gold(ctx, 0, 0, w, h);
  ctx.lineWidth = 4;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(inset + 12, inset + 12, w - (inset + 12) * 2, h - (inset + 12) * 2);
  ctx.fillStyle = gold(ctx, 0, 0, w, h);
  const corners = [
    [inset, inset],
    [w - inset, inset],
    [inset, h - inset],
    [w - inset, h - inset],
  ];
  for (const [x, y] of corners) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  }
  ctx.restore();
}

function inkBorder(ctx, w, h, inset, color = "rgba(60,40,22,0.75)") {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(inset + 8, inset + 8, w - (inset + 8) * 2, h - (inset + 8) * 2);
  ctx.restore();
}

function fleuron(ctx, cx, cy, width, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, cy);
  ctx.lineTo(cx - 16, cy);
  ctx.moveTo(cx + 16, cy);
  ctx.lineTo(cx + width / 2, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy);
  ctx.lineTo(cx, cy - 8);
  ctx.lineTo(cx + 12, cy);
  ctx.lineTo(cx, cy + 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - width / 2 - 5, cy, 2.5, 0, Math.PI * 2);
  ctx.arc(cx + width / 2 + 5, cy, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function archPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

// Layered engraved mountain range, drawn in a single ink colour.
function engravedMountains(ctx, x, y, w, h, { ink, ground, seed = 7, sun = true, stars = false, hatchSky = true, snow = null }) {
  const r = rng(seed);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  if (hatchSky) {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    for (let yy = y + 10; yy < y + h * 0.62; yy += 7) {
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.lineTo(x + w, yy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  if (stars) {
    for (let i = 0; i < 26; i++) {
      const sx = x + r() * w;
      const sy = y + r() * h * 0.4;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.8 + r() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sun) {
    const sx = x + w * 0.68;
    const sy = y + h * 0.3;
    const sr = Math.min(w, h) * 0.085;
    ctx.save();
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.arc(sx, sy, sr + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * (sr + 8), sy + Math.sin(a) * (sr + 8));
      ctx.lineTo(sx + Math.cos(a) * (sr + (i % 2 ? 16 : 26)), sy + Math.sin(a) * (sr + (i % 2 ? 16 : 26)));
      ctx.stroke();
    }
  }

  const layers = 4;
  for (let L = 0; L < layers; L++) {
    const n = noise1D(seed * 13 + L * 7);
    const base = y + h * (0.42 + L * 0.13);
    const amp = h * (0.34 - L * 0.06);
    const freq = 3.2 + L * 1.6;
    const ridge = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      let v = 0;
      let a = 1;
      let f = freq;
      for (let o = 0; o < 4; o++) {
        v += (1 - Math.abs(n(t * f + o * 31.7))) * a;
        a *= 0.5;
        f *= 2.1;
      }
      v = v / 1.9;
      const peak = L === 0 ? Math.exp(-Math.pow((t - 0.42) / 0.16, 2)) * 0.5 : 0;
      ridge.push([x + t * w, base - (v * 0.75 + peak) * amp]);
    }
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (const [px, py] of ridge) ctx.lineTo(px, py);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = ground;
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4 - L * 0.2;
    ctx.beginPath();
    ridge.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.75;
    for (let i = 1; i < ridge.length - 1; i++) {
      const [px, py] = ridge[i];
      const slope = ridge[i + 1][1] - ridge[i - 1][1];
      if (slope > 1.2 && i % 2 === 0) {
        const len = Math.min(h * 0.16, 6 + slope * 7);
        ctx.beginPath();
        ctx.moveTo(px, py + 3);
        ctx.lineTo(px - len * 0.25, py + len);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if (snow && L === 0) {
      ctx.strokeStyle = snow;
      ctx.lineWidth = 2;
      for (let i = 2; i < ridge.length - 2; i++) {
        const [px, py] = ridge[i];
        if (py < base - amp * 0.62 && i % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(px, py + 2);
          ctx.lineTo(px + 3, py + 10);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = ink;
    }

    if (L === layers - 1) {
      for (let i = 0; i < 34; i++) {
        const tx = x + r() * w;
        const idx = Math.min(160, Math.max(0, Math.round(((tx - x) / w) * 160)));
        const ty = ridge[idx][1] + 8 + r() * h * 0.08;
        const th = 12 + r() * 16;
        ctx.beginPath();
        ctx.moveTo(tx, ty - th);
        ctx.lineTo(tx - th * 0.32, ty);
        ctx.lineTo(tx + th * 0.32, ty);
        ctx.closePath();
        ctx.fillStyle = ink;
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Painterly "photograph" of mountains at golden hour.
function mountainPhoto(ctx, x, y, w, h, seed = 11, palette = {}) {
  const p = {
    top: "#2c3d6b",
    mid: "#e98e5c",
    low: "#f6cf8f",
    far: "#8d6f8f",
    near: "#2c2537",
    water: "#3b3550",
    ...palette,
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const horizon = y + h * 0.62;
  const sky = ctx.createLinearGradient(0, y, 0, horizon);
  sky.addColorStop(0, p.top);
  sky.addColorStop(0.6, p.mid);
  sky.addColorStop(1, p.low);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, horizon - y);
  const sx = x + w * 0.62;
  const sun = ctx.createRadialGradient(sx, horizon - h * 0.08, 0, sx, horizon - h * 0.08, w * 0.45);
  sun.addColorStop(0, "rgba(255,240,200,0.95)");
  sun.addColorStop(0.08, "rgba(255,220,160,0.7)");
  sun.addColorStop(1, "rgba(255,180,120,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(x, y, w, h);

  const ridges = [];
  const cols = [p.far, shade(p.far, -0.25), shade(p.near, 0.1), p.near];
  for (let L = 0; L < 4; L++) {
    const n = noise1D(seed + L * 17);
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      let v = 0;
      let a = 1;
      let f = 2.2 + L;
      for (let o = 0; o < 4; o++) {
        v += (1 - Math.abs(n(t * f + o * 9.1))) * a;
        a *= 0.5;
        f *= 2;
      }
      pts.push([x + t * w, horizon - (v / 1.9) * h * (0.36 - L * 0.07) + L * h * 0.03]);
    }
    ridges.push(pts);
    ctx.beginPath();
    ctx.moveTo(x, horizon + 2);
    pts.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(x + w, horizon + 2);
    ctx.closePath();
    ctx.fillStyle = cols[L];
    ctx.fill();
    if (L === 0) {
      ctx.fillStyle = "rgba(255,240,230,0.55)";
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        const yy = py + 6 + Math.sin(i) * 2;
        i ? ctx.lineTo(px, yy) : ctx.moveTo(px, yy);
      });
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fill();
    }
  }
  const water = ctx.createLinearGradient(0, horizon, 0, y + h);
  water.addColorStop(0, shade(p.low, -0.15));
  water.addColorStop(0.3, p.water);
  water.addColorStop(1, shade(p.water, -0.4));
  ctx.fillStyle = water;
  ctx.fillRect(x, horizon, w, y + h - horizon);
  ctx.globalAlpha = 0.35;
  ctx.save();
  ctx.translate(0, horizon * 2 + 4);
  ctx.scale(1, -1);
  ridges.forEach((pts, L) => {
    ctx.beginPath();
    ctx.moveTo(x, horizon);
    pts.forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.lineTo(x + w, horizon);
    ctx.closePath();
    ctx.fillStyle = cols[L];
    ctx.fill();
  });
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,230,190,0.35)";
  ctx.lineWidth = 1.5;
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const yy = horizon + 6 + r() * (y + h - horizon - 10);
    const len = 20 + r() * 80;
    const xx = sx - len / 2 + (r() - 0.5) * w * 0.3;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx + len, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/* Portfolio plates (placeholder artwork) */

const ART = {
  brand(ctx, x, y, w, h, accent) {
    const cw = w / 2;
    const ch = h / 2;
    ctx.save();
    ctx.strokeStyle = "rgba(60,40,22,0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x + cw, y);
    ctx.lineTo(x + cw, y + h);
    ctx.moveTo(x, y + ch);
    ctx.lineTo(x + w, y + ch);
    ctx.stroke();

    const cx = x + cw / 2;
    const cy = y + ch / 2;
    const R = Math.min(cw, ch) * 0.34;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4ead3";
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.75, cy + R * 0.42);
    ctx.lineTo(cx - R * 0.2, cy - R * 0.38);
    ctx.lineTo(cx + R * 0.08, cy + R * 0.02);
    ctx.lineTo(cx + R * 0.3, cy - R * 0.2);
    ctx.lineTo(cx + R * 0.75, cy + R * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f4ead3";
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.1, cy + R * 0.85);
    ctx.bezierCurveTo(cx + R * 0.4, cy + R * 0.6, cx - R * 0.5, cy + R * 0.5, cx, cy + R * 0.12);
    ctx.stroke();
    ctx.setLineDash([]);

    inkText(ctx, "WAYFINDING", x + cw * 1.5, y + ch * 0.48, `700 ${cw * 0.1}px ${FONTS.caps}`, "#2b2118", { spacing: 4 });
    inkText(ctx, "trail collective", x + cw * 1.5, y + ch * 0.66, `italic 500 ${cw * 0.1}px ${FONTS.display}`, accent);
    ctx.fillStyle = "#2b2118";
    ctx.fillRect(x + cw * 1.2, y + ch * 0.76, cw * 0.6, 2);

    const sw = ["#2b2118", accent, "#c8a25a", "#5e6b4e", "#e9dcc0"];
    sw.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + cw * (0.16 + i * 0.17), y + ch * 1.5, cw * 0.072, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(60,40,22,0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    inkText(ctx, "Aa", x + cw * 1.5, y + ch * 1.6, `600 ${ch * 0.44}px ${FONTS.display}`, "#2b2118");
    inkText(ctx, "Cormorant · Cinzel", x + cw * 1.5, y + ch * 1.86, `italic 400 ${cw * 0.075}px ${FONTS.body}`, "rgba(43,33,24,0.7)");
    ctx.restore();
  },

  editorial(ctx, x, y, w, h, accent) {
    ctx.save();
    const pw = w * 0.46;
    const ph = h * 0.82;
    const py = y + (h - ph) / 2;
    ctx.fillStyle = "rgba(60,40,20,0.18)";
    ctx.fillRect(x + w * 0.04 + 6, py + 8, pw * 2, ph);
    ctx.fillStyle = "#fbf6ea";
    ctx.fillRect(x + w * 0.04, py, pw, ph);
    ctx.fillRect(x + w * 0.04 + pw, py, pw, ph);
    const g = ctx.createLinearGradient(x + w * 0.04 + pw - 20, 0, x + w * 0.04 + pw + 20, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, "rgba(0,0,0,0.15)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x + w * 0.04 + pw - 20, py, 40, ph);

    const lx = x + w * 0.04 + pw * 0.1;
    inkText(ctx, "Field", lx, py + ph * 0.17, `italic 600 ${pw * 0.2}px ${FONTS.display}`, "#1d2a3c", { align: "left" });
    inkText(ctx, "Notes", lx, py + ph * 0.3, `italic 600 ${pw * 0.2}px ${FONTS.display}`, accent, { align: "left" });
    ctx.fillStyle = "rgba(40,40,50,0.35)";
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < 16; i++) {
        const lw = pw * 0.36 * (i % 5 === 4 ? 0.6 : 1);
        ctx.fillRect(lx + c * pw * 0.42, py + ph * 0.4 + i * ph * 0.033, lw, 3);
      }
    }
    const rx = x + w * 0.04 + pw * 1.08;
    mountainPhoto(ctx, rx, py + ph * 0.08, pw * 0.84, ph * 0.56, 41, {
      top: "#36507a",
      mid: "#9fb6c9",
      low: "#e9eef0",
      far: "#7d8fa6",
      near: "#26364c",
      water: "#3b5068",
    });
    ctx.fillStyle = "rgba(40,40,50,0.35)";
    for (let i = 0; i < 6; i++) ctx.fillRect(rx, py + ph * 0.7 + i * ph * 0.035, pw * 0.84 * (i === 5 ? 0.5 : 1), 3);
    inkText(ctx, "AUTUMN ISSUE", rx, py + ph * 0.93, `600 ${pw * 0.05}px ${FONTS.caps}`, accent, { align: "left", spacing: 3 });
    ctx.restore();
  },

  app(ctx, x, y, w, h, accent) {
    ctx.save();
    const phone = (px, py, pw, ph, variant) => {
      const r = pw * 0.14;
      ctx.fillStyle = "rgba(60,40,20,0.2)";
      ctx.beginPath();
      ctx.roundRect(px + 8, py + 10, pw, ph, r);
      ctx.fill();
      ctx.fillStyle = "#1e1a17";
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, r);
      ctx.fill();
      const ix = px + pw * 0.05;
      const iy = py + pw * 0.05;
      const iw = pw * 0.9;
      const ih = ph - pw * 0.1;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ix, iy, iw, ih, r * 0.8);
      ctx.clip();
      ctx.fillStyle = "#f7f1e3";
      ctx.fillRect(ix, iy, iw, ih);
      if (variant === 0) {
        ctx.strokeStyle = "rgba(120,140,110,0.45)";
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 9; k++) {
          ctx.beginPath();
          ctx.ellipse(ix + iw * 0.55, iy + ih * 0.42, iw * (0.12 + k * 0.07), ih * (0.06 + k * 0.035), 0.3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(ix + iw * 0.15, iy + ih * 0.7);
        ctx.bezierCurveTo(ix + iw * 0.4, iy + ih * 0.5, ix + iw * 0.3, iy + ih * 0.3, ix + iw * 0.78, iy + ih * 0.2);
        ctx.stroke();
        ctx.setLineDash([]);
        [[0.15, 0.7], [0.78, 0.2], [0.42, 0.42]].forEach(([a, b]) => {
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(ix + iw * a, iy + ih * b, iw * 0.045, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(ix + iw * a, iy + ih * b, iw * 0.018, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.roundRect(ix + iw * 0.06, iy + ih * 0.78, iw * 0.88, ih * 0.17, 14);
        ctx.fill();
        inkText(ctx, "Bookshop stop", ix + iw * 0.12, iy + ih * 0.85, `600 ${iw * 0.075}px ${FONTS.body}`, "#2b2118", { align: "left" });
        inkText(ctx, "12 min · scenic route", ix + iw * 0.12, iy + ih * 0.91, `italic 400 ${iw * 0.06}px ${FONTS.body}`, "rgba(43,33,24,0.6)", { align: "left" });
      } else {
        inkText(ctx, "Thaw", ix + iw * 0.08, iy + ih * 0.11, `italic 600 ${iw * 0.16}px ${FONTS.display}`, accent, { align: "left" });
        inkText(ctx, "Slow days ahead", ix + iw * 0.08, iy + ih * 0.16, `400 ${iw * 0.065}px ${FONTS.body}`, "rgba(43,33,24,0.65)", { align: "left" });
        for (let k = 0; k < 4; k++) {
          const cy = iy + ih * (0.22 + k * 0.19);
          ctx.fillStyle = k === 0 ? accent : "#fff";
          ctx.beginPath();
          ctx.roundRect(ix + iw * 0.06, cy, iw * 0.88, ih * 0.16, 14);
          ctx.fill();
          ctx.fillStyle = k === 0 ? "rgba(255,255,255,0.85)" : "rgba(43,33,24,0.3)";
          ctx.fillRect(ix + iw * 0.12, cy + ih * 0.05, iw * 0.5, 5);
          ctx.fillRect(ix + iw * 0.12, cy + ih * 0.09, iw * 0.34, 4);
        }
      }
      ctx.restore();
    };
    const pw = Math.min(w * 0.4, h * 0.46);
    const ph = pw * 2.05;
    phone(x + w * 0.08, y + (h - ph) / 2 + h * 0.04, pw, ph, 1);
    phone(x + w * 0.52, y + (h - ph) / 2 - h * 0.04, pw, ph, 0);
    ctx.restore();
  },

  photo(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = "rgba(60,40,20,0.22)";
    ctx.fillRect(x + 8, y + 10, w, h);
    ctx.fillStyle = "#fbf8f1";
    ctx.fillRect(x, y, w, h);
    const m = w * 0.05;
    mountainPhoto(ctx, x + m, y + m, w - m * 2, h - m * 3.4, 23);
    inkText(ctx, "Lake Louise, first light", x + m, y + h - m * 0.9, `italic 400 ${w * 0.045}px ${FONTS.body}`, "rgba(43,33,24,0.75)", { align: "left" });
    inkText(ctx, "No. 07", x + w - m, y + h - m * 0.9, `500 ${w * 0.04}px ${FONTS.caps}`, "rgba(43,33,24,0.75)", { align: "right" });
    ctx.restore();
  },
};

/* Book surfaces */

export const PAGE_W = 768;
export const PAGE_H = 1152;

export function heroFrontCover(author, cloth) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  clothFill(ctx, w, h, cloth, 9);
  goldBorder(ctx, w, h, 40);

  foilText(ctx, author.first.toUpperCase(), w / 2, 190, `700 92px ${FONTS.caps}`, { spacing: 14, size: 92 });
  foilText(ctx, author.last.toUpperCase(), w / 2, 292, `700 92px ${FONTS.caps}`, { spacing: 14, size: 92 });
  fleuron(ctx, w / 2, 336, 300, "#d8b56a");

  const ax = 164;
  const ay = 380;
  const aw = w - ax * 2;
  const ah = 560;
  ctx.save();
  archPath(ctx, ax, ay, aw, ah);
  ctx.clip();
  engravedMountains(ctx, ax, ay, aw, ah, { ink: "#d9b768", ground: cloth, seed: 4, stars: true, snow: "#f2dfa8" });
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = gold(ctx, ax, ay, ax + aw, ay + ah);
  ctx.lineWidth = 5;
  archPath(ctx, ax, ay, aw, ah);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  archPath(ctx, ax - 12, ay - 12, aw + 24, ah + 24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax + aw / 2, ay);
  ctx.lineTo(ax + aw / 2, ay + aw / 2 - 10);
  ctx.stroke();
  ctx.restore();

  foilText(ctx, "Welcome to my classroom!", w / 2, 1012, `italic 500 44px ${FONTS.display}`, { size: 44 });
  foilText(ctx, "VOLUME I  ·  MMXXVI", w / 2, 1062, `500 22px ${FONTS.caps}`, { spacing: 6, size: 22 });
  return c;
}

export function heroBackCover(author, cloth, photo) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  clothFill(ctx, w, h, cloth, 19);
  goldBorder(ctx, w, h, 40);

  foilText(ctx, "About the Author", w / 2, 150, `italic 600 66px ${FONTS.display}`, { size: 66 });
  fleuron(ctx, w / 2, 184, 240, "#d8b56a");

  const px = 224;
  const py = 216;
  const pw = w - px * 2;
  const ph = 400;
  ctx.save();
  archPath(ctx, px, py, pw, ph);
  ctx.clip();
  if (photo) {
    const fr = pw / ph;
    const sw = Math.min(photo.width, photo.height * fr) * 0.92;
    const sh = sw / fr;
    const sx = Math.max(0, Math.min(photo.width - sw, (photo.width - sw) / 2));
    const sy = Math.max(0, Math.min(photo.height - sh, photo.height * 0.06));
    ctx.drawImage(photo, sx, sy, sw, sh, px, py, pw, ph);
  } else {
    ctx.fillStyle = shade(cloth, 0.3);
    ctx.fillRect(px, py, pw, ph);
  }
  const tone = ctx.createLinearGradient(0, py, 0, py + ph);
  tone.addColorStop(0, "rgba(255,220,160,0.06)");
  tone.addColorStop(1, "rgba(40,25,10,0.25)");
  ctx.fillStyle = tone;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = gold(ctx, px, py, px + pw, py + ph);
  ctx.lineWidth = 6;
  archPath(ctx, px, py, pw, ph);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  archPath(ctx, px - 12, py - 12, pw + 24, ph + 24);
  ctx.stroke();
  ctx.restore();

  foilText(ctx, author.name.toUpperCase(), w / 2, 672, `600 26px ${FONTS.caps}`, { spacing: 8, size: 26 });
  paragraph(ctx, author.shortBio, 92, 724, w - 184, 38, {
    font: `400 28px ${FONTS.body}`,
    color: "#efe4c8",
    align: "center",
  });

  let by = 900;
  author.blurbs.slice(0, 1).forEach((b) => {
    by = paragraph(ctx, `“${b.quote}”`, 110, by, w - 220, 32, {
      font: `italic 500 26px ${FONTS.display}`,
      color: "#d8c08a",
      align: "center",
    });
    inkText(ctx, `— ${b.by}`, w / 2, by + 4, `500 18px ${FONTS.caps}`, "#bfa46e", { spacing: 3 });
  });

  const bx = w - 92 - 170;
  const byy = h - 92 - 92;
  ctx.fillStyle = "#f4ecd8";
  ctx.fillRect(bx, byy, 170, 92);
  const r = rng(77);
  ctx.fillStyle = "#1c1814";
  let xx = bx + 12;
  while (xx < bx + 158) {
    const bw = r() > 0.6 ? 3 : 1.5;
    ctx.fillRect(xx, byy + 10, bw, 58);
    xx += bw + 1.5 + r() * 2.5;
  }
  inkText(ctx, "978-1-AM-2026", bx + 85, byy + 85, `500 14px ${FONTS.body}`, "#1c1814", { spacing: 1 });

  engravedMountains(ctx, 96, h - 180, 150, 70, { ink: "#d9b768", ground: cloth, seed: 2, sun: false, hatchSky: false });
  inkText(ctx, "MERKLEY & CO.", 171, h - 94, `600 16px ${FONTS.caps}`, "#d9b768", { spacing: 3 });
  return c;
}

export function spine(title, sub, cloth, { numeral = null, width = 1152, height = 188, seed = 3 } = {}) {
  const [c, ctx] = make(width, height);
  clothFill(ctx, width, height, cloth, seed);
  ctx.save();
  const g = gold(ctx, 0, 0, 0, height);
  ctx.fillStyle = g;
  for (const x of [46, 62, width - 66, width - 50]) ctx.fillRect(x, 10, x === 46 || x === width - 66 ? 6 : 2, height - 20);
  ctx.restore();
  let x0 = 120;
  if (numeral) {
    ctx.save();
    ctx.strokeStyle = gold(ctx, 0, 0, 0, height);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(150, height / 2, height * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    foilText(ctx, numeral, 150, height / 2 + 14, `700 40px ${FONTS.caps}`, { size: 40 });
    x0 = 220;
  }
  foilText(ctx, title.toUpperCase(), (x0 + width - 220) / 2 + 20, height / 2 + 20, `700 ${Math.round(height * 0.3)}px ${FONTS.caps}`, {
    spacing: 8,
    size: height * 0.3,
  });
  foilText(ctx, sub, width - 150, height / 2 + 12, `italic 600 ${Math.round(height * 0.2)}px ${FONTS.display}`, { size: 30 });
  return c;
}

export function projectCover(ch, author) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  clothFill(ctx, w, h, ch.cloth, ch.numeral.length * 31);
  goldBorder(ctx, w, h, 40);
  foilText(ctx, `CHAPTER ${ch.numeral}`, w / 2, 170, `600 30px ${FONTS.caps}`, { spacing: 10, size: 30 });
  fleuron(ctx, w / 2, 210, 220, "#d8b56a");
  ctx.save();
  ctx.font = `600 116px ${FONTS.display}`;
  const lines = wrap(ctx, ch.title, w - 200);
  ctx.restore();
  lines.forEach((l, i) => foilText(ctx, l, w / 2, 340 + i * 112, `600 116px ${FONTS.display}`, { size: 116 }));

  const cy = 700;
  const R = 150;
  ctx.save();
  ctx.strokeStyle = gold(ctx, w / 2 - R, cy - R, w / 2 + R, cy + R);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w / 2, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(w / 2, cy, R - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, cy, R - 16, 0, Math.PI * 2);
  ctx.clip();
  engravedMountains(ctx, w / 2 - R, cy - R, R * 2, R * 2, {
    ink: "#d9b768",
    ground: ch.cloth,
    seed: 5 + ch.numeral.length * 3,
    sun: ch.art !== "app",
    stars: ch.art === "photo",
  });
  ctx.restore();

  foilText(ctx, ch.role, w / 2, 940, `italic 500 38px ${FONTS.display}`, { size: 38 });
  foilText(ctx, author.name.toUpperCase(), w / 2, 1060, `600 24px ${FONTS.caps}`, { spacing: 8, size: 24 });
  return c;
}

export function plainCover(cloth, seed = 3) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  clothFill(ctx, PAGE_W, PAGE_H, cloth, seed);
  goldBorder(ctx, PAGE_W, PAGE_H, 40);
  engravedMountains(ctx, PAGE_W / 2 - 90, PAGE_H / 2 - 50, 180, 100, {
    ink: "#d9b768",
    ground: cloth,
    seed,
    sun: false,
    hatchSky: false,
  });
  foilText(ctx, "MERKLEY & CO.", PAGE_W / 2, PAGE_H / 2 + 100, `600 22px ${FONTS.caps}`, { spacing: 5, size: 22 });
  return c;
}

export function blankPage(gutter, seed = 2) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  paperFill(ctx, PAGE_W, PAGE_H, { gutter, seed });
  return c;
}

export function exLibrisPage(author) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  paperFill(ctx, w, h, { gutter: "left", seed: 31 });
  const bx = 150;
  const by = 260;
  const bw = w - 300;
  const bh = 600;
  ctx.fillStyle = "#efe2c3";
  ctx.fillRect(bx, by, bw, bh);
  inkBorder(ctx, bw, bh, 0, "rgba(70,45,24,0.8)");
  ctx.save();
  ctx.translate(bx, by);
  inkBorder(ctx, bw, bh, 14, "rgba(70,45,24,0.8)");
  inkText(ctx, "EX LIBRIS", bw / 2, 90, `700 38px ${FONTS.caps}`, "#3a2716", { spacing: 10 });
  ctx.save();
  archPath(ctx, 70, 120, bw - 140, 300);
  ctx.clip();
  engravedMountains(ctx, 70, 120, bw - 140, 300, { ink: "#3a2716", ground: "#efe2c3", seed: 8 });
  ctx.restore();
  ctx.strokeStyle = "#3a2716";
  ctx.lineWidth = 2;
  archPath(ctx, 70, 120, bw - 140, 300);
  ctx.stroke();
  inkText(ctx, author.name, bw / 2, 500, `400 58px ${FONTS.script}`, "#3a2716");
  inkText(ctx, "this book belongs to the curious", bw / 2, 548, `italic 400 22px ${FONTS.body}`, "rgba(58,39,22,0.75)");
  ctx.restore();
  return c;
}

export function titlePage(author) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  paperFill(ctx, w, h, { gutter: "right", seed: 41 });
  inkBorder(ctx, w, h, 70);
  inkText(ctx, author.first.toUpperCase(), w / 2, 300, `700 84px ${FONTS.caps}`, "#2b2118", { spacing: 12 });
  inkText(ctx, author.last.toUpperCase(), w / 2, 392, `700 84px ${FONTS.caps}`, "#2b2118", { spacing: 12 });
  fleuron(ctx, w / 2, 440, 300, "#6b4a2a");
  inkText(ctx, "Creating Experiences", w / 2, 520, `italic 500 52px ${FONTS.display}`, "#5a3a22");
  inkText(ctx, "Online Teaching Portfolio", w / 2, 568, `italic 400 28px ${FONTS.body}`, "rgba(43,33,24,0.75)");
  ctx.save();
  archPath(ctx, w / 2 - 110, 640, 220, 220);
  ctx.clip();
  engravedMountains(ctx, w / 2 - 110, 640, 220, 220, { ink: "#4a3320", ground: "#f2e7cf", seed: 12 });
  ctx.restore();
  ctx.strokeStyle = "#4a3320";
  ctx.lineWidth = 2;
  archPath(ctx, w / 2 - 110, 640, 220, 220);
  ctx.stroke();
  inkText(ctx, "THE READING ROOM PRESS", w / 2, 960, `600 20px ${FONTS.caps}`, "#3a2716", { spacing: 5 });
  inkText(ctx, "MMXXVI", w / 2, 996, `500 18px ${FONTS.caps}`, "rgba(58,39,22,0.7)", { spacing: 5 });
  return c;
}

export function contentsPage(chapters) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  paperFill(ctx, w, h, { gutter: "left", seed: 51 });
  inkText(ctx, "Contents", w / 2, 220, `italic 600 76px ${FONTS.display}`, "#2b2118");
  fleuron(ctx, w / 2, 262, 220, "#6b4a2a");
  const rows = [
    ["", "Prologue", "i"],
    ["", "About the Author", "back"],
    ...chapters.map((ch, i) => [ch.numeral, ch.title, String(12 + i * 24)]),
    ["", "Epilogue · Correspondence", "121"],
  ];
  const step = rows.length > 10 ? 48 : 78;
  const titleSize = rows.length > 10 ? 24 : 34;
  let y = rows.length > 10 ? 320 : 360;
  rows.forEach(([num, title, page]) => {
    ctx.save();
    ctx.font = `500 ${titleSize}px ${FONTS.display}`;
    ctx.fillStyle = "#2b2118";
    ctx.textAlign = "left";
    if (num) {
      ctx.font = `600 18px ${FONTS.caps}`;
      ctx.fillStyle = "#7a4a2a";
      ctx.fillText(num, 110, y);
    }
    ctx.font = `500 ${titleSize}px ${FONTS.display}`;
    ctx.fillStyle = "#2b2118";
    const label = title.length > 28 ? `${title.slice(0, 26)}…` : title;
    ctx.fillText(label, 170, y);
    const tw = ctx.measureText(label).width;
    ctx.textAlign = "right";
    ctx.font = `italic 400 22px ${FONTS.body}`;
    ctx.fillText(page, w - 110, y);
    const pw = ctx.measureText(page).width;
    ctx.fillStyle = "rgba(43,33,24,0.45)";
    for (let x = 170 + tw + 14; x < w - 110 - pw - 14; x += 12) ctx.fillRect(x, y - 4, 3, 3);
    ctx.restore();
    y += step;
  });
  inkText(ctx, "— scroll gently to turn the page —", w / 2, 1010, `italic 400 24px ${FONTS.body}`, "rgba(43,33,24,0.6)");
  return c;
}

export function halfTitlePage(author) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  paperFill(ctx, PAGE_W, PAGE_H, { gutter: "left", seed: 61 });
  inkText(ctx, "The Collected Works of", PAGE_W / 2, 470, `italic 400 34px ${FONTS.body}`, "rgba(43,33,24,0.75)");
  inkText(ctx, author.name.toUpperCase(), PAGE_W / 2, 530, `600 40px ${FONTS.caps}`, "#2b2118", { spacing: 8 });
  fleuron(ctx, PAGE_W / 2, 580, 180, "#6b4a2a");
  return c;
}

export function epigraphPage() {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  paperFill(ctx, PAGE_W, PAGE_H, { gutter: "right", seed: 71 });
  paragraph(ctx, "“to really make every student feel seen, cared about and safe.”", 140, 500, PAGE_W - 280, 50, {
    font: `italic 500 40px ${FONTS.display}`,
    color: "#3a2a1c",
    align: "center",
  });
  inkText(ctx, "— ALYSSA MERKLEY", PAGE_W / 2, 660, `500 20px ${FONTS.caps}`, "rgba(58,39,22,0.7)", { spacing: 5 });
  return c;
}

export function chapterOpener(ch) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  paperFill(ctx, w, PAGE_H, { gutter: "left", seed: 81 + ch.numeral.length });
  inkText(ctx, "CHAPTER", w / 2, 250, `600 30px ${FONTS.caps}`, "#5a3a22", { spacing: 14 });
  inkText(ctx, ch.numeral, w / 2, 500, `300 260px ${FONTS.display}`, ch.accent);
  fleuron(ctx, w / 2, 560, 260, "#6b4a2a");
  inkText(ctx, ch.title, w / 2, 680, `italic 600 92px ${FONTS.display}`, "#2b2118");
  paragraph(ctx, ch.subtitle, 130, 760, w - 260, 40, {
    font: `italic 400 32px ${FONTS.body}`,
    color: "rgba(43,33,24,0.75)",
    align: "center",
  });
  inkText(ctx, ch.year, w / 2, 1000, `500 22px ${FONTS.caps}`, "rgba(58,39,22,0.65)", { spacing: 6 });
  return c;
}

export function platePage(ch, index) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  paperFill(ctx, w, PAGE_H, { gutter: "right", seed: 91 + index });
  inkText(ctx, `PLATE ${ch.numeral}`, w / 2, 150, `600 24px ${FONTS.caps}`, "#5a3a22", { spacing: 10 });
  const x = 90;
  const y = 210;
  const aw = w - 180;
  const ah = 700;
  ART[ch.art](ctx, x, y, aw, ah, ch.accent);
  paragraph(ctx, `Fig. ${index + 1} — ${ch.subtitle}`, 110, 980, w - 220, 34, {
    font: `italic 400 26px ${FONTS.body}`,
    color: "rgba(43,33,24,0.75)",
    align: "center",
  });
  return c;
}

export function detailsPage(ch, index) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  paperFill(ctx, w, h, { gutter: "left", seed: 101 + index });
  inkText(ctx, ch.title.toUpperCase(), w / 2, 96, `500 18px ${FONTS.caps}`, "rgba(58,39,22,0.6)", { spacing: 6 });
  inkText(ctx, ch.title, 110, 230, `600 78px ${FONTS.display}`, "#2b2118", { align: "left" });
  ctx.fillStyle = ch.accent;
  ctx.fillRect(110, 262, 90, 4);

  const meta = [
    ["Role", ch.role],
    ["Year", ch.year],
    ["Medium", ch.medium],
  ];
  meta.forEach(([k, v], i) => {
    const y = 330 + i * 44;
    inkText(ctx, k.toUpperCase(), 110, y, `600 18px ${FONTS.caps}`, "rgba(58,39,22,0.65)", { align: "left", spacing: 4 });
    inkText(ctx, v, 260, y, `400 28px ${FONTS.body}`, "#2b2118", { align: "left" });
  });
  ctx.fillStyle = "rgba(58,39,22,0.3)";
  ctx.fillRect(110, 480, w - 220, 1.5);

  let y = 545;
  const pages = (ch.description || []).slice(0, 4);
  pages.forEach((p, i) => {
    if (y > h - 160) return;
    y = paragraph(ctx, p, 110, y, w - 220, 34, {
      font: `400 24px ${FONTS.body}`,
      color: "#2e241a",
      dropCap: i === 0 ? ch.accent : null,
    });
    y += i === 0 ? 28 : 18;
  });
  if ((ch.description || []).length > pages.length) {
    inkText(ctx, "— continued in the open volume —", w / 2, Math.min(y + 20, h - 110), `italic 400 22px ${FONTS.body}`, "rgba(58,39,22,0.65)");
  }
  inkText(ctx, ch.tags.join("  ·  ").toUpperCase(), w / 2, h - 90, `600 16px ${FONTS.caps}`, ch.accent, { spacing: 3 });
  inkText(ctx, String(13 + index * 24), w / 2, h - 55, `italic 400 22px ${FONTS.body}`, "rgba(58,39,22,0.6)");
  return c;
}

const TEXT_PAGE = { x: 110, lh: 34, size: 24, firstTop: 545, top: 190, bottom: PAGE_H - 130 };

// Paginates a chapter's paragraphs into book pages. Page 0 carries the title
// block, so its text starts lower. `paraPages[p][line]` is the page index of
// each wrapped line, used to turn the book to whatever is being read.
export function layoutChapterPages(ch, maxPages = 16) {
  const [, ctx] = make(8, 8);
  ctx.font = `400 ${TEXT_PAGE.size}px ${FONTS.body}`;
  const width = PAGE_W - TEXT_PAGE.x * 2;
  const pages = [[]];
  const paraPages = [];
  let y = TEXT_PAGE.firstTop;
  let truncated = false;
  (ch.description || []).forEach((p, pi) => {
    const lines = wrap(ctx, p, width);
    paraPages[pi] = [];
    for (const text of lines) {
      if (y > TEXT_PAGE.bottom) {
        if (pages.length >= maxPages) truncated = true;
        else {
          pages.push([]);
          y = TEXT_PAGE.top;
        }
      }
      if (!truncated) pages[pages.length - 1].push({ text, y });
      paraPages[pi].push(pages.length - 1);
      y += TEXT_PAGE.lh;
    }
    y += 18;
  });
  return { pages, paraPages, truncated };
}

export function chapterTextPage(ch, index, layout, k) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  const right = k % 2 === 0;
  paperFill(ctx, w, h, { gutter: right ? "left" : "right", seed: 101 + index * 13 + k });
  inkText(ctx, (right ? ch.title : "ALYSSA MERKLEY").toUpperCase(), w / 2, 96, `500 18px ${FONTS.caps}`, "rgba(58,39,22,0.6)", { spacing: 6 });
  if (k === 0) {
    inkText(ctx, ch.title, 110, 230, `600 78px ${FONTS.display}`, "#2b2118", { align: "left" });
    ctx.fillStyle = ch.accent;
    ctx.fillRect(110, 262, 90, 4);
    [
      ["Role", ch.role],
      ["Year", ch.year],
      ["Medium", ch.medium],
    ].forEach(([key, v], i) => {
      const y = 330 + i * 44;
      inkText(ctx, key.toUpperCase(), 110, y, `600 18px ${FONTS.caps}`, "rgba(58,39,22,0.65)", { align: "left", spacing: 4 });
      inkText(ctx, v, 260, y, `400 28px ${FONTS.body}`, "#2b2118", { align: "left" });
    });
    ctx.fillStyle = "rgba(58,39,22,0.3)";
    ctx.fillRect(110, 480, w - 220, 1.5);
  }
  ctx.font = `400 ${TEXT_PAGE.size}px ${FONTS.body}`;
  ctx.fillStyle = "#2e241a";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  for (const line of layout.pages[k]) ctx.fillText(line.text, TEXT_PAGE.x, line.y);
  const last = k === layout.pages.length - 1;
  if (last && layout.truncated) {
    inkText(ctx, "— continued in the open panel —", w / 2, h - 110, `italic 400 22px ${FONTS.body}`, "rgba(58,39,22,0.65)");
  }
  if (last) inkText(ctx, ch.tags.join("  ·  ").toUpperCase(), w / 2, h - 82, `600 16px ${FONTS.caps}`, ch.accent, { spacing: 3 });
  inkText(ctx, String(13 + index * 24 + k), w / 2, h - 50, `italic 400 22px ${FONTS.body}`, "rgba(58,39,22,0.6)");
  return c;
}

export function pageEdges() {
  const [c, ctx] = make(64, 256);
  ctx.fillStyle = "#efe3c8";
  ctx.fillRect(0, 0, 64, 256);
  const r = rng(5);
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = `rgba(120,90,50,${0.08 + r() * 0.14})`;
    ctx.fillRect(0, y, 64, 1);
  }
  return c;
}

/* Room surfaces */

export function woodGrain(base = "#5a3a22", { w = 512, h = 512, seed = 3, planks = 0, contrast = 1 } = {}) {
  const [c, ctx] = make(w, h);
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const rows = planks || 1;
  const ph = h / rows;
  for (let p = 0; p < rows; p++) {
    const tint = (r() - 0.5) * 0.18 * contrast;
    ctx.fillStyle = tint > 0 ? `rgba(255,220,170,${tint})` : `rgba(0,0,0,${-tint})`;
    ctx.fillRect(0, p * ph, w, ph);
    const n = noise1D(seed + p * 11);
    for (let i = 0; i < 26; i++) {
      const yy = p * ph + r() * ph;
      ctx.strokeStyle = r() > 0.5 ? `rgba(30,15,5,${0.12 * contrast})` : `rgba(255,210,150,${0.06 * contrast})`;
      ctx.lineWidth = 0.8 + r() * 1.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const yv = yy + n(x * 0.012 + i) * ph * 0.08;
        x ? ctx.lineTo(x, yv) : ctx.moveTo(x, yv);
      }
      ctx.stroke();
    }
    if (planks) {
      ctx.fillStyle = "rgba(15,8,3,0.55)";
      ctx.fillRect(0, p * ph, w, 2);
      const seam = r() * w;
      ctx.fillRect(seam, p * ph, 2, ph);
    }
  }
  return c;
}

export function plaster(base = "#d9cdb4") {
  const [c, ctx] = make(512, 512);
  const r = rng(13);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const rad = 30 + r() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() > 0.5;
    g.addColorStop(0, dark ? "rgba(90,70,40,0.06)" : "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.05)";
    ctx.fillRect(r() * 512, r() * 512, 2, 2);
  }
  return c;
}

export function rug() {
  const w = 1024;
  const h = 680;
  const [c, ctx] = make(w, h);
  ctx.fillStyle = "#5b1e1e";
  ctx.fillRect(0, 0, w, h);
  const bands = [
    [0, "#2a1414"],
    [18, "#c49a52"],
    [26, "#2b3b4f"],
    [70, "#c49a52"],
    [76, "#6e2424"],
  ];
  bands.forEach(([inset, col]) => {
    ctx.fillStyle = col;
    ctx.fillRect(inset, inset, w - inset * 2, h - inset * 2);
  });
  ctx.strokeStyle = "rgba(230,190,120,0.55)";
  ctx.lineWidth = 3;
  for (let x = 40; x < w - 30; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.lineTo(x + 14, 48);
    ctx.lineTo(x + 28, 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, h - 34);
    ctx.lineTo(x + 14, h - 48);
    ctx.lineTo(x + 28, h - 34);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.strokeStyle = "#c49a52";
  ctx.fillStyle = "#2b3b4f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-230, 0);
  ctx.lineTo(0, -170);
  ctx.lineTo(230, 0);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c49a52";
  ctx.beginPath();
  ctx.moveTo(-90, 0);
  ctx.lineTo(0, -66);
  ctx.lineTo(90, 0);
  ctx.lineTo(0, 66);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const r = rng(9);
  for (let i = 0; i < 30000; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(r() * w, r() * h, 2, 2);
  }
  return c;
}

export function spineBands() {
  const [c, ctx] = make(64, 256);
  ctx.fillStyle = "#b9b2a6";
  ctx.fillRect(0, 0, 64, 256);
  const r = rng(17);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)";
    ctx.fillRect(r() * 64, r() * 256, 2, 1);
  }
  ctx.fillStyle = "#fff6dc";
  for (const y of [18, 26, 228, 236]) ctx.fillRect(0, y, 64, y === 18 || y === 236 ? 4 : 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(10, 70, 44, 44);
  ctx.fillStyle = "rgba(255,246,220,0.6)";
  ctx.fillRect(16, 84, 32, 3);
  ctx.fillRect(20, 94, 24, 3);
  return c;
}

export function globeMap() {
  const [c, ctx] = make(512, 256);
  ctx.fillStyle = "#d9c79a";
  ctx.fillRect(0, 0, 512, 256);
  const n = noise1D(3);
  const n2 = noise1D(9);
  const img = ctx.getImageData(0, 0, 512, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 512; x++) {
      const v = n(x * 0.02 + n2(y * 0.03) * 3) * 0.6 + n2(x * 0.05 + y * 0.04) * 0.4 + Math.sin(y * 0.05) * 0.1;
      const i = (y * 512 + x) * 4;
      if (v > 0.12) {
        img.data[i] = 120;
        img.data[i + 1] = 110;
        img.data[i + 2] = 70;
      } else {
        img.data[i] = 190;
        img.data[i + 1] = 172;
        img.data[i + 2] = 128;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = "rgba(80,50,20,0.4)";
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  return c;
}

/* Encyclopedia — The Trail */

const ENCY_CLOTH = "#1a2a22";

export function encyclopediaCover(author) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  clothFill(ctx, w, h, ENCY_CLOTH, 44);
  goldBorder(ctx, w, h, 36);
  foilText(ctx, "THE TRAIL", w / 2, 220, `700 72px ${FONTS.caps}`, { spacing: 10, size: 72 });
  foilText(ctx, "SO FAR", w / 2, 300, `700 72px ${FONTS.caps}`, { spacing: 10, size: 72 });
  fleuron(ctx, w / 2, 360, 280, "#d8b56a");
  ctx.save();
  archPath(ctx, w / 2 - 140, 420, 280, 320);
  ctx.clip();
  engravedMountains(ctx, w / 2 - 140, 420, 280, 320, {
    ink: "#d9b768",
    ground: ENCY_CLOTH,
    seed: 17,
    stars: false,
  });
  ctx.restore();
  ctx.strokeStyle = gold(ctx, 0, 0, w, h);
  ctx.lineWidth = 4;
  archPath(ctx, w / 2 - 140, 420, 280, 320);
  ctx.stroke();
  foilText(ctx, "AN ENCYCLOPEDIA OF EXPERIENCE", w / 2, 820, `600 22px ${FONTS.caps}`, { spacing: 4, size: 22 });
  foilText(ctx, author.name.toUpperCase(), w / 2, 980, `600 28px ${FONTS.caps}`, { spacing: 6, size: 28 });
  foilText(ctx, "CREATING EXPERIENCES · VOL. I", w / 2, 1040, `500 18px ${FONTS.caps}`, { spacing: 3, size: 18 });
  return c;
}

export function encyclopediaSpine() {
  return spine("The Trail So Far", "Encyc.", ENCY_CLOTH, { seed: 55, height: 220 });
}

export function encyclopediaPage(author, side = "left") {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  paperFill(ctx, w, h, { gutter: side === "left" ? "left" : "right", seed: side === "left" ? 201 : 202 });
  inkBorder(ctx, w, h, 48, "rgba(40,60,45,0.55)");
  inkText(ctx, "ENCYCLOPÆDIA", w / 2, 100, `600 18px ${FONTS.caps}`, "#3a4a38", { spacing: 8 });
  inkText(ctx, "The Trail So Far", w / 2, 160, `italic 600 52px ${FONTS.display}`, "#1f2a1c");
  fleuron(ctx, w / 2, 200, 200, "#5a6b4e");

  if (side === "left") {
    inkText(ctx, "Entries on the path into teaching", w / 2, 260, `italic 400 24px ${FONTS.body}`, "rgba(40,50,35,0.7)");
    let y = 320;
    author.trail.forEach((t, i) => {
      if (i > 2) return;
      inkText(ctx, String(i + 1).padStart(2, "0"), 90, y, `600 22px ${FONTS.caps}`, "#5a6b4e", { align: "left" });
      inkText(ctx, t.title, 140, y, `600 28px ${FONTS.display}`, "#1f2a1c", { align: "left" });
      inkText(ctx, t.role, 140, y + 32, `italic 400 20px ${FONTS.body}`, "rgba(40,50,35,0.75)", { align: "left" });
      y = paragraph(ctx, t.body, 140, y + 70, w - 250, 30, {
        font: `400 22px ${FONTS.body}`,
        color: "#2a3228",
      });
      y += 36;
    });
  } else {
    let y = 280;
    author.trail.forEach((t, i) => {
      if (i < 3) return;
      inkText(ctx, String(i + 1).padStart(2, "0"), 90, y, `600 22px ${FONTS.caps}`, "#5a6b4e", { align: "left" });
      inkText(ctx, t.title, 140, y, `600 28px ${FONTS.display}`, "#1f2a1c", { align: "left" });
      inkText(ctx, t.role, 140, y + 32, `italic 400 20px ${FONTS.body}`, "rgba(40,50,35,0.75)", { align: "left" });
      y = paragraph(ctx, t.body, 140, y + 70, w - 250, 30, {
        font: `400 22px ${FONTS.body}`,
        color: "#2a3228",
      });
      y += 36;
    });
    inkText(ctx, "Education", 90, Math.max(y + 20, 860), `600 20px ${FONTS.caps}`, "#5a6b4e", { align: "left", spacing: 4 });
    author.education.forEach((e, i) => {
      const ey = Math.max(y + 60, 900) + i * 70;
      inkText(ctx, e.school, 90, ey, `600 26px ${FONTS.display}`, "#1f2a1c", { align: "left" });
      inkText(ctx, e.detail, 90, ey + 28, `400 18px ${FONTS.body}`, "rgba(40,50,35,0.75)", { align: "left" });
    });
  }
  return c;
}

// Entries in the same order the encyclopedia panel lists them, so a panel
// item index maps straight to a page.
export function encyclopediaEntries(author) {
  const entries = author.trail.map((t, i) => ({
    kind: "trail",
    num: String(i + 1).padStart(2, "0"),
    title: t.title,
    sub: t.role,
    when: t.when,
    body: t.body,
    section: i === 0 ? "Experience" : null,
  }));
  (author.education || []).forEach((e, i) =>
    entries.push({ kind: "row", title: e.school, sub: e.detail, when: e.when, section: i === 0 ? "Education" : null })
  );
  (author.certifications || []).forEach((c, i) =>
    entries.push({ kind: "row", title: c.name, when: c.when, section: i === 0 ? "Certifications" : null })
  );
  if (author.skills?.length) entries.push({ kind: "skills", body: author.skills.join("  ·  "), section: "Skills" });
  return entries;
}

const ENC = { x: 100, top: 270, bottom: PAGE_H - 110, lh: 30, size: 22 };

export function layoutEncyclopedia(author) {
  const [, ctx] = make(8, 8);
  ctx.font = `400 ${ENC.size}px ${FONTS.body}`;
  const width = PAGE_W - ENC.x * 2 - 40;
  const entries = encyclopediaEntries(author);
  const pages = [[]];
  const paraPages = [];
  let y = ENC.top;
  entries.forEach((e, i) => {
    const lines = e.body ? wrap(ctx, e.body, width) : [];
    const head = (e.section ? 56 : 0) + (e.kind === "trail" ? 74 : e.title ? 62 : 10);
    const height = head + lines.length * ENC.lh + 30;
    if (y + height > ENC.bottom && pages[pages.length - 1].length) {
      pages.push([]);
      y = ENC.top;
    }
    pages[pages.length - 1].push({ entry: e, lines, y });
    paraPages[i] = [pages.length - 1];
    y += height;
  });
  return { pages, paraPages, entries };
}

export function encyclopediaTitlePage(author, layout) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  paperFill(ctx, w, h, { gutter: "right", seed: 200 });
  inkBorder(ctx, w, h, 48, "rgba(40,60,45,0.55)");
  inkText(ctx, "ENCYCLOPÆDIA", w / 2, 150, `600 20px ${FONTS.caps}`, "#3a4a38", { spacing: 8 });
  inkText(ctx, "The Trail", w / 2, 260, `italic 600 80px ${FONTS.display}`, "#1f2a1c");
  inkText(ctx, "So Far", w / 2, 350, `italic 600 80px ${FONTS.display}`, "#1f2a1c");
  fleuron(ctx, w / 2, 400, 240, "#5a6b4e");
  inkText(ctx, author.name.toUpperCase(), w / 2, 470, `600 22px ${FONTS.caps}`, "#3a4a38", { spacing: 6 });
  let y = 580;
  layout.entries.forEach((e) => {
    if (e.kind !== "trail" || y > h - 140) return;
    inkText(ctx, e.num, 130, y, `600 18px ${FONTS.caps}`, "#5a6b4e", { align: "left" });
    inkText(ctx, e.title, 180, y, `400 24px ${FONTS.body}`, "#1f2a1c", { align: "left" });
    y += 44;
  });
  return c;
}

export function encyclopediaTextPage(author, layout, k) {
  const [c, ctx] = make(PAGE_W, PAGE_H);
  const w = PAGE_W;
  const h = PAGE_H;
  const right = k % 2 === 0;
  paperFill(ctx, w, h, { gutter: right ? "left" : "right", seed: 210 + k });
  inkBorder(ctx, w, h, 48, "rgba(40,60,45,0.55)");
  inkText(ctx, "ENCYCLOPÆDIA", w / 2, 100, `600 18px ${FONTS.caps}`, "#3a4a38", { spacing: 8 });
  inkText(ctx, "The Trail So Far", w / 2, 160, `italic 600 48px ${FONTS.display}`, "#1f2a1c");
  fleuron(ctx, w / 2, 198, 200, "#5a6b4e");
  for (const { entry: e, lines, y: y0 } of layout.pages[k]) {
    let y = y0;
    if (e.section) {
      inkText(ctx, e.section.toUpperCase(), ENC.x, y + 10, `600 20px ${FONTS.caps}`, "#5a6b4e", { align: "left", spacing: 4 });
      ctx.fillStyle = "rgba(60,80,55,0.35)";
      ctx.fillRect(ENC.x, y + 24, w - ENC.x * 2, 1.5);
      y += 56;
    }
    const x = e.kind === "trail" ? ENC.x + 44 : ENC.x;
    if (e.kind === "trail") inkText(ctx, e.num, ENC.x, y + 4, `600 20px ${FONTS.caps}`, "#5a6b4e", { align: "left" });
    if (e.title) inkText(ctx, e.title, x, y + 6, `600 28px ${FONTS.display}`, "#1f2a1c", { align: "left" });
    const sub = [e.sub, e.when].filter(Boolean).join(" · ");
    if (sub) {
      ctx.save();
      ctx.font = `italic 400 19px ${FONTS.body}`;
      const fit = wrap(ctx, sub, w - x - ENC.x)[0];
      ctx.restore();
      inkText(ctx, fit, x, y + 38, `italic 400 19px ${FONTS.body}`, "rgba(40,50,35,0.75)", { align: "left" });
    }
    y += e.kind === "trail" ? 74 : e.title ? 62 : 10;
    ctx.font = `400 ${ENC.size}px ${FONTS.body}`;
    ctx.fillStyle = "#2a3228";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * ENC.lh));
  }
  inkText(ctx, String(k + 1), w / 2, h - 66, `italic 400 22px ${FONTS.body}`, "rgba(40,50,35,0.6)");
  return c;
}

/* Newspaper — In the News */

export function newspaperSpread(news, author) {
  const w = 1400;
  const h = 1000;
  const [c, ctx] = make(w, h);
  ctx.fillStyle = "#ebe4d4";
  ctx.fillRect(0, 0, w, h);
  const r = rng(88);
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(0,0,0,0.03)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(r() * w, r() * h, 2, 1);
  }

  // Masthead
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(40, 36, w - 80, 3);
  inkText(ctx, "THE EXPERIENCE TIMES", w / 2, 88, `700 54px ${FONTS.caps}`, "#121212", { spacing: 6 });
  inkText(ctx, `Dispatches · ${author.name} · Creating experiences in the classroom`, w / 2, 122, `italic 400 20px ${FONTS.body}`, "#333");
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(40, 140, w - 80, 2);
  inkText(ctx, "IN THE NEWS", 60, 175, `600 16px ${FONTS.caps}`, "#444", { align: "left", spacing: 4 });
  inkText(ctx, "Vol. AM  ·  Teaching portfolio", w - 60, 175, `500 14px ${FONTS.caps}`, "#666", { align: "right", spacing: 2 });
  ctx.fillRect(40, 190, w - 80, 1);

  const cols = 3;
  const gap = 28;
  const colW = (w - 80 - gap * (cols - 1)) / cols;
  const items = news.slice(0, 9);
  items.forEach((n, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 40 + col * (colW + gap);
    const y = 230 + row * 240;
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(x, y, colW, 2);
    inkText(ctx, n.outlet.toUpperCase(), x, y + 28, `600 14px ${FONTS.caps}`, "#5a3a22", { align: "left", spacing: 2 });
    inkText(ctx, n.year, x + colW, y + 28, `500 14px ${FONTS.caps}`, "#888", { align: "right" });
    ctx.save();
    ctx.font = `600 28px ${FONTS.display}`;
    const lines = wrap(ctx, n.title, colW - 8);
    ctx.restore();
    lines.slice(0, 4).forEach((line, li) => {
      inkText(ctx, line, x, y + 70 + li * 34, `600 28px ${FONTS.display}`, "#121212", { align: "left" });
    });
    inkText(ctx, "Continued in the résumé →", x, y + 210, `italic 400 16px ${FONTS.body}`, "#666", { align: "left" });
  });

  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(40, h - 48, w - 80, 2);
  inkText(ctx, "Click the newspaper to open the full résumé dispatch", w / 2, h - 22, `italic 400 16px ${FONTS.body}`, "#555");
  return c;
}

export function newspaperBack(author) {
  const w = 1400;
  const h = 1000;
  const [c, ctx] = make(w, h);
  ctx.fillStyle = "#e7e0d0";
  ctx.fillRect(0, 0, w, h);
  inkText(ctx, "CLASSIFIEDS", w / 2, 80, `700 36px ${FONTS.caps}`, "#222", { spacing: 8 });
  fleuron(ctx, w / 2, 110, 220, "#666");
  const ads = [
    ["Wanted", "A K–2 classroom where every student feels seen, cared about and safe."],
    ["For hire", `${author.name} — creating experiences in the classroom.`],
    ["Available", `${author.email} · ${author.phone || ""}`],
    ["Notice", `${author.location}. Open to Education practicums and early-years roles.`],
  ];
  ads.forEach((a, i) => {
    const y = 180 + i * 160;
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.strokeRect(80, y, w - 160, 130);
    inkText(ctx, a[0].toUpperCase(), 110, y + 40, `600 18px ${FONTS.caps}`, "#5a3a22", { align: "left", spacing: 3 });
    paragraph(ctx, a[1], 110, y + 80, w - 220, 32, {
      font: `400 26px ${FONTS.body}`,
      color: "#222",
    });
  });
  return c;
}
