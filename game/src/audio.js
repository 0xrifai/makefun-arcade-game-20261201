// SoundBank: every sound and the music loop in Lumen Drift, synthesized
// live with WebAudio. No audio files, no network — just oscillators, noise
// and envelopes shaped in code.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only let audio start after a gesture; call this from input.
  ensureAudio() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone({ frequency, endFrequency, duration, type, volume, delay }) {
    if (!this.context || this.muted) return;
    const startAt = this.context.currentTime + (delay || 0);
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, endFrequency),
        startAt + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume || 0.2, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.05);
  }

  noiseBurst({ duration, volume, lowpass }) {
    if (!this.context || this.muted) return;
    const startAt = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume || 0.3, startAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(startAt);
  }

  // Pickup blip climbs in pitch as the combo streak grows.
  playCollect(streak) {
    const step = Math.min(streak, 16);
    const base = 520 * Math.pow(1.0595, step);
    this.tone({ frequency: base, endFrequency: base * 1.5, duration: 0.14, type: 'sine', volume: 0.22 });
    this.tone({ frequency: base * 2, duration: 0.08, type: 'triangle', volume: 0.08 });
  }

  playGraze() {
    this.tone({ frequency: 880, endFrequency: 1320, duration: 0.07, type: 'sine', volume: 0.1 });
  }

  playDash() {
    this.noiseBurst({ duration: 0.18, volume: 0.16, lowpass: 2400 });
    this.tone({ frequency: 220, endFrequency: 660, duration: 0.16, type: 'sawtooth', volume: 0.06 });
  }

  playHit() {
    this.noiseBurst({ duration: 0.35, volume: 0.4, lowpass: 500 });
    this.tone({ frequency: 160, endFrequency: 40, duration: 0.4, type: 'sawtooth', volume: 0.25 });
  }

  playSurge() {
    [523, 659, 784, 1047].forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.16, delay: i * 0.07 });
    });
  }

  playWaveClear(wave) {
    const root = 392 * Math.pow(1.0595, Math.min(wave, 12));
    [0, 4, 7, 12].forEach((semitones, i) => {
      this.tone({
        frequency: root * Math.pow(1.0595, semitones),
        duration: 0.22,
        type: 'triangle',
        volume: 0.18,
        delay: i * 0.09,
      });
    });
  }

  playGameOver() {
    [392, 311, 233, 175].forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.4, type: 'triangle', volume: 0.2, delay: i * 0.22 });
    });
  }

  playStart() {
    [262, 392, 523].forEach((frequency, i) => {
      this.tone({ frequency, duration: 0.18, type: 'triangle', volume: 0.16, delay: i * 0.08 });
    });
  }

  // A slow pulsing bass line under a sparse pentatonic sparkle.
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const bassNotes = [55, 55, 65.41, 49];
    const sparkleNotes = [523.25, 587.33, 659.25, 783.99, 880];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const bar = this.musicStep % 8;
      if (bar === 0) {
        const bass = bassNotes[Math.floor(this.musicStep / 8) % bassNotes.length];
        this.tone({ frequency: bass, duration: 0.9, type: 'sine', volume: 0.14 });
        this.tone({ frequency: bass * 2, duration: 0.5, type: 'triangle', volume: 0.05 });
      }
      if (this.musicStep % 3 === 1) {
        const note = sparkleNotes[Math.floor(Math.random() * sparkleNotes.length)];
        this.tone({ frequency: note, duration: 0.3, type: 'sine', volume: 0.035 });
      }
      this.musicStep += 1;
    }, 300);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
