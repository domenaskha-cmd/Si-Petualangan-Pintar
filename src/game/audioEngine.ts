// Procedural cheerful Web Audio synthesizer for Si Petualangan Pintar
// Zero external asset downloads needed — instant playback on mobile & desktop!

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicMuted = false;
  private sfxMuted = false;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private isPlayingMusic = false;
  private lastFootstepAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && !this.musicMuted && !this.isPlayingMusic) {
      this.startMusic();
    }
  }

  public setMuted(sfxMuted: boolean, musicMuted: boolean) {
    this.sfxMuted = sfxMuted;
    this.musicMuted = musicMuted;
    if (musicMuted) {
      this.stopMusic();
    } else if (this.ctx && this.ctx.state === "running" && !this.isPlayingMusic) {
      this.startMusic();
    }
  }

  public isSfxMuted() {
    return this.sfxMuted;
  }

  public isMusicMuted() {
    return this.musicMuted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "triangle",
    volume = 0.08,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideToFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Cheerful C-major pentatonic upbeat adventure loop (marimba + soft bass)
  public startMusic() {
    if (this.musicMuted || this.isPlayingMusic || typeof window === "undefined") {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlayingMusic = true;

    // 32-step bouncy sunny melody (Hz, 0 = rest)
    const melody = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 880.0, 0,
      783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
      587.33, 0, 659.25, 783.99, 880.0, 0, 1046.5, 0,
      880.0, 783.99, 659.25, 587.33, 523.25, 0, 392.0, 0,
    ];

    const bass = [
      261.63, 0, 0, 0, 196.0, 0, 0, 0,
      220.0, 0, 0, 0, 196.0, 0, 0, 0,
      174.61, 0, 0, 0, 196.0, 0, 0, 0,
      261.63, 0, 196.0, 0, 261.63, 0, 0, 0,
    ];

    const tick = () => {
      if (this.musicMuted || !this.isPlayingMusic) return;
      if (this.ctx && this.ctx.state === "running") {
        const i = this.stepIndex % melody.length;
        const m = melody[i];
        const b = bass[i];
        if (m > 0) {
          this.playTone(m, 0.21, "triangle", 0.032);
          this.playTone(m * 2, 0.08, "sine", 0.008);
        }
        if (b > 0) {
          this.playTone(b, 0.34, "sine", 0.028);
        }
        this.stepIndex++;
      }
      this.musicTimer = window.setTimeout(tick, 220);
    };

    tick();
  }

  public stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playClick() {
    if (this.sfxMuted) return;
    this.playTone(580, 0.06, "sine", 0.08, 0, 760);
  }

  public playJump() {
    if (this.sfxMuted) return;
    this.playTone(260, 0.19, "sine", 0.11, 0, 620);
    this.playTone(390, 0.12, "triangle", 0.05, 0.03, 740);
  }

  public playStep(sprinting = false) {
    if (this.sfxMuted) return;
    const now = performance.now();
    const interval = sprinting ? 210 : 320;
    if (now - this.lastFootstepAt < interval) return;
    this.lastFootstepAt = now;
    const base = sprinting ? 175 : 145;
    this.playTone(base + Math.random() * 25, 0.045, "triangle", 0.028, 0, 90);
  }

  public playCoin() {
    if (this.sfxMuted) return;
    this.playTone(987.77, 0.09, "sine", 0.11, 0);
    this.playTone(1318.51, 0.22, "sine", 0.11, 0.075);
  }

  public playNpcHello() {
    if (this.sfxMuted) return;
    this.playTone(440, 0.08, "triangle", 0.09, 0);
    this.playTone(554.37, 0.08, "triangle", 0.09, 0.06);
    this.playTone(659.25, 0.14, "triangle", 0.09, 0.12);
  }

  public playCorrect() {
    if (this.sfxMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, "triangle", 0.12, idx * 0.075);
      this.playTone(n * 1.5, 0.12, "sine", 0.035, idx * 0.075);
    });
  }

  public playWrong() {
    if (this.sfxMuted) return;
    // Gentle friendly encouraging "oops" sound (never harsh!)
    this.playTone(330, 0.16, "triangle", 0.09, 0, 290);
    this.playTone(260, 0.26, "triangle", 0.08, 0.14, 220);
  }

  public playLevelUp() {
    if (this.sfxMuted) return;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 880, 1046.5, 1318.5];
    const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.64];
    fanfare.forEach((n, i) => {
      this.playTone(n, i === fanfare.length - 1 ? 0.55 : 0.18, "triangle", 0.13, times[i]);
    });
  }

  public playPortal() {
    if (this.sfxMuted) return;
    this.playTone(320, 0.4, "sine", 0.1, 0, 960);
    this.playTone(480, 0.35, "triangle", 0.07, 0.08, 1280);
  }
}

export const soundEngine = new SoundEngine();
