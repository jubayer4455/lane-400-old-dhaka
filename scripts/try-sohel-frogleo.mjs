import fs from 'node:fs';
import { Client } from '@gradio/client';

function findAssetUrl(obj) {
  if (!obj) return null;
  if (typeof obj === 'string') {
    if (obj.startsWith('http') && (obj.includes('.glb') || obj.includes('/file='))) return obj;
    return null;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const u = findAssetUrl(item);
      if (u) return u;
    }
    return null;
  }
  if (typeof obj === 'object') {
    if (typeof obj.url === 'string' && obj.url.startsWith('http')) return obj.url;
    for (const v of Object.values(obj)) {
      const u = findAssetUrl(v);
      if (u) return u;
    }
  }
  return null;
}

async function main() {
  try {
    console.log('Connecting to frogleo/Image-to-3D for sohel.glb...');
    const c = await Client.connect('frogleo/Image-to-3D');
    const imgPath = fs.existsSync('public/portraits/sohel.jpg') ? 'public/portraits/sohel.jpg' : 'public/portraits/sohel.png';
    const blob = new Blob([fs.readFileSync(imgPath)], { type: imgPath.endsWith('.jpg') ? 'image/jpeg' : 'image/png' });
    const res = await c.predict('/gen_shape', {
      image: blob,
      steps: 15,
      guidance_scale: 5.0,
      seed: 42,
      octree_resolution: 128,
      num_chunks: 4000,
      target_face_num: 12000,
      randomize_seed: true,
    });
    console.log('FULL resp[1]:', JSON.stringify(res.data?.[1]).slice(0, 500));
    console.log('FULL resp[2]:', JSON.stringify(res.data?.[2]).slice(0, 500));
    const url = findAssetUrl(res.data?.[1]) || findAssetUrl(res.data?.[2]) || findAssetUrl(res.data);
    if (url) {
      console.log('Downloading:', url);
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      const ext = url.toLowerCase().includes('.glb') ? 'glb' : url.toLowerCase().includes('.obj') ? 'obj' : 'glb';
      fs.writeFileSync(`public/models/sohel.${ext}`, buf);
      console.log(`SUCCESS: public/models/sohel.${ext} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
    }
  } catch (e) {
    console.log('frogleo failed:', e?.message || e);
  }
  process.exit(0);
}
main();
