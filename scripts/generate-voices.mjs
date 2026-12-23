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

// NATURAL HUMAN-SOUNDING BENGALI VOICE PROFILES (v4 — 8 distinctly separated Bangladeshi character timbres!)
// Re-balanced base neural voices:
//   - PradeepNeural (bn-BD): rafsan (young reporter), jabbar (rough deep thug), vendor (brisk bazaar), kader (energetic rickshaw)
//   - BashkarNeural (bn-IN): ali (warm tea-stall elder), sohel (cold echoing mastermind), majhi (deep river-mist elder)
//   - NabanitaNeural (bn-BD): neela (young determined woman)
// Tip: Drop real human recordings (or free EMTIAZZ/bangla-xtts-tts clones via scripts/xtts-clone-voices.mjs) into public/audio/!
const PROFILES = {
  rafsan: {
    voice: 'bn-BD-PradeepNeural',
    rate: '+4%',
    pitch: '+2Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=90,equalizer=f=260:t=q:w=1.2:g=1.4,equalizer=f=3200:t=q:w=1.4:g=0.9,equalizer=f=6600:t=q:w=2.0:g=-1.5,lowpass=f=9800,acompressor=threshold=-20dB:ratio=2.0:attack=14:release=120,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  ali: {
    voice: 'bn-IN-BashkarNeural',
    rate: '-5%',
    pitch: '-7Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=75,equalizer=f=185:t=q:w=1.1:g=2.6,equalizer=f=1100:t=q:w=1.5:g=0.8,equalizer=f=5900:t=q:w=2.0:g=-2.6,lowpass=f=7600,acompressor=threshold=-21dB:ratio=2.1:attack=20:release=160,aecho=0.88:0.9:18:0.05,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  neela: {
    voice: 'bn-BD-NabanitaNeural',
    rate: '-1%',
    pitch: '+1Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=105,equalizer=f=330:t=q:w=1.2:g=1.2,equalizer=f=3600:t=q:w=1.4:g=0.8,equalizer=f=7000:t=q:w=2.0:g=-1.8,lowpass=f=9500,acompressor=threshold=-21dB:ratio=1.9:attack=14:release=140,aecho=0.9:0.92:16:0.04,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  jabbar: {
    voice: 'bn-BD-PradeepNeural',
    rate: '+2%',
    pitch: '-10Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=68,equalizer=f=150:t=q:w=1.0:g=3.6,equalizer=f=2600:t=q:w=1.2:g=2.0,equalizer=f=6200:t=q:w=2.0:g=-2.2,lowpass=f=8200,acompressor=threshold=-17dB:ratio=2.7:attack=8:release=110,loudnorm=I=-14:TP=-1.5:LRA=9',
  },
  sohel: {
    voice: 'bn-IN-BashkarNeural',
    rate: '-4%',
    pitch: '-4Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=70,equalizer=f=145:t=q:w=1.1:g=2.8,equalizer=f=2400:t=q:w=1.4:g=1.0,equalizer=f=5800:t=q:w=2.0:g=-2.4,lowpass=f=8000,aecho=0.84:0.86:62:0.14,acompressor=threshold=-20dB:ratio=2.3:attack=14:release=150,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  majhi: {
    voice: 'bn-IN-BashkarNeural',
    rate: '-10%',
    pitch: '-12Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=68,equalizer=f=155:t=q:w=1.1:g=3.4,equalizer=f=5200:t=q:w=2.0:g=-3.0,lowpass=f=6800,aecho=0.85:0.86:78:0.16,acompressor=threshold=-20dB:ratio=2.2:attack=22:release=180,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  vendor: {
    voice: 'bn-BD-PradeepNeural',
    rate: '+9%',
    pitch: '+5Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=100,equalizer=f=300:t=q:w=1.2:g=1.6,equalizer=f=3200:t=q:w=1.4:g=1.4,lowpass=f=9400,acompressor=threshold=-19dB:ratio=2.1:attack=10:release=115,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
  kader: {
    voice: 'bn-BD-PradeepNeural',
    rate: '+11%',
    pitch: '-3Hz',
    ffmpeg: 'silenceremove=start_periods=1:start_threshold=-46dB,highpass=f=88,equalizer=f=220:t=q:w=1.2:g=2.1,equalizer=f=2900:t=q:w=1.3:g=1.8,lowpass=f=8600,acompressor=threshold=-18dB:ratio=2.3:attack=10:release=120,loudnorm=I=-15:TP=-1.5:LRA=10',
  },
};

const PHONE_EXTRA = ',highpass=f=360,lowpass=f=3300';
const PHONE_IDS = new Set(['neela_l2_sms', 'neela_l4_call', 'neela_end_secret', 'epilogue_401', 'rec_old_03_voice']);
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
