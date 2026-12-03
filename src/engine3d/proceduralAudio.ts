import type { SfxName3D, SoundscapePresetId } from "./types";

interface ActiveAmbience {
  preset: SoundscapePresetId;
  masterGain: GainNode;
  nodes: AudioNode[];
  timers: ReturnType<typeof setInterval>[];
}

class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private activeAmbience: ActiveAmbience | null = null;
  private desiredSoundscape: { preset: SoundscapePresetId; volume: number } = {
    preset: "none",
    volume: 0.24,
  };
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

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
    if (m) {
      this.stopAmbience();
    } else if (this.desiredSoundscape.preset !== "none") {
      this.setSoundscape(this.desiredSoundscape.preset, this.desiredSoundscape.volume);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stopAmbience(): void {
    if (this.activeAmbience) {
      for (const timer of this.activeAmbience.timers) {
        clearInterval(timer);
      }
      for (const node of this.activeAmbience.nodes) {
        try {
          if ("stop" in node && typeof (node as AudioScheduledSourceNode).stop === "function") {
            (node as AudioScheduledSourceNode).stop();
          }
          node.disconnect();
        } catch {
          // Ignore teardown errors
        }
      }
      try {
        this.activeAmbience.masterGain.disconnect();
      } catch {
        // Ignore teardown errors
      }
      this.activeAmbience = null;
    }

    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // ignore
      }
      this.engineOsc = null;
    }
    if (this.engineSubOsc) {
      try {
        this.engineSubOsc.stop();
        this.engineSubOsc.disconnect();
      } catch {
        // ignore
      }
      this.engineSubOsc = null;
    }
    if (this.engineFilter) {
      try {
        this.engineFilter.disconnect();
      } catch {
        // ignore
      }
      this.engineFilter = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch {
        // ignore
      }
      this.engineGain = null;
    }
  }

  /**
   * Layered procedural Web Audio ambient soundscapes inspired by high-craft
   * browser worlds (ocean surf, rainforest wind, rain squalls, summer night
   * crickets, orbital reactor hum, warm dusk cityscape). Zero external audio files.
   */
  public setSoundscape(preset: SoundscapePresetId, volume = 0.22): void {
    this.desiredSoundscape = { preset, volume };
    if (preset === "none" || this.muted) {
      this.stopAmbience();
      return;
    }
    if (this.activeAmbience?.preset === preset) {
      return;
    }
    this.stopAmbience();

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const masterGain = ctx.createGain();
      const clampedVol = Math.max(0.02, Math.min(0.45, volume));
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(clampedVol, ctx.currentTime + 0.8);
      masterGain.connect(ctx.destination);

      const nodes: AudioNode[] = [];
      const timers: ReturnType<typeof setInterval>[] = [];

      const createLoopingNoise = (
        seconds: number,
        pink: boolean,
        filterType: BiquadFilterType,
        freq: number,
        q: number,
        gainAmount: number
      ) => {
        const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          if (pink) {
            b0 = 0.997 * b0 + white * 0.029;
            b1 = 0.985 * b1 + white * 0.032;
            b2 = 0.95 * b2 + white * 0.048;
            data[i] = (b0 + b1 + b2 + white * 0.08) * 1.4;
          } else {
            data[i] = white * 0.45;
          }
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = freq;
        filter.Q.value = q;

        const g = ctx.createGain();
        g.gain.value = gainAmount;

        src.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        src.start();
        nodes.push(src, filter, g);
        return { src, filter, gain: g };
      };

      if (preset === "ocean-surf") {
        const surf = createLoopingNoise(3.5, true, "lowpass", 420, 0.9, 0.45);
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 220;
        lfo.connect(lfoGain);
        lfoGain.connect(surf.filter.frequency);
        lfo.start();
        nodes.push(lfo, lfoGain);
      } else if (preset === "jungle-breeze") {
        const canopy = createLoopingNoise(3.0, true, "bandpass", 680, 1.3, 0.35);
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.22;
        lfoGain.gain.value = 240;
        lfo.connect(lfoGain);
        lfoGain.connect(canopy.filter.frequency);
        lfo.start();
        nodes.push(lfo, lfoGain);

        // Occasional distant tropical bird chirp
        const birdTimer = setInterval(() => {
          if (this.muted || !this.ctx || this.ctx.state !== "running") return;
          const t = this.ctx.currentTime;
          const base = 1650 + Math.random() * 650;
          this.tone(this.ctx, base, base * 1.32, 0.09, "sine", 0.025, t);
          this.tone(this.ctx, base * 1.25, base * 0.92, 0.11, "sine", 0.02, t + 0.1);
        }, 3800);
        timers.push(birdTimer);
      } else if (preset === "rain-squall") {
        createLoopingNoise(2.4, false, "bandpass", 2100, 0.65, 0.22);
        createLoopingNoise(3.2, true, "lowpass", 340, 0.8, 0.34);
      } else if (preset === "night-crickets") {
        createLoopingNoise(3.0, true, "lowpass", 280, 0.7, 0.24);
        const cricketTimer = setInterval(() => {
          if (this.muted || !this.ctx || this.ctx.state !== "running") return;
          const t = this.ctx.currentTime;
          const freq = 3950 + Math.random() * 420;
          for (let k = 0; k < 3; k++) {
            this.tone(this.ctx, freq, freq + 60, 0.035, "sine", 0.016, t + k * 0.055);
          }
        }, 1600);
        timers.push(cricketTimer);
      } else if (preset === "orbital-hum") {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.value = 62;
        osc2.frequency.value = 93.2;
        filt.type = "lowpass";
        filt.frequency.value = 210;
        g.gain.value = 0.26;
        osc1.connect(filt);
        osc2.connect(filt);
        filt.connect(g);
        g.connect(masterGain);
        osc1.start();
        osc2.start();
        nodes.push(osc1, osc2, filt, g);
      } else if (preset === "city-dusk") {
        createLoopingNoise(3.5, true, "lowpass", 260, 0.9, 0.36);
        const drone = ctx.createOscillator();
        const droneGain = ctx.createGain();
        drone.type = "sine";
        drone.frequency.value = 78;
        droneGain.gain.value = 0.12;
        drone.connect(droneGain);
        droneGain.connect(masterGain);
        drone.start();
        nodes.push(drone, droneGain);
      }

      this.activeAmbience = { preset, masterGain, nodes, timers };
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  /**
   * Continuous pitch-modulated hover/engine/train hum driven by speed 0..1.
   */
  public setEngineRpm(rpm01: number): void {
    const clamped = Math.max(0, Math.min(1, rpm01));
    if (this.muted || clamped <= 0.01) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (!this.engineOsc || !this.engineSubOsc || !this.engineGain || !this.engineFilter) {
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        sub.type = "triangle";
        filter.type = "lowpass";
        filter.frequency.value = 260;
        gain.gain.value = 0.0001;

        osc.connect(filter);
        sub.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        sub.start();

        this.engineOsc = osc;
        this.engineSubOsc = sub;
        this.engineFilter = filter;
        this.engineGain = gain;
      }

      const now = ctx.currentTime;
      const baseHz = 54 + clamped * 142;
      this.engineOsc.frequency.setTargetAtTime(baseHz, now, 0.06);
      this.engineSubOsc.frequency.setTargetAtTime(baseHz * 0.5, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(190 + clamped * 680, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.028 + clamped * 0.045, now, 0.08);
    } catch {
      // Ignore audio engine errors
    }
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
        case "chime": {
          this.tone(ctx, 880, 1320, 0.16, "sine", 0.1, now);
          this.tone(ctx, 1320, 1760, 0.22, "triangle", 0.08, now + 0.05);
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
        case "reload": {
          this.tone(ctx, 320, 420, 0.06, "square", 0.06, now);
          this.tone(ctx, 480, 740, 0.08, "triangle", 0.08, now + 0.11);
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
        case "grind": {
          this.noise(ctx, 0.18, 3200, 0.09, now);
          this.tone(ctx, 520, 680, 0.14, "sawtooth", 0.045, now);
          break;
        }
        case "splash": {
          this.noise(ctx, 0.28, 1250, 0.13, now);
          this.tone(ctx, 260, 110, 0.18, "sine", 0.07, now);
          break;
        }
        case "firework": {
          this.tone(ctx, 130, 42, 0.26, "sine", 0.16, now);
          this.noise(ctx, 0.36, 2200, 0.14, now + 0.02);
          this.tone(ctx, 1480, 960, 0.09, "sine", 0.05, now + 0.08);
          this.tone(ctx, 1820, 1220, 0.1, "sine", 0.04, now + 0.14);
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
