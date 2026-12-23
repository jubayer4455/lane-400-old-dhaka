import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@gradio/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const portraitsDir = path.resolve(__dirname, '../public/portraits');
const modelsDir = path.resolve(__dirname, '../public/models');
fs.mkdirSync(modelsDir, { recursive: true });

const JOBS = [
  { id: 'ali', file: 'ali_chacha.png' },
  { id: 'neela', file: 'neela.png' },
  { id: 'jabbar', file: 'jabbar.png' },
  { id: 'sohel', file: 'sohel.png' },
];

const targetFilter = process.argv[2] ? new Set(process.argv.slice(2)) : null;

async function downloadFile(url, destPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

function findGlbUrl(obj) {
  if (!obj) return null;
  if (typeof obj === 'string') {
    if (obj.toLowerCase().includes('.glb') || obj.toLowerCase().includes('.obj')) return obj;
    return null;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = findGlbUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof obj === 'object') {
    if (typeof obj.url === 'string' && (obj.url.includes('.glb') || obj.url.includes('/file='))) {
      return obj.url;
    }
    for (const v of Object.values(obj)) {
      const found = findGlbUrl(v);
      if (found) return found;
    }
  }
  return null;
}

async function main() {
  console.log('Connecting to Tencent Hunyuan3D-2.1 (free open-source cloud GPU)...');
  const client = await Client.connect('tencent/Hunyuan3D-2.1');
  console.log('Connected!');

  for (const job of JOBS) {
    if (targetFilter && !targetFilter.has(job.id)) continue;
    const imgPath = path.join(portraitsDir, job.file);
    const outPath = path.join(modelsDir, `${job.id}.glb`);

    if (!fs.existsSync(imgPath)) {
      console.log(`MISSING portrait: ${imgPath}`);
      continue;
    }

    console.log(`\nGenerating 3D GLB for "${job.id}" from ${job.file}...`);
    const bytes = fs.readFileSync(imgPath);
    const blob = new Blob([bytes], { type: 'image/png' });

    try {
      const result = await client.predict('/generation_all', {
        image: blob,
        mv_image_front: null,
        mv_image_back: null,
        mv_image_left: null,
        mv_image_right: null,
        steps: 25,
        guidance_scale: 5.0,
        seed: 42,
        octree_resolution: 256,
        check_box_rembg: true,
        num_chunks: 8000,
        randomize_seed: true,
      });

      console.log(`Response keys/sample:`, JSON.stringify(result.data).slice(0, 400));
      const url = findGlbUrl(result.data);
      if (!url) {
        console.error(`No GLB URL found in response for ${job.id}`);
        continue;
      }
      const size = await downloadFile(url, outPath);
      console.log(`SUCCESS: Saved ${outPath} (${(size / 1024 / 1024).toFixed(2)} MB)`);
    } catch (err) {
      console.error(`FAILED for ${job.id}:`, err?.message || err);
    }
  }
}

main();
