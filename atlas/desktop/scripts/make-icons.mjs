#!/usr/bin/env node
/**
 * Generate Atlas app icons as pure-JS PNGs (no image libraries).
 *
 * Renders a supersampled signed-distance-field design: a dark rounded tile
 * with a cyan globe wireframe and orange intel markers. Writes:
 *   src-tauri/icons/app-icon.png        (1024x1024 master)
 *   src-tauri/icons/icon.iconset/...    (macOS iconset)
 * then shells out to `iconutil` for icon.icns when available.
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(here, "..", "src-tauri", "icons");

// ---------- PNG encoder ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // scanlines with filter byte 0
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- SDF design ----------

// palette
const BG = [13, 17, 23]; // #0d1117
const BG2 = [22, 30, 44];
const CYAN = [64, 200, 224];
const ORANGE = [255, 122, 47];
const WHITE = [230, 237, 243];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (edge, w, d) => clamp01(0.5 + (edge - d) / w);

function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Render one pixel at normalized coords (u, v in 0..1, y down).
 * Returns [r,g,b,a].
 */
function sample(u, v) {
  // tile
  const tile = sdRoundRect(u, v, 0.5, 0.5, 0.5, 0.5, 0.22);
  const tileA = smooth(0, 0.004, tile);
  if (tileA <= 0) return [0, 0, 0, 0];

  // subtle vertical gradient background
  let r = BG[0] + (BG2[0] - BG[0]) * v;
  let g = BG[1] + (BG2[1] - BG[1]) * v;
  let b = BG[2] + (BG2[2] - BG[2]) * v;

  // globe wireframe, centered, radius 0.31
  const gx = u - 0.5;
  const gy = v - 0.52;
  const dist = Math.hypot(gx, gy);
  const R = 0.3;

  const stroke = (d, width) => smooth(width * 0.5, width, d);

  // outer circle
  let m = stroke(Math.abs(dist - R), 0.012);
  r = r + (CYAN[0] - r) * m;
  g = g + (CYAN[1] - g) * m;
  b = b + (CYAN[2] - b) * m;

  // meridians: ellipses of varying width
  for (const w of [0.16, 0.3]) {
    // ellipse: (x/w)^2 + (y/R)^2 = 1 -> approximate SDF by normalized distance
    const ex = gx / Math.max(w, 1e-4);
    const ey = gy / R;
    const d = (Math.hypot(ex, ey) - 1) * Math.min(w, R) * 0.9;
    m = stroke(Math.abs(d), 0.008);
    r = r + (CYAN[0] - r) * m * 0.8;
    g = g + (CYAN[1] - g) * m * 0.8;
    b = b + (CYAN[2] - b) * m * 0.8;
  }
  // full vertical meridian
  {
    const d = Math.abs(gx);
    const inGlobe = dist < R - 0.006;
    m = stroke(d, 0.008) * (inGlobe ? 1 : 0);
    r = r + (CYAN[0] - r) * m * 0.8;
    g = g + (CYAN[1] - g) * m * 0.8;
    b = b + (CYAN[2] - b) * m * 0.8;
  }
  // latitudes
  for (const ly of [-0.13, 0, 0.13]) {
    const dy = Math.abs(gy - ly);
    const half = Math.sqrt(Math.max(R * R - ly * ly, 0));
    const inGlobe = Math.abs(gx) < half - 0.004;
    m = stroke(dy, 0.008) * (inGlobe ? 1 : 0);
    r = r + (CYAN[0] - r) * m * 0.8;
    g = g + (CYAN[1] - g) * m * 0.8;
    b = b + (CYAN[2] - b) * m * 0.8;
  }

  // intel markers (orange dots with soft glow)
  const marks = [
    [0.38, 0.36],
    [0.63, 0.47],
    [0.52, 0.68],
  ];
  for (const [mx, my] of marks) {
    const d = Math.hypot(u - mx, v - my);
    const dot = smooth(0.016, 0.008, d);
    const glow = smooth(0.05, 0.05, d) * 0.35;
    const a = Math.min(1, dot + glow * (1 - dot));
    r = r + (ORANGE[0] - r) * a;
    g = g + (ORANGE[1] - g) * a;
    b = b + (ORANGE[2] - b) * a;
  }

  // small white ping highlight top-right of globe
  {
    const d = Math.hypot(u - 0.68, v - 0.3);
    const dot = smooth(0.012, 0.006, d);
    r = r + (WHITE[0] - r) * dot;
    g = g + (WHITE[1] - g) * dot;
    b = b + (WHITE[2] - b) * dot;
  }

  return [r, g, b, tileA * 255];
}

