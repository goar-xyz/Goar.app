import type { SfxName3D } from "./types";

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public play(name: SfxName3D): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    try {
      switch (name) {
        case "coin": {
          this.tone(ctx, 740, 1180, 0.09, "triangle", 0.14, now);
          this.tone(ctx, 1180, 1480, 0.11, "sine", 0.12, now + 0.06);
          break;
        }
        case "jump": {
          this.tone(ctx, 210, 560, 0.16, "triangle", 0.14, now);
          break;
        }
        case "shoot": {
          this.tone(ctx, 880, 240, 0.09, "sawtooth", 0.09, now);
          break;
        }
        case "boost": {
          this.tone(ctx, 160, 440, 0.24, "sawtooth", 0.11, now);
          this.noise(ctx, 0.22, 1600, 0.08, now);
          break;
        }
        case "dash": {
          this.tone(ctx, 420, 920, 0.12, "sine", 0.12, now);
          this.noise(ctx, 0.12, 2400, 0.07, now);
          break;
        }
        case "shield": {
          this.tone(ctx, 320, 640, 0.22, "sine", 0.13, now);
          this.tone(ctx, 480, 960, 0.22, "triangle", 0.09, now + 0.05);
          break;
        }
        case "hit": {
          this.tone(ctx, 150, 52, 0.18, "sawtooth", 0.18, now);
          this.noise(ctx, 0.14, 700, 0.14, now);
          break;
        }
        case "explosion": {
          this.tone(ctx, 110, 32, 0.34, "sawtooth", 0.2, now);
          this.noise(ctx, 0.32, 520, 0.2, now);
          break;
        }
        case "win": {
          const notes = [523.25, 659.25, 783.99, 1046.5];
          notes.forEach((f, idx) => {
            this.tone(ctx, f, f * 1.01, 0.16, "triangle", 0.13, now + idx * 0.08);
          });
          break;
        }
        case "gameover": {
          const notes = [392, 349.23, 311.13, 261.63];
          notes.forEach((f, idx) => {
            this.tone(ctx, f, f * 0.96, 0.22, "sawtooth", 0.12, now + idx * 0.11);
          });
          break;
        }
        case "click": {
          this.tone(ctx, 640, 520, 0.04, "sine", 0.08, now);
          break;
        }
      }
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  private tone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + dur);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private noise(
    ctx: AudioContext,
    dur: number,
    cutoffHz: number,
    vol: number,
    startTime: number
  ): void {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}

export const proceduralAudio = new ProceduralAudioEngine();
