import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EdgeTTS } from 'node-edge-tts';
import { VOICE_SCRIPTS } from '../src/data/storyData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/audio');
const tmpDir = path.resolve(__dirname, '../.tmp_audio');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

// NATURAL HUMAN-SOUNDING BENGALI VOICE PROFILES (v3 — 8 distinct Bangladeshi character timbres!)
const PROFILES = {
  rafsan: {
    voice: 'bn-BD-PradeepNeural',
    rate: '+2%',
    pitch: '+1Hz',
    ffmpeg: 'highpass=f=85,equalizer=f=240:t=q:w=1.2:g=1.2,equalizer=f=6400:t=q:w=2.0:g=-1.8,lowpass=f=9500,acompressor=threshold=-20dB:ratio=2.0:attack=16:release=140,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  ali: {
    voice: 'bn-IN-BashkarNeural',
    rate: '-12%',
    pitch: '-7Hz',
    ffmpeg: 'highpass=f=75,equalizer=f=190:t=q:w=1.1:g=2.4,equalizer=f=6200:t=q:w=2.0:g=-2.4,lowpass=f=7800,acompressor=threshold=-21dB:ratio=2.1:attack=22:release=180,aecho=0.88:0.9:22:0.06,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  neela: {
    voice: 'bn-BD-NabanitaNeural',
    rate: '-4%',
    pitch: '+1Hz',
    ffmpeg: 'highpass=f=100,equalizer=f=320:t=q:w=1.2:g=1.1,equalizer=f=6800:t=q:w=2.0:g=-2.0,lowpass=f=9200,acompressor=threshold=-21dB:ratio=1.9:attack=16:release=150,aecho=0.88:0.92:20:0.05,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  jabbar: {
    voice: 'bn-BD-PradeepNeural',
    rate: '+0%',
    pitch: '-8Hz',
    ffmpeg: 'highpass=f=72,equalizer=f=165:t=q:w=1.1:g=2.8,equalizer=f=2800:t=q:w=1.3:g=1.4,equalizer=f=6500:t=q:w=2.0:g=-2.0,lowpass=f=8500,acompressor=threshold=-18dB:ratio=2.4:attack=10:release=120,loudnorm=I=-14:TP=-1.5:LRA=9',
  },
  sohel: {
    voice: 'bn-IN-BashkarNeural',
    rate: '-9%',
    pitch: '-5Hz',
    ffmpeg: 'highpass=f=72,equalizer=f=150:t=q:w=1.1:g=2.6,equalizer=f=6000:t=q:w=2.0:g=-2.2,lowpass=f=8200,aecho=0.85:0.88:55:0.11,acompressor=threshold=-20dB:ratio=2.2:attack=14:release=150,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  majhi: {
    // 61yo weathered Buriganga boatman — slower, deeper river-mist resonance distinct from Ali Chacha
    voice: 'bn-IN-BashkarNeural',
    rate: '-16%',
    pitch: '-11Hz',
    ffmpeg: 'highpass=f=70,equalizer=f=160:t=q:w=1.1:g=3.0,equalizer=f=5600:t=q:w=2.0:g=-2.8,lowpass=f=7200,aecho=0.86:0.88:68:0.12,acompressor=threshold=-20dB:ratio=2.2:attack=24:release=190,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  vendor: {
    // 46yo lively Old Dhaka street vendor — brisk animated street-bazaar delivery
    voice: 'bn-BD-PradeepNeural',
    rate: '+7%',
    pitch: '+4Hz',
    ffmpeg: 'highpass=f=95,equalizer=f=290:t=q:w=1.2:g=1.5,equalizer=f=3100:t=q:w=1.4:g=1.2,lowpass=f=9200,acompressor=threshold=-19dB:ratio=2.1:attack=12:release=130,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  kader: {
    // 39yo energetic Old Dhaka rickshaw puller
    voice: 'bn-IN-BashkarNeural',
    rate: '+4%',
    pitch: '-2Hz',
    ffmpeg: 'highpass=f=85,equalizer=f=230:t=q:w=1.2:g=1.8,equalizer=f=2900:t=q:w=1.3:g=1.3,lowpass=f=8800,acompressor=threshold=-19dB:ratio=2.2:attack=12:release=130,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
};

const PHONE_EXTRA = ',highpass=f=360,lowpass=f=3300';
const PHONE_IDS = new Set(['neela_l2_sms', 'neela_end_secret', 'epilogue_401']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const forceRegen = process.argv.includes('--force');
const regenOnly = new Set(
  process.argv
    .filter((a) => a.startsWith('--only='))
    .flatMap((a) => a.slice(7).split(','))
);

async function synthesizeOne(entry) {
  const profile = PROFILES[entry.char] || PROFILES.rafsan;
  const rawPath = path.join(tmpDir, `${entry.id}.raw.mp3`);
  const finalPath = path.join(outDir, `${entry.id}.mp3`);

  const shouldForce = forceRegen || regenOnly.has(entry.id);
  if (!shouldForce && fs.existsSync(finalPath) && fs.statSync(finalPath).size > 2000) {
    console.log(`SKIP: ${entry.id}.mp3`);
    return;
  }

  let lastErr;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const tts = new EdgeTTS({
        voice: profile.voice,
        lang: profile.voice.slice(0, 5),
        outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
        rate: profile.rate,
        pitch: profile.pitch,
        timeout: 30000,
      });
      await tts.ttsPromise(entry.text, rawPath);
      lastErr = null;
      break;
    } catch (e) {
      lastErr = e;
      await sleep(attempt * 3200);
    }
  }
  if (lastErr) throw lastErr;

  const filterChain = profile.ffmpeg + (PHONE_IDS.has(entry.id) ? PHONE_EXTRA : '');
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-i', rawPath, '-af', filterChain, '-c:a', 'libmp3lame', '-b:a', '96k', finalPath],
    { stdio: 'inherit' }
  );
  console.log(`NATURAL OK: ${entry.id}.mp3 (${entry.char})`);
  await sleep(1400);
}

async function main() {
  let ok = 0, fail = 0;
  for (const entry of VOICE_SCRIPTS) {
    try {
      await synthesizeOne(entry);
      ok++;
    } catch (e) {
      fail++;
      console.error(`FAIL: ${entry.id} ->`, e?.message || e);
    }
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(`\nNatural voice pass done! Success: ${ok}, Failed: ${fail}`);
  process.exit(0);
}

main();
