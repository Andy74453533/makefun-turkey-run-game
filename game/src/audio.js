// Gobble Dash — sound: every effect is synthesized live with WebAudio, so
// the game ships no audio files and plays fully offline. Nothing here is a
// recording or a sample from anywhere else.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only allow audio after a user gesture; call from input handlers.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ freq, freqEnd, type, at, dur, vol }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + (at ?? 0);
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol ?? 0.5, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise({ at, dur, vol, lowpass }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + (at ?? 0);
    const len = Math.max(1, Math.floor(this.context.sampleRate * dur));
    const buffer = this.context.createBuffer(1, len, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    const gain = this.context.createGain();
    gain.gain.value = vol ?? 0.4;
    let node = src;
    if (lowpass) {
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      src.connect(filter);
      node = filter;
    }
    node.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  // The turkey's own voice: two quick descending gobbles.
  gobble() {
    this.tone({ freq: 520, freqEnd: 300, type: 'sawtooth', at: 0, dur: 0.09, vol: 0.28 });
    this.tone({ freq: 430, freqEnd: 240, type: 'sawtooth', at: 0.1, dur: 0.11, vol: 0.28 });
    this.tone({ freq: 380, freqEnd: 210, type: 'sawtooth', at: 0.22, dur: 0.13, vol: 0.22 });
  }

  jump() {
    this.tone({ freq: 280, freqEnd: 640, type: 'square', at: 0, dur: 0.14, vol: 0.16 });
  }

  dash() {
    this.noise({ at: 0, dur: 0.16, vol: 0.22, lowpass: 2400 });
  }

  corn() {
    this.tone({ freq: 880, type: 'sine', at: 0, dur: 0.08, vol: 0.3 });
    this.tone({ freq: 1318, type: 'sine', at: 0.07, dur: 0.12, vol: 0.3 });
  }

  thud() {
    this.noise({ at: 0, dur: 0.18, vol: 0.5, lowpass: 500 });
    this.tone({ freq: 140, freqEnd: 60, type: 'triangle', at: 0, dur: 0.2, vol: 0.5 });
  }

  spotted() {
    this.tone({ freq: 220, freqEnd: 440, type: 'sawtooth', at: 0, dur: 0.22, vol: 0.25 });
    this.tone({ freq: 440, freqEnd: 660, type: 'sawtooth', at: 0.2, dur: 0.22, vol: 0.22 });
  }

  caught() {
    this.tone({ freq: 392, type: 'triangle', at: 0, dur: 0.25, vol: 0.4 });
    this.tone({ freq: 311, type: 'triangle', at: 0.22, dur: 0.25, vol: 0.4 });
    this.tone({ freq: 233, type: 'triangle', at: 0.44, dur: 0.5, vol: 0.4 });
  }

  fanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      this.tone({ freq, type: 'triangle', at: i * 0.13, dur: 0.22, vol: 0.35 });
    });
    this.tone({ freq: 1319, type: 'triangle', at: 0.55, dur: 0.45, vol: 0.35 });
  }

  click() {
    this.tone({ freq: 700, freqEnd: 900, type: 'sine', at: 0, dur: 0.06, vol: 0.2 });
  }
}
