#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT_DIR = process.cwd();
const MOSAIC_DIR = path.join(ROOT_DIR, "public", "photos", "mosaic");
const THUMBS_DIR = path.join(MOSAIC_DIR, "thumbs");
const FULL_DIR = path.join(MOSAIC_DIR, "full");

const SUPPORTED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png"]);
const THUMBNAIL_MAX_EDGE_PX = 800;
const THUMBNAIL_QUALITY = 70;
const FULL_MAX_EDGE_PX = 2000;
const FULL_QUALITY = 80;

async function main() {
  const sourceFiles = await getMosaicSourceFiles();

  ensureUniqueOutputStems(sourceFiles);
  await fs.mkdir(THUMBS_DIR, { recursive: true });
  await fs.mkdir(FULL_DIR, { recursive: true });

  let thumbBytes = 0;
  let fullBytes = 0;

  for (const fileName of sourceFiles) {
    const inputPath = path.join(MOSAIC_DIR, fileName);
    const thumbPath = getDerivativePath(THUMBS_DIR, fileName);
    const fullPath = getDerivativePath(FULL_DIR, fileName);

    await optimizeImage(inputPath, thumbPath, {
      maxEdge: THUMBNAIL_MAX_EDGE_PX,
      quality: THUMBNAIL_QUALITY,
    });
    await optimizeImage(inputPath, fullPath, {
      maxEdge: FULL_MAX_EDGE_PX,
      quality: FULL_QUALITY,
    });

    thumbBytes += (await fs.stat(thumbPath)).size;
    fullBytes += (await fs.stat(fullPath)).size;
  }

  console.log(
    [
      `Generated ${sourceFiles.length} mosaic thumbnails in ${path.relative(ROOT_DIR, THUMBS_DIR)} (${formatBytes(thumbBytes)}).`,
      `Generated ${sourceFiles.length} mosaic full images in ${path.relative(ROOT_DIR, FULL_DIR)} (${formatBytes(fullBytes)}).`,
    ].join("\n"),
  );
}

async function getMosaicSourceFiles() {
  const entries = await fs.readdir(MOSAIC_DIR, { withFileTypes: true });

  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((fileName) => SUPPORTED_EXTENSIONS.has(path.extname(fileName).toLowerCase()))
    .sort((left, right) => left.localeCompare(right));

  if (files.length === 0) {
    throw new Error(`No mosaic source photos found in ${MOSAIC_DIR}.`);
  }

  return files;
}

function ensureUniqueOutputStems(fileNames) {
  const seenStems = new Set();

  for (const fileName of fileNames) {
    const stem = getStem(fileName);

    if (seenStems.has(stem)) {
      throw new Error(
        `Multiple mosaic source photos would write ${stem}.webp. Rename one source file before optimizing.`,
      );
    }

    seenStems.add(stem);
  }
}

async function optimizeImage(inputPath, outputPath, { maxEdge, quality }) {
  await sharp(inputPath)
    .rotate()
    .resize({
      width: maxEdge,
      height: maxEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality,
      effort: 6,
    })
    .toFile(outputPath);
}

function getDerivativePath(directory, fileName) {
  return path.join(directory, `${getStem(fileName)}.webp`);
}

function getStem(fileName) {
  return fileName.replace(/\.[^.]+$/, "");
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)}K`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)}M`;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
