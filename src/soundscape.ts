import * as THREE from 'three';

/**
 * Procedural 3D Spatial Soundscape for Monasterio de Santa María de Bonaval (Issue #8)
 * Powered 100% by Web Audio API (zero external audio dependencies, offline & GitHub Pages ready):
 *  - Distance-attenuated Río Jarama water murmur
 *  - Sierra Norte breeze through poplars & holm oaks
 *  - Occasional distant daytime valley birds
 *  - Soft monastic Cistercian acoustic drone when inside the Tour Interior
 *  - Synthesized medieval bronze bell (espadaña) at Angelus (12:00), Vespers (18:00) or on demand
 *  - Automatic volume ducking whenever the neural audio guide is speaking
 */
export class BonavalSoundscape {
  public enabled = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private interiorChoirGain: GainNode | null = null;
  private masterVolume = 0.65;

  private nextBirdTime = 0;
  private lastBellHour = -1;

  private initContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Generate 3-second seamless pink noise buffer for river & wind
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, len, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    // 1. Río Jarama soft water murmur (lowpass + gentle LFO)
    const riverSrc = ctx.createBufferSource();
    riverSrc.buffer = noiseBuffer;
    riverSrc.loop = true;

    const riverFilter = ctx.createBiquadFilter();
    riverFilter.type = 'lowpass';
    riverFilter.frequency.value = 520;
    riverFilter.Q.value = 0.7;

    const riverLfo = ctx.createOscillator();
    riverLfo.frequency.value = 0.18;
    const riverLfoGain = ctx.createGain();
    riverLfoGain.gain.value = 140;
    riverLfo.connect(riverLfoGain);
    riverLfoGain.connect(riverFilter.frequency);
    riverLfo.start();

    const riverGain = ctx.createGain();
    riverGain.gain.value = 0.25;
    riverSrc.connect(riverFilter);
    riverFilter.connect(riverGain);
    riverGain.connect(master);
    riverSrc.start();
    this.riverGain = riverGain;

    // 2. Sierra Norte mountain breeze (bandpass with slow gust modulation)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 2.2;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.09;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 150;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0.22;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windGain = windGain;

    // 3. Soft Cistercian interior monastic resonance / chant pad (D3 + A3 + D4 open fifth)
    const choirGain = ctx.createGain();
    choirGain.gain.value = 0.0;
    const choirFilter = ctx.createBiquadFilter();
    choirFilter.type = 'lowpass';
    choirFilter.frequency.value = 460;
    choirFilter.connect(choirGain);
    choirGain.connect(master);

    const freqs = [146.83, 220.0, 293.66]; // D3, A3, D4 serene Gregorian modal fifth
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.055 : 0.032;
      osc.connect(g);
      g.connect(choirFilter);
      osc.start();
    });
    this.interiorChoirGain = choirGain;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.initContext();
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      this.nextBirdTime = (this.ctx?.currentTime ?? 0) + 2.5;
    } else if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    }
    return this.enabled;
  }

  public setVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
  }

  /**
   * Synthesizes a realistic medieval bronze monastic bell toll (espadaña de Bonaval).
   */
  public playBell(): void {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = this.ctx.currentTime;
    // Ensure audible even if ambient soundscape is muted
    const out = this.ctx.createGain();
    out.gain.value = Math.max(0.28, this.masterVolume * 0.55);
    out.connect(this.ctx.destination);

    // Classic bronze bell inharmonic partials (fundamental ~262 Hz C4)
    const partials: [number, number, number][] = [
      [261.6, 0.42, 4.8],
      [523.2, 0.24, 3.6],
      [622.3, 0.18, 3.0], // minor third tierce characteristic of church bells
      [784.0, 0.12, 2.4],
      [1046.5, 0.09, 1.7],
    ];

    for (const [freq, amp, decay] of partials) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(env);
      env.connect(out);
      osc.start(now);
      osc.stop(now + decay + 0.1);
    }
  }

  private playDistantBird(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = 2600 + Math.random() * 1100;
    const notes = 2 + Math.floor(Math.random() * 2);

    for (let i = 0; i < notes; i++) {
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.18 + Math.random() * 0.15), t + 0.05);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t + 0.11);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.018, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.14);
    }
  }

  /**
   * Call once per frame with camera position, interior tour status, time of day, and audio-guide speaking flag.
   */
  public update(
    cameraPos: THREE.Vector3,
    isInterior: boolean,
    currentHour: number,
    isNarratorSpeaking: boolean
  ): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.riverGain || !this.windGain || !this.interiorChoirGain) {
      return;
    }

    const now = this.ctx.currentTime;
    // Automatic ducking when the neural audio guide is speaking
    const duckFactor = isNarratorSpeaking ? 0.25 : 1.0;
    this.masterGain.gain.setTargetAtTime(this.masterVolume * duckFactor, now, 0.25);

    // Distance attenuation to Río Jarama (flows along Z ~ -60)
    const distToRiver = Math.max(0, Math.abs(cameraPos.z + 60) - 18);
    const riverAtten = Math.max(0.08, Math.min(1, 1 - distToRiver / 110));

    // Crossfade exterior wind/river vs. serene interior monastic acoustics
    const extFactor = isInterior ? 0.18 : 1.0;
    this.riverGain.gain.setTargetAtTime(0.32 * riverAtten * extFactor, now, 0.4);
    this.windGain.gain.setTargetAtTime(0.24 * extFactor, now, 0.4);
    this.interiorChoirGain.gain.setTargetAtTime(isInterior ? 0.36 : 0.0, now, 0.6);

    // Occasional distant valley birds outdoors during daytime
    const isDaytime = currentHour >= 6.5 && currentHour <= 19.5;
    if (!isInterior && isDaytime && now >= this.nextBirdTime) {
      this.playDistantBird();
      this.nextBirdTime = now + 4.5 + Math.random() * 6.5;
    }

    // Automatic Angelus (12:00) & Vespers (18:00) bell chime when slider hits noon/vespers
    const roundedHour = Math.round(currentHour * 4) / 4;
    if ((roundedHour === 12 || roundedHour === 18) && this.lastBellHour !== roundedHour) {
      this.lastBellHour = roundedHour;
      this.playBell();
    } else if (roundedHour !== 12 && roundedHour !== 18) {
      this.lastBellHour = -1;
    }
  }
}
