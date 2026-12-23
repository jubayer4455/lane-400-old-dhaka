// Procedural Old Dhaka Web Audio Soundscape + Realistic Character Voice Playback Manager (v3.0)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.ambientGain = null;
    this.rainGain = null;
    this.rainNode = null;
    this.kettleNode = null;
    this.currentVoice = null;
    this.voiceCallbacks = null;
    this.voiceAnalyser = null;
    this.voiceData = null;
    this.initialized = false;
    this.rickshawTimer = null;
    this.heartbeatTimer = null;
    this.radioStaticNode = null;
    this.radioStaticGain = null;
  }

  init() {
    if (this.initialized) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.85;
    this.masterGain.connect(this.ctx.destination);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.34;
    this.ambientGain.connect(this.masterGain);

    this.startRainAndTinRoof();
    this.startKettleAmbience();
    this.scheduleRickshawBell();
    this.initialized = true;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(flag) {
    this.muted = flag;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(flag ? 0 : 0.85, this.ctx.currentTime, 0.08);
    }
    if (this.currentVoice) {
      this.currentVoice.muted = flag;
    }
  }

  setRainIntensity(level = 0.5) {
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(Math.max(0.25, Math.min(0.95, level)), this.ctx.currentTime, 0.6);
    }
  }

  startRainAndTinRoof() {
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.55;

    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.5;
    this.rainGain = rainGain;

    noise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(this.ambientGain);
    noise.start();
    this.rainNode = noise;
  }

  startKettleAmbience() {
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.2;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3400;

    const g = this.ctx.createGain();
    g.gain.value = 0.06;

    src.connect(hp);
    hp.connect(g);
    g.connect(this.ambientGain);
    src.start();
    this.kettleNode = src;
  }

  scheduleRickshawBell() {
    if (this.rickshawTimer) clearInterval(this.rickshawTimer);
    this.rickshawTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const r = Math.random();
      if (r < 0.35) this.playRickshawBell();
      else if (r < 0.58) this.playDhakaHorn();
      else if (r < 0.68) this.playBusHorn();
    }, 8500);
  }

  playDhakaHorn() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.16].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc.frequency.value = 390;
      osc2.frequency.value = 492;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(0.028, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
      osc.connect(lp);
      osc2.connect(lp);
      lp.connect(g);
      g.connect(this.ambientGain);
      osc.start(now + offset);
      osc2.start(now + offset);
      osc.stop(now + offset + 0.13);
      osc2.stop(now + offset + 0.13);
    });
  }

  playBusHorn() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.value = 185;
    osc2.frequency.value = 233;
    lp.type = 'lowpass';
    lp.frequency.value = 720;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.04, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(this.ambientGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.4);
    osc2.stop(now + 0.4);
  }

  playPoliceSiren() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.55);
    osc.frequency.linearRampToValueAtTime(580, now + 1.1);
    osc.frequency.linearRampToValueAtTime(900, now + 1.65);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.032, now + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);
    osc.connect(g);
    g.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 1.8);
  }

  playDogBark() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.24].forEach((off) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now + off);
      osc.frequency.exponentialRampToValueAtTime(140, now + off + 0.13);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.exponentialRampToValueAtTime(0.07, now + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.15);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 650;
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(now + off);
      osc.stop(now + off + 0.16);
    });
  }

  playFootstep() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.06);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520 + Math.random() * 180;
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.value = 0.09;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  playShutter() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.value = 0.24;
    s.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    s.start(now);
  }

  playRickshawBell(loud = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.13].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2220 + Math.random() * 140, now + offset);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(loud ? 0.11 : 0.038, now + offset + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.28);
      osc.connect(g);
      g.connect(loud ? this.masterGain : this.ambientGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.3);
    });
  }

  playDawnBirds() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // Soft uplifting Dhaka dawn birdsong + distant morning chime resonance
    [0.0, 0.35, 0.9, 1.22, 1.85, 2.2].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = idx % 2 === 0 ? 1950 : 2350;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base + 520, now + offset + 0.08);
      osc.frequency.exponentialRampToValueAtTime(base - 180, now + offset + 0.16);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(0.045, now + offset + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    });
    // Warm distant dawn drone chord
    [220, 277.18, 329.63].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.025, now + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 3.3);
    });
  }

  playCupClink() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.12].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 3100 : 3480, now + off);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.exponentialRampToValueAtTime(0.06, now + off + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + off);
      osc.stop(now + off + 0.16);
    });
  }

  playGlassBreak() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.42);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
    }
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const g = this.ctx.createGain();
    g.gain.value = 0.28;
    s.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    s.start(now);
    // Scattered glass shards ringing
    [0.02, 0.08, 0.16, 0.25].forEach((off) => {
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 2600 + Math.random() * 2800;
      og.gain.setValueAtTime(0.055, now + off);
      og.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.11);
      osc.connect(og);
      og.connect(this.masterGain);
      osc.start(now + off);
      osc.stop(now + off + 0.12);
    });
  }

  startRadioStatic() {
    if (!this.ctx || this.radioStaticNode) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.value = this.muted ? 0 : 0.06;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start();
    this.radioStaticNode = src;
    this.radioStaticGain = g;
  }

  stopRadioStatic() {
    if (this.radioStaticNode) {
      try { this.radioStaticNode.stop(); } catch { /* ignore */ }
      this.radioStaticNode = null;
      this.radioStaticGain = null;
    }
  }

  playSFX(type) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    if (type === 'notify') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.setValueAtTime(1080, now + 0.09);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (type === 'clue') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (type === 'blackout') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.55);
    } else if (type === 'rewind') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.9);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.0);
    } else if (type === 'switch') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(110, now + 0.04);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'morse') {
      const dots = [0, 0.14, 0.28, 0.42, 0.72, 1.0, 1.28, 1.6];
      dots.forEach((t, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 960;
        const dur = idx >= 4 ? 0.18 : 0.08;
        g.gain.setValueAtTime(0.1, now + t);
        g.gain.exponentialRampToValueAtTime(0.001, now + t + dur);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + t);
        osc.stop(now + t + dur + 0.02);
      });
    } else if (type === 'thunder') {
      const len = this.ctx.sampleRate * 1.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5 * Math.pow(1 - i / len, 1.5);
      }
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 250;
      const g = this.ctx.createGain();
      g.gain.value = 0.62;
      s.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      s.start();
    }
  }

  setHeartbeat(active) {
    if (active && !this.heartbeatTimer) {
      this.heartbeatTimer = setInterval(() => {
        if (!this.ctx || this.muted) return;
        const now = this.ctx.currentTime;
        [0, 0.22].forEach((offset, idx) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
          osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.14);
          g.gain.setValueAtTime(idx === 0 ? 0.22 : 0.14, now + offset);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now + offset);
          osc.stop(now + offset + 0.18);
        });
      }, 1050);
    } else if (!active && this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  stopVoice() {
    if (this.currentVoice) {
      this.currentVoice.pause();
      this.currentVoice.currentTime = 0;
      this.currentVoice = null;
    }
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0.34, this.ctx.currentTime, 0.2);
    }
    if (this.voiceCallbacks?.onEnd) {
      this.voiceCallbacks.onEnd();
    }
    this.voiceCallbacks = null;
  }

  playVoice(voiceId, { onStart, onEnd } = {}) {
    this.stopVoice();
    if (!voiceId) return;
    this.init();
    this.resume();

    const audio = new Audio(`./audio/${voiceId}.mp3`);
    audio.preload = 'auto';
    audio.muted = this.muted;
    audio.volume = 1.0;

    try {
      if (this.ctx) {
        const srcNode = this.ctx.createMediaElementSource(audio);
        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = 128;
        srcNode.connect(analyser);
        analyser.connect(this.masterGain);
        this.voiceAnalyser = analyser;
        this.voiceData = new Uint8Array(analyser.frequencyBinCount);
      }
    } catch {
      this.voiceAnalyser = null;
    }

    this.currentVoice = audio;
    this.voiceCallbacks = { onStart, onEnd };

    audio.addEventListener('play', () => {
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.15);
      }
      onStart?.();
    });

    const finish = () => {
      if (this.currentVoice === audio) {
        this.currentVoice = null;
        if (this.ambientGain && this.ctx) {
          this.ambientGain.gain.setTargetAtTime(0.34, this.ctx.currentTime, 0.25);
        }
        onEnd?.();
        this.voiceCallbacks = null;
      }
    };

    audio.addEventListener('ended', finish);
    audio.addEventListener('error', finish);
    audio.play().catch(finish);
  }

  getVoiceAmplitude() {
    if (!this.currentVoice || !this.voiceAnalyser || !this.voiceData) return 0;
    this.voiceAnalyser.getByteFrequencyData(this.voiceData);
    let sum = 0;
    for (let i = 2; i < 24; i++) sum += this.voiceData[i];
    return Math.min(1, sum / (22 * 155));
  }
}

export const soundEngine = new SoundEngine();