function render(size) {
  const SS = size <= 64 ? 3 : 2; // supersampling factor
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rr = 0;
      let gg = 0;
      let bb = 0;
      let aa = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          const [r, g, b, a] = sample(u, v);
          rr += r;
          gg += g;
          bb += b;
          aa += a;
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      buf[i] = Math.round(rr / n);
      buf[i + 1] = Math.round(gg / n);
      buf[i + 2] = Math.round(bb / n);
      buf[i + 3] = Math.round(aa / n);
    }
  }
  return buf;
}

// ---------- write outputs ----------

mkdirSync(iconsDir, { recursive: true });
const master = render(1024);
writeFileSync(join(iconsDir, "app-icon.png"), encodePNG(1024, 1024, master));
console.log("wrote app-icon.png (1024)");

// sizes Tauri expects directly
for (const size of [32, 128]) {
  writeFileSync(join(iconsDir, `${size}x${size}.png`), encodePNG(size, size, render(size)));
}
writeFileSync(join(iconsDir, "128x128@2x.png"), encodePNG(256, 256, render(256)));
console.log("wrote 32x32.png, 128x128.png, 128x128@2x.png");

// macOS iconset
const iconset = join(iconsDir, "icon.iconset");
mkdirSync(iconset, { recursive: true });
const pairs = [
  [16, "icon_16x16.png"],
  [32, "icon_16x16@2x.png"],
  [32, "icon_32x32.png"],
  [64, "icon_32x32@2x.png"],
  [128, "icon_128x128.png"],
  [256, "icon_128x128@2x.png"],
  [256, "icon_256x256.png"],
  [512, "icon_256x256@2x.png"],
  [512, "icon_512x512.png"],
  [1024, "icon_512x512@2x.png"],
];
const cache = new Map();
for (const [size, name] of pairs) {
  if (!cache.has(size)) cache.set(size, encodePNG(size, size, render(size)));
  writeFileSync(join(iconset, name), cache.get(size));
}
console.log("wrote icon.iconset");

// .icns via iconutil (macOS)
if (process.platform === "darwin") {
  try {
    execFileSync("/usr/bin/iconutil", ["-c", "icns", iconset, "-o", join(iconsDir, "icon.icns")]);
    console.log("wrote icon.icns via iconutil");
  } catch (e) {
    console.warn("iconutil failed:", e.message);
  }
}

// Windows ICO: ICONDIR + PNG entries (Vista+ format)
function icoFromPngs(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);
  const dirSize = 6 + entries.length * 16;
  let offset = dirSize;
  const dirs = [];
  const pngs = [];
  for (const { size, data } of entries) {
    const d = Buffer.alloc(16);
    d[0] = size >= 256 ? 0 : size;
    d[1] = size >= 256 ? 0 : size;
    d[2] = 0;
    d[3] = 0;
    d.writeUInt16LE(1, 4); // planes
    d.writeUInt16LE(32, 6); // bit depth
    d.writeUInt32LE(data.length, 8);
    d.writeUInt32LE(offset, 12);
    dirs.push(d);
    pngs.push(data);
    offset += data.length;
  }
  return Buffer.concat([header, ...dirs, ...pngs]);
}
const icoEntries = [16, 32, 48, 64, 128, 256].map((size) => {
  if (!cache.has(size)) cache.set(size, encodePNG(size, size, render(size)));
  return { size, data: cache.get(size) };
});
writeFileSync(join(iconsDir, "icon.ico"), icoFromPngs(icoEntries));
console.log("wrote icon.ico");
