import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const RAW_DIR = path.resolve(process.cwd(), 'raw-images');
const HERO_OUT = path.resolve(process.cwd(), 'public', 'images', 'hero');
const HIGHLIGHTS_OUT = path.resolve(process.cwd(), 'public', 'images', 'highlights');
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

interface Preset {
  outDir: string;
  width: number;
  height: number;
  quality: number;
  warnMaxKb: number;
}

const PRESETS: Record<'hero' | 'spot', Preset> = {
  hero: {
    outDir: HERO_OUT,
    width: 1920,
    height: 1080,
    quality: 80,
    warnMaxKb: 300,
  },
  spot: {
    outDir: HIGHLIGHTS_OUT,
    width: 900,
    height: 1125,
    quality: 82,
    warnMaxKb: 150,
  },
};

function sanitizeSlug(rawBase: string): string {
  return rawBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getEffectiveDimensions(meta: {
  width?: number;
  height?: number;
  orientation?: number;
}): { width: number; height: number } {
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  const isRotated = meta.orientation !== undefined && meta.orientation >= 5 && meta.orientation <= 8;
  return isRotated ? { width: h, height: w } : { width: w, height: h };
}

async function run(): Promise<void> {
  await fs.mkdir(HERO_OUT, { recursive: true });
  await fs.mkdir(HIGHLIGHTS_OUT, { recursive: true });

  let entries;
  try {
    entries = await fs.readdir(RAW_DIR, { withFileTypes: true });
  } catch {
    console.error(`Missing folder: ${RAW_DIR}. Create it and drop your hero-* / spot-* images inside.`);
    process.exitCode = 1;
    return;
  }

  let converted = 0;
  const skipped: string[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;

    const ext = path.extname(entry.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      skipped.push(`${entry.name} (unsupported extension)`);
      continue;
    }

    const baseName = path.basename(entry.name, ext);
    const slug = sanitizeSlug(baseName);
    const bucket = slug.startsWith('hero-') ? 'hero' : slug.startsWith('spot-') ? 'spot' : null;

    if (!bucket) {
      skipped.push(`${entry.name} (prefix with hero- or spot-)`);
      continue;
    }

    const preset = PRESETS[bucket];
    const inputPath = path.resolve(RAW_DIR, entry.name);
    const outputName = `${slug}.webp`;
    const outputPath = path.resolve(preset.outDir, outputName);

    const srcMeta = await sharp(inputPath).metadata();
    const { width: srcW } = getEffectiveDimensions(srcMeta);

    if (srcW > 0 && srcW < preset.width) {
      console.warn(`WARN ${entry.name}: source width (${srcW}px) < target (${preset.width}px) — will upscale.`);
    }

    await sharp(inputPath)
      .rotate()
      .resize(preset.width, preset.height, { fit: 'cover', position: 'centre' })
      .webp({ quality: preset.quality, effort: 5 })
      .toFile(outputPath);

    const stat = await fs.stat(outputPath);
    const kb = Math.round(stat.size / 1024);
    const flag = kb > preset.warnMaxKb ? ` (above ~${preset.warnMaxKb} KB target)` : '';
    console.log(`OK   ${bucket === 'hero' ? 'hero' : 'highlights'}/${outputName} — ${kb} KB${flag}`);
    converted += 1;
  }

  console.log(`\nDone: converted ${converted} image(s).`);
  if (skipped.length > 0) {
    console.log('Skipped:');
    for (const item of skipped) console.log(`  - ${item}`);
  }
}

run().catch((err: unknown) => {
  console.error('Image conversion failed:', err);
  process.exitCode = 1;
});