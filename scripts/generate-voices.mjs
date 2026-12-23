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

// Distinct realistic Bengali voice profiles calibrated by gender, age & personality!
// Plus ffmpeg studio sculpting (EQ, formant/pitch shift, subtle warmth/grit/room reflection)
const PROFILES = {
  rafsan: {
    // 26yo young Dhaka male — clear, energetic, slightly tense urban voice
    voice: 'bn-BD-PradeepNeural',
    rate: '+4%',
    pitch: '+3Hz',
    ffmpeg: 'highpass=f=90,equalizer=f=220:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.4:g=2.5,acompressor=threshold=-18dB:ratio=2.6:attack=10:release=120,loudnorm=I=-15:TP=-1.5:LRA=9',
  },
  ali: {
    // 58yo elderly Old Dhaka tea stall owner — deeper, slower, warm chest resonance + gentle age texture
    voice: 'bn-IN-BashkarNeural',
    rate: '-15%',
    pitch: '-14Hz',
    ffmpeg: 'asetrate=24000*0.91,aresample=24000,atempo=1.06,highpass=f=75,equalizer=f=180:t=q:w=1.1:g=3.5,equalizer=f=950:t=q:w=1.5:g=-1.2,lowpass=f=5200,acompressor=threshold=-20dB:ratio=2.8:attack=18:release=180,aecho=0.8:0.88:28:0.12,loudnorm=I=-15:TP=-1.5:LRA=9',
  },
  neela: {
    // 24yo young Bangladeshi female — intimate, expressive, natural Dhaka voice
    voice: 'bn-BD-NabanitaNeural',
    rate: '-2%',
    pitch: '+4Hz',
    ffmpeg: 'highpass=f=110,equalizer=f=300:t=q:w=1.2:g=1.4,equalizer=f=4200:t=q:w=1.5:g=2.2,acompressor=threshold=-19dB:ratio=2.4:attack=12:release=130,aecho=0.8:0.9:35:0.10,loudnorm=I=-15:TP=-1.5:LRA=9',
  },
  jabbar: {
    // 38yo rough Old Dhaka enforcer — lower gravelly chest tone, brisk assertive pace, light analog grit
    voice: 'bn-BD-PradeepNeural',
    rate: '+3%',
    pitch: '-14Hz',
    ffmpeg: 'asetrate=24000*0.87,aresample=24000,atempo=1.14,highpass=f=70,equalizer=f=150:t=q:w=1.0:g=4.2,equalizer=f=2400:t=q:w=1.2:g=3.0,acompressor=threshold=-16dB:ratio=3.6:attack=6:release=90,loudnorm=I=-14:TP=-1.5:LRA=8',
  },
  sohel: {
    // 34yo menacing antagonist — calm chilling baritone + subtle rainy alley slapback echo
    voice: 'bn-IN-BashkarNeural',
    rate: '-8%',
    pitch: '-9Hz',
    ffmpeg: 'asetrate=24000*0.93,aresample=24000,atempo=1.04,highpass=f=70,equalizer=f=140:t=q:w=1.1:g=4.0,equalizer=f=3600:t=q:w=1.5:g=2.2,aecho=0.8:0.86:95:0.22,acompressor=threshold=-18dB:ratio=3.0:attack=12:release=150,loudnorm=I=-15:TP=-1.5:LRA=9',
  },
};

// Phone filter for lines delivered over phone call/SMS voice memo
const PHONE_EXTRA = ',highpass=f=380,lowpass=f=3400';
const PHONE_IDS = new Set(['neela_l2_sms', 'neela_end_secret']);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function synthesizeOne(entry) {
  const profile = PROFILES[entry.char];
  const rawPath = path.join(tmpDir, `${entry.id}.raw.mp3`);
  const finalPath = path.join(outDir, `${entry.id}.mp3`);

  if (fs.existsSync(finalPath) && fs.statSync(finalPath).size > 2000) {
    console.log(`SKIP (exists): ${entry.id}.mp3`);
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
      const wait = attempt * 3500;
      console.log(`RETRY ${attempt}/4 for ${entry.id} in ${wait}ms (${e?.message || e})`);
      await sleep(wait);
    }
  }
  if (lastErr) throw lastErr;

  const filterChain = profile.ffmpeg + (PHONE_IDS.has(entry.id) ? PHONE_EXTRA : '');
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-i', rawPath, '-af', filterChain, '-c:a', 'libmp3lame', '-b:a', '96k', finalPath],
    { stdio: 'inherit' }
  );
  console.log(`OK: ${entry.id}.mp3 (${entry.char})`);
  await sleep(1600);
}

async function main() {
  let ok = 0;
  let fail = 0;
  for (const entry of VOICE_SCRIPTS) {
    try {
      await synthesizeOne(entry);
      ok++;
    } catch (err) {
      fail++;
      console.error(`FAIL: ${entry.id} ->`, err?.message || err);
    }
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(`\nVoice generation complete! Success: ${ok}, Failed: ${fail}`);
}

main();
