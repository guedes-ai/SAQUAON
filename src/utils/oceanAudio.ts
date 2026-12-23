export const DEFAULT_VOLUME = 0.4;

const NOISE_SECONDS = 11;
const NOISE_LEVEL = 0.2;
const AHEAD_SECONDS = 45;
const CURVE_POINTS = 96;

const random = (min: number, max: number) => min + Math.random() * (max - min);
const loudness = (volume: number) => 2.4 * volume ** 1.25;

function pinkNoise(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
  const blend = Math.floor(ctx.sampleRate / 2);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const raw = new Float32Array(length + blend);
    let a = 0;
    let b = 0;
    let c = 0;
    let energy = 0;
    for (let i = 0; i < raw.length; i++) {
      const white = Math.random() * 2 - 1;
      a = 0.99765 * a + white * 0.099046;
      b = 0.963 * b + white * 0.2965164;
      c = 0.57 * c + white * 1.0526913;
      raw[i] = a + b + c + white * 0.1848;
      energy += raw[i] * raw[i];
    }
    const scale = NOISE_LEVEL / Math.sqrt(energy / raw.length);
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const mix = Math.min(1, i / blend) * (Math.PI / 2);
      const tail = i < blend ? raw[length + i] * Math.cos(mix) : 0;
      data[i] = (raw[i] * Math.sin(mix) + tail) * scale;
    }
  }
  return buffer;
}

function filter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = -3;
  return node;
}

function curve(level: number, shape: (progress: number) => number): Float32Array<ArrayBuffer> {
  const points = new Float32Array(CURVE_POINTS);
  for (let i = 1; i < CURVE_POINTS - 1; i++) points[i] = level * shape(i / (CURVE_POINTS - 1));
  return points;
}

class CalmSea {
  private readonly noise: AudioBuffer;
  private readonly out: GainNode;
  private readonly shore: BiquadFilterNode;
  private readonly sources = new Set<AudioBufferSourceNode>();
  private readonly timer: number;
  private nextWave: number;

  constructor(private readonly ctx: AudioContext, volume: number) {
    this.noise = pinkNoise(ctx);
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.gain.setTargetAtTime(loudness(volume), ctx.currentTime, 0.9);
    this.shore = filter(ctx, 'highpass', 140);
    this.shore.connect(this.out).connect(ctx.destination);

    const distance = ctx.createGain();
    distance.gain.value = 0.16;
    this.play(ctx.currentTime).connect(filter(ctx, 'lowpass', 620)).connect(distance).connect(this.shore);

    this.nextWave = ctx.currentTime + 0.2;
    this.addWaves();
    this.timer = window.setInterval(() => this.addWaves(), 15000);
  }

  setVolume(volume: number) {
    this.out.gain.setTargetAtTime(loudness(volume), this.ctx.currentTime, 0.08);
  }

  leave(onSilent: () => void) {
    window.clearInterval(this.timer);
    this.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    window.setTimeout(() => {
      this.sources.forEach((source) => source.stop());
      this.out.disconnect();
      onSilent();
    }, 1500);
  }

  private play(start: number, end?: number): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.onended = () => this.sources.delete(source);
    source.start(start, random(0, NOISE_SECONDS));
    if (end) source.stop(end);
    this.sources.add(source);
    return source;
  }

  private addWaves() {
    this.nextWave = Math.max(this.nextWave, this.ctx.currentTime + 0.2);
    while (this.nextWave < this.ctx.currentTime + AHEAD_SECONDS) {
      this.addWave(this.nextWave, random(0.62, 1));
      this.nextWave += random(6.4, 9.2);
    }
  }

  private addWave(start: number, size: number) {
    const { ctx } = this;
    const arrival = random(2.6, 3.4);
    const duration = arrival + random(5.2, 6.8);
    const crest = arrival / duration;
    const end = start + duration;
    const source = this.play(start, end + 0.1);

    const swell = filter(ctx, 'lowpass', 260);
    swell.frequency.setValueAtTime(260, start);
    swell.frequency.linearRampToValueAtTime(360 + 420 * size, start + arrival);
    swell.frequency.exponentialRampToValueAtTime(280, end);
    const swellLevel = ctx.createGain();
    swellLevel.gain.value = 0;
    swellLevel.gain.setValueCurveAtTime(
      curve(0.72 * size, (t) =>
        t < crest ? Math.sin((t / crest) * (Math.PI / 2)) ** 2.4 : Math.exp(-(t - crest) * 5.2) * (1 - (t - crest) / (1 - crest))
      ),
      start,
      duration
    );

    const foamStart = crest * 0.62;
    const foamPeak = crest + 0.05;
    let bubbles = 1;
    const foamCut = filter(ctx, 'lowpass', 5200);
    foamCut.frequency.setValueAtTime(5200, start + arrival);
    foamCut.frequency.exponentialRampToValueAtTime(1900, end);
    const foamLevel = ctx.createGain();
    foamLevel.gain.value = 0;
    foamLevel.gain.setValueCurveAtTime(
      curve(0.6 * size, (t) => {
        if (t < foamStart) return 0;
        bubbles += (random(0.82, 1.18) - bubbles) * 0.5;
        if (t < foamPeak) return Math.sin(((t - foamStart) / (foamPeak - foamStart)) * (Math.PI / 2)) ** 2 * bubbles;
        return Math.exp(-(t - foamPeak) * 3.4) * (1 - (t - foamPeak) / (1 - foamPeak)) * bubbles;
      }),
      start,
      duration
    );

    const side = ctx.createStereoPanner();
    const from = random(-0.45, 0.45);
    side.pan.setValueAtTime(from, start);
    side.pan.linearRampToValueAtTime(-from, end);

    source.connect(swell).connect(swellLevel).connect(side);
    source.connect(filter(ctx, 'highpass', 750)).connect(foamCut).connect(foamLevel).connect(side);
    side.connect(this.shore);
  }
}

class OceanAudio {
  private ctx: AudioContext | null = null;
  private sea: CalmSea | null = null;
  private volume = DEFAULT_VOLUME;

  play(): boolean {
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
      this.sea ??= new CalmSea(this.ctx, this.volume);
      return true;
    } catch (err) {
      console.warn('Som das ondas indisponível:', err);
      return false;
    }
  }

  stop() {
    this.sea?.leave(() => {
      if (!this.sea) void this.ctx?.suspend();
    });
    this.sea = null;
  }

  setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    this.sea?.setVolume(this.volume);
  }
}

export const oceanAudio = new OceanAudio();
