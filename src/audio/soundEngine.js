// Procedural Old Dhaka Web Audio Soundscape + Realistic Character Voice Playback Manager

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.ambientGain = null;
    this.rainNode = null;
    this.kettleNode = null;
    this.currentVoice = null;
    this.voiceCallbacks = null;
    this.voiceAnalyser = null;
    this.voiceData = null;
    this.initialized = false;
    this.rickshawTimer = null;
    this.heartbeatTimer = null;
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
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(flag ? 0 : 0.85, this.ctx.currentTime, 0.08);
    }
    if (this.currentVoice) {
      this.currentVoice.muted = flag;
    }
  }

  startRainAndTinRoof() {
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pink-ish rain noise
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

    noise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(this.ambientGain);
    noise.start();
    this.rainNode = noise;
  }

  startKettleAmbience() {
    // Soft high-mid hiss symbolizing Ali Chacha's steaming tea kettle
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
    }, 9000);
  }

  playDhakaHorn() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // Classic distant Dhaka double-beep CNG/car horn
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
      g.gain.exponentialRampToValueAtTime(0.025, now + offset + 0.02);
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

  playRickshawBell() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2200 + Math.random() * 140, now + offset);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(0.035, now + offset + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.28);
      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.3);
    });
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
      // Camera shutter + detective chime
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
      // Tube-light pop + deep thud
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
      // Morse pattern for 4-0-0-3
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
      const len = this.ctx.sampleRate * 1.4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5 * Math.pow(1 - i / len, 1.6);
      }
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      const g = this.ctx.createGain();
      g.gain.value = 0.6;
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

    // Connect real Bengali voice audio to Web Audio AnalyserNode for true syllable-synced lip-sync!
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
      // Auto-duck rain & ambient while character speaks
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
    this.voiceAnalyser.getByteTimeDomainData(this.voiceData);
    let sum = 0;
    for (let i = 0; i < this.voiceData.length; i++) {
      const v = (this.voiceData[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / this.voiceData.length) * 5.2);
  }
}

export const soundEngine = new SoundEngine();
