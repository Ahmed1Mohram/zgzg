class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private glitchGain: GainNode | null = null;

  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 1.0;
    this.masterGain.connect(this.ctx.destination);

    // FX Bus (crisp high end)
    this.glitchGain = this.ctx.createGain();
    this.glitchGain.gain.value = 1.2;
    this.glitchGain.connect(this.masterGain);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  reset() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(1.0, now);
  }

  // A helper to create a single metallic shard "ping"
  private playShardSound(delay: number, freq: number, decay: number) {
    if (!this.ctx || !this.glitchGain) return;
    const t = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    // Slight pitch bend for realism (doppler/vibration)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.98, t + decay);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.05, t + 0.005); // Sharp attack
    gain.gain.exponentialRampToValueAtTime(0.001, t + decay);

    osc.connect(gain);
    gain.connect(this.glitchGain);
    osc.start(t);
    osc.stop(t + decay + 0.1);
  }

  triggerBreak() {
    if (!this.ctx || !this.glitchGain) return;
    this.resume();
    const now = this.ctx.currentTime;

    // 1. THE IMPACT (Low frequency thud)
    const impactOsc = this.ctx.createOscillator();
    impactOsc.type = 'triangle';
    impactOsc.frequency.setValueAtTime(120, now);
    impactOsc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
    const impactGain = this.ctx.createGain();
    impactGain.gain.setValueAtTime(0.8, now);
    impactGain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    impactOsc.connect(impactGain);
    impactGain.connect(this.masterGain!);
    impactOsc.start(now);
    impactOsc.stop(now + 0.2);

    // 2. THE SMASH (Filtered Noise)
    const bufferSize = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        // Interleaved noise for crunchier sound
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i/bufferSize, 8); 
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 2000; // Only highs
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.glitchGain);
    noise.start(now);

    // 3. THE SHATTER (Cascading Pings)
    // Play 20-30 random high frequency sounds rapidly
    for(let i=0; i<30; i++) {
        const delay = Math.random() * 0.2; // Spread over 200ms
        const freq = 3000 + Math.random() * 6000;
        const decay = 0.1 + Math.random() * 0.4;
        this.playShardSound(delay, freq, decay);
    }
  }

  // Sound when glass hits the floor
  triggerFloorHit() {
    if(Math.random() > 0.3) return; // Don't play for every single shard, too loud
    const freq = 4000 + Math.random() * 4000;
    this.playShardSound(0, freq, 0.1);
  }

  triggerRepairSound() {
    // Electrical/Magnetic hum or sparkle
    if (!this.ctx || !this.glitchGain) return;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.linearRampToValueAtTime(800, now + 0.1);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    
    // Lowpass to make it sound muffled/underwater
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2000;

    osc.connect(gain);
    gain.connect(filter);
    filter.connect(this.glitchGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  updateChaos(intensity: number) {
      // Not used for drone anymore, simplified for impact
  }

  stopAll() {
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 1);
    }
  }
}

export const audioService = new AudioService();