// Free Open-Source Bangladeshi Bangla Voice Cloning via Hugging Face XTTS-v2 (EMTIAZZ/bangla-xtts-tts)
// Usage:
//   1. Record a clean 5-10 second WAV/MP3 of a real human voice for any character:
//      scripts/voice_refs/rafsan.wav, ali.wav, neela.wav, jabbar.wav, sohel.wav, majhi.wav, vendor.wav, kader.wav
//   2. Run: node scripts/xtts-clone-voices.mjs --char=ali
//      (or --only=ali_l1_01,ali_l4_confess)
//   3. Note: EMTIAZZ/bangla-xtts-tts runs on free Hugging Face ZeroGPU (~25-45s per clip) and sometimes trims very long sentences.
//      Short 1-sentence lines sound ultra-natural and authentic with a real Bangladeshi accent! (CPML non-commercial license)

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Client, handle_file } from '@gradio/client';
import { VOICE_SCRIPTS } from '../src/data/storyData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const refsDir = path.resolve(__dirname, './voice_refs');
const outDir = path.resolve(__dirname, '../public/audio');
const tmpDir = path.resolve(__dirname, '../.tmp_xtts');
fs.mkdirSync(tmpDir, { recursive: true });

const charFilter = process.argv.find((a) => a.startsWith('--char='))?.slice(7) || null;
const onlyIds = new Set(
  process.argv
    .filter((a) => a.startsWith('--only='))
    .flatMap((a) => a.slice(7).split(','))
);

function findRefAudio(charId) {
  for (const ext of ['.wav', '.mp3', '.m4a', '.ogg']) {
    const p = path.join(refsDir, `${charId}${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function main() {
  const targets = VOICE_SCRIPTS.filter((v) => {
    if (onlyIds.size) return onlyIds.has(v.id);
    if (charFilter) return v.char === charFilter;
    return Boolean(findRefAudio(v.char));
  });

  if (!targets.length) {
    console.log(`No matching targets! Put 5-10s sample recordings in ${refsDir} (e.g. ali.wav) and pass --char=ali.`);
    process.exit(0);
  }

  console.log(`Connecting to free Space EMTIAZZ/bangla-xtts-tts for ${targets.length} clip(s)...`);
  const client = await Client.connect('EMTIAZZ/bangla-xtts-tts');

  for (const entry of targets) {
    const refPath = findRefAudio(entry.char);
    if (!refPath) {
      console.warn(`SKIP ${entry.id}: missing voice ref in scripts/voice_refs/${entry.char}.(wav|mp3)`);
      continue;
    }
    const rawWav = path.join(tmpDir, `${entry.id}.wav`);
    const outMp3 = path.join(outDir, `${entry.id}.mp3`);
    try {
      const result = await client.predict('/generate_speech', {
        text: entry.text,
        ref_audio: handle_file(fs.readFileSync(refPath)),
      });
      const url = result?.data?.[0]?.url;
      if (!url) throw new Error('Space returned no audio URL');
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fs.writeFileSync(rawWav, Buffer.from(await res.arrayBuffer()));
      execFileSync(
        'ffmpeg',
        ['-y', '-loglevel', 'error', '-i', rawWav, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=10', '-c:a', 'libmp3lame', '-b:a', '96k', outMp3],
        { stdio: 'inherit' }
      );
      console.log(`XTTS OK: ${entry.id}.mp3 (${entry.char})`);
    } catch (e) {
      console.error(`XTTS FAIL: ${entry.id} ->`, e?.message || e);
    }
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
}

main();
