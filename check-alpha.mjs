#!/usr/bin/env node
/**
 * Zero-dependency PNG alpha-channel & 2026 App Store / Google Play dimension checker.
 * Usage: node check-alpha.mjs <file-or-dir> [...]
 * Exits 0 if all inspected PNGs are opaque (no alpha channel / tRNS chunk), exits 1 otherwise.
 */
import fs from "node:fs";
import path from "node:path";

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const KNOWN_SLOTS = new Map([
  ["1320x2868", "iPhone 6.9\" portrait"],
  ["2868x1320", "iPhone 6.9\" landscape"],
  ["1290x2796", "iPhone 6.7\" portrait (legacy)"],
  ["2796x1290", "iPhone 6.7\" landscape (legacy)"],
  ["1206x2622", "iPhone 6.3\" portrait (required primary)"],
  ["2622x1206", "iPhone 6.3\" landscape"],
  ["1284x2778", "iPhone 6.5\" portrait"],
  ["2778x1284", "iPhone 6.5\" landscape"],
  ["1242x2688", "iPhone 6.5\" legacy portrait"],
  ["2688x1242", "iPhone 6.5\" legacy landscape"],
  ["2064x2752", "iPad 13\" portrait"],
  ["2752x2064", "iPad 13\" landscape"],
  ["2048x2732", "iPad 12.9\" portrait"],
  ["2732x2048", "iPad 12.9\" landscape"],
  ["1080x1920", "Google Play 9:16 phone portrait"],
  ["1920x1080", "Google Play 16:9 landscape"]
]);

const COLOR_TYPE_NAMES = {
  0: "Grayscale (opaque)",
  2: "RGB (opaque)",
  3: "Indexed palette",
  4: "Grayscale + Alpha",
  6: "RGBA (has Alpha)"
};

/** Inspect a single PNG buffer for IHDR dimensions, color type, and tRNS transparency chunk. */
function inspectPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    return { file: filePath, validPng: false, error: "Not a valid PNG signature" };
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = -1;
  let hasTRNS = false;

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) break;

    if (type === "IHDR" && length >= 13) {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf.readUInt8(dataStart + 8);
      colorType = buf.readUInt8(dataStart + 9);
    } else if (type === "tRNS") {
      hasTRNS = true;
    } else if (type === "IEND") {
      break;
    }

    offset = dataEnd + 4;
  }

  const hasAlphaChannel = colorType === 4 || colorType === 6 || hasTRNS;
  const dimKey = `${width}x${height}`;
  return {
    file: filePath,
    validPng: colorType !== -1,
    width,
    height,
    bitDepth,
    colorType,
    colorLabel: COLOR_TYPE_NAMES[colorType] ?? `Unknown (${colorType})`,
    hasTRNS,
    hasAlphaChannel,
    slot: KNOWN_SLOTS.get(dimKey) || "Custom size"
  };
}

function collectPngs(target, out = []) {
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    if (target.toLowerCase().endsWith(".png")) out.push(target);
    return out;
  }
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      collectPngs(path.join(target, entry.name), out);
    }
  }
  return out;
}

const args = process.argv.slice(2);
if (!args.length || args.includes("-h") || args.includes("--help")) {
  console.log("Usage: node check-alpha.mjs <png-file-or-directory> [...]");
  console.log("Checks PNG files for App Store Connect alpha-channel rejections and 2026 store dimensions.");
  process.exit(args.length ? 0 : 1);
}

const files = [];
for (const arg of args) {
  if (!fs.existsSync(arg)) {
    console.error(`Missing path: ${arg}`);
    process.exit(1);
  }
  collectPngs(arg, files);
}

if (!files.length) {
  console.error("No .png files found.");
  process.exit(1);
}

let failures = 0;
for (const file of files) {
  const res = inspectPng(file);
  if (!res.validPng) {
    failures++;
    console.log(`INVALID  ${res.file} — ${res.error}`);
    continue;
  }
  const status = res.hasAlphaChannel ? "ALPHA_REJECT" : "OK_OPAQUE   ";
  if (res.hasAlphaChannel) failures++;
  const trnsNote = res.hasTRNS ? " + tRNS" : "";
  console.log(`${status}  ${res.width}x${res.height}  [${res.colorLabel}${trnsNote}]  (${res.slot})  ${res.file}`);
}

console.log(`\nChecked ${files.length} PNG file(s): ${files.length - failures} opaque, ${failures} rejected.`);
process.exit(failures > 0 ? 1 : 0);
