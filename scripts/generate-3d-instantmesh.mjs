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

async function runJob(client, job) {
  const imgPath = path.join(portraitsDir, job.file);
  const outPath = path.join(modelsDir, `${job.id}.glb`);
  const blob = new Blob([fs.readFileSync(imgPath)], { type: 'image/png' });

  console.log(`\n[${job.id}] Step 1/3: Preprocessing & background removal...`);
  const prep = await client.predict('/preprocess', {
    input_image: blob,
    do_remove_background: true,
  });
  const prepImg = prep.data?.[0];
  console.log(`[${job.id}] Preprocessed!`, prepImg?.url ? prepImg.url.slice(0, 80) : typeof prepImg);

  console.log(`[${job.id}] Step 2/3: Generating multi-view 3D angles...`);
  await client.predict('/generate_mvs', {
    input_image: prepImg,
    sample_steps: 50,
    sample_seed: 42,
  });
  console.log(`[${job.id}] Multi-view ready!`);

  console.log(`[${job.id}] Step 3/3: Reconstructing textured 3D mesh (.glb)...`);
  const meshRes = await client.predict('/make3d', {});
  console.log(`[${job.id}] Mesh response:`, JSON.stringify(meshRes.data).slice(0, 350));

  // InstantMesh returns [objFile, glbFile]
  const glbEntry = Array.isArray(meshRes.data)
    ? meshRes.data.find((x) => (x?.url || x || '').toString().toLowerCase().includes('.glb'))
    : null;
  const glbUrl = glbEntry?.url || (typeof glbEntry === 'string' ? glbEntry : null);
  if (!glbUrl) throw new Error(`No .glb output in InstantMesh response`);

  const bytes = await downloadFile(glbUrl, outPath);
  console.log(`SUCCESS [${job.id}]: Saved ${outPath} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
}

async function main() {
  console.log('Connecting to TencentARC/InstantMesh (free open-source)...');
  const client = await Client.connect('TencentARC/InstantMesh');
  console.log('Connected!');

  for (const job of JOBS) {
    if (targetFilter && !targetFilter.has(job.id)) continue;
    try {
      await runJob(client, job);
    } catch (err) {
      console.error(`FAILED [${job.id}]:`, err?.message || err);
    }
  }
  process.exit(0);
}

main();
