import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Client } from '@gradio/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/portraits');
const tmpDir = path.resolve(__dirname, '../.tmp_portraits');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const TARGETS = [
  {
    id: 'majhi',
    prompt:
      'Unreal Engine 5 photorealistic cinematic medium close-up portrait of a 61 year old weathered Bangladeshi boatman at Buriganga river ghat in Old Dhaka on a rainy night, grizzled white and grey beard, deep brown skin with raindrops, wearing earthen brown kurta and traditional red white checkered Bangladeshi gamcha around neck, warm orange kerosene lantern glow from below, dark misty river and wooden boat behind, 85mm lens, ultra realistic skin texture, no text, no cartoon',
  },
  {
    id: 'vendor',
    prompt:
      'Unreal Engine 5 photorealistic cinematic medium close-up portrait of a 46 year old Bangladeshi Old Dhaka street vendor shopkeeper on a rainy night, medium brown skin, trimmed black mustache, observant eyes, wearing traditional white cotton embroidered Bangladeshi tupi cap and maroon olive panjabi shirt, lit by warm tungsten street food stall light bulb, blurred rainy Dhaka street neon behind, 85mm lens, ultra realistic, no text, no cartoon',
  },
  {
    id: 'kader',
    prompt:
      'Unreal Engine 5 photorealistic cinematic medium close-up portrait of a 39 year old Bangladeshi Muslim cycle rickshaw puller in Old Dhaka on a rainy night, short wet black hair, clean bare forehead with water droplets, friendly determined expression, medium brown skin, red checkered Bangladeshi gamcha towel around neck and faded blue collar shirt, colorful Dhaka rickshaw hood and warm streetlamp rain bokeh behind, 85mm lens, ultra realistic, no forehead mark, no text, no cartoon',
  },
];

const SPACES = [
  'black-forest-labs/FLUX.1-schnell',
  'multimodalart/FLUX.1-merged',
];

async function downloadToFile(urlOrObj, dest) {
  const url = typeof urlOrObj === 'string' ? urlOrObj : urlOrObj?.url;
  if (!url) throw new Error('No image URL returned');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}

async function generateWithFlux(prompt, rawFile) {
  let lastErr;
  for (const space of SPACES) {
    try {
      const app = await Client.connect(space);
      const result = await app.predict('/infer', {
        prompt,
        seed: Math.floor(Math.random() * 1000000),
        randomize_seed: true,
        width: 768,
        height: 768,
        num_inference_steps: 4,
      });
      const item = Array.isArray(result?.data) ? result.data[0] : result?.data;
      await downloadToFile(item, rawFile);
      return space;
    } catch (e) {
      lastErr = e;
      console.warn(`Space ${space} failed:`, e?.message || e);
    }
  }
  throw lastErr || new Error('All Spaces failed');
}

async function main() {
  for (const t of TARGETS) {
    const outJpg = path.join(outDir, `${t.id}.jpg`);
    if (fs.existsSync(outJpg) && fs.statSync(outJpg).size > 15000) {
      console.log(`SKIP existing ${t.id}.jpg`);
      continue;
    }
    const rawFile = path.join(tmpDir, `${t.id}_raw.webp`);
    try {
      const used = await generateWithFlux(t.prompt, rawFile);
      execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-i',
        rawFile,
        '-vf',
        "scale='min(760,iw)':-2",
        '-q:v',
        '4',
        outJpg,
      ]);
      console.log(`OK ${t.id}.jpg via ${used} (${fs.statSync(outJpg).size} bytes)`);
    } catch (e) {
      console.error(`FAILED ${t.id}:`, e?.message || e);
    }
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  process.exit(0);
}

main();
