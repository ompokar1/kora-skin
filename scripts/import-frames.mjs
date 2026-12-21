#!/usr/bin/env node
/**
 * Converts a Veo / Flow / Kling MP4 animation into optimized scroll-scrub JPG
 * frames + manifest.json for Kora Skin's AppleScrollStage component.
 *
 * Usage:
 *   node scripts/import-frames.mjs ./my-animation.mp4 c15-amber
 *   node scripts/import-frames.mjs ./spf-video.mp4 mineral-sage --fps 24 --max 200
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ALLOWED_VARIANTS = [
  "c15-amber",
  "ceramide-ivory",
  "mineral-sage",
  "kaolin-blush",
];

function parseArgs(argv) {
  const args = argv.slice(2);
  const videoPath = args[0];
  const variant = args[1];
  let fps = 25;
  let width = 1280;
  let maxFrames = 250;

  for (let i = 2; i < args.length; i++) {
    if (args[i] === "--fps" && args[i + 1]) fps = Number(args[++i]);
    if (args[i] === "--width" && args[i + 1]) width = Number(args[++i]);
    if (args[i] === "--max" && args[i + 1]) maxFrames = Number(args[++i]);
  }
  return { videoPath, variant, fps, width, maxFrames };
}

function findFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return "ffmpeg";
  } catch {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const wingetPkgs = path.join(localAppData, "Microsoft", "WinGet", "Packages");
      if (fs.existsSync(wingetPkgs)) {
        for (const entry of fs.readdirSync(wingetPkgs)) {
          if (!entry.toLowerCase().includes("ffmpeg")) continue;
          const pkgDir = path.join(wingetPkgs, entry);
          const candidate = findFileRecursive(pkgDir, "ffmpeg.exe");
          if (candidate) return candidate;
        }
      }
    }
  }
  return null;
}

function findFileRecursive(dir, filename) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isFile() && item.name.toLowerCase() === filename.toLowerCase()) {
      return full;
    }
    if (item.isDirectory()) {
      const hit = findFileRecursive(full, filename);
      if (hit) return hit;
    }
  }
  return null;
}

const { videoPath, variant, fps, width, maxFrames } = parseArgs(process.argv);

if (!videoPath || !variant) {
  console.error(
    `Usage: node scripts/import-frames.mjs <video.mp4> <variant> [--fps 25] [--width 1280] [--max 250]\nVariants: ${ALLOWED_VARIANTS.join(", ")}`
  );
  process.exit(1);
}

if (!ALLOWED_VARIANTS.includes(variant)) {
  console.error(`Unknown variant "${variant}". Use one of: ${ALLOWED_VARIANTS.join(", ")}`);
  process.exit(1);
}

const absVideo = path.resolve(videoPath);
if (!fs.existsSync(absVideo)) {
  console.error(`Video file not found: ${absVideo}`);
  process.exit(1);
}

const ffmpeg = findFfmpeg();
if (!ffmpeg) {
  console.error("ffmpeg not found. Install it with: winget install --id Gyan.FFmpeg -e");
  process.exit(1);
}

const outDir = path.join(process.cwd(), "public", "frames", variant);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

console.log(`Extracting frames from ${path.basename(absVideo)} -> public/frames/${variant}/ ...`);

execFileSync(
  ffmpeg,
  [
    "-y",
    "-i",
    absVideo,
    "-vf",
    `fps=${fps},scale=${width}:-2`,
    "-frames:v",
    String(maxFrames),
    "-q:v",
    "4",
    path.join(outDir, "frame-%03d.jpg"),
  ],
  { stdio: "inherit" }
);

const frames = fs
  .readdirSync(outDir)
  .filter((f) => /^frame-\d+\.jpg$/.test(f))
  .sort();

const manifest = {
  count: frames.length,
  prefix: "frame-",
  pad: 3,
  ext: "jpg",
};

fs.writeFileSync(
  path.join(outDir, "manifest.json"),
  JSON.stringify(manifest, null, 2),
  "utf8"
);

console.log(
  `\nDone! Wrote ${frames.length} frames + manifest.json to public/frames/${variant}/.\nNext: set enableFrameSequence={true} on <AppleScrollStage> in app/page.tsx.`
);
