// Web Audio API ambient reel generator and cinematic tactile interactions
class SoundscapeController {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private gainNode: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private oscNode: OscillatorNode | null = null;
  private lastHoverTime = 0;

  private getAudioContext(): AudioContext | null {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  public getStatus(): boolean {
    return this.isPlaying;
  }

  // Subtle, tactile cinematic hover sound effect
  public playHoverSound() {
    const now = performance.now();
    // Debounce rapid mouse traversing (60ms) to keep it clean and subtle
    if (now - this.lastHoverTime < 60) return;
    this.lastHoverTime = now;

    try {
      const audioCtx = this.getAudioContext();
      if (!audioCtx) return;

      const currentTime = audioCtx.currentTime;

      // Master hover gain node
      const hoverGain = audioCtx.createGain();
      hoverGain.gain.setValueAtTime(0.0001, currentTime);
      // Gentle, non-intrusive volume curve
      hoverGain.gain.linearRampToValueAtTime(0.035, currentTime + 0.008);
      hoverGain.gain.exponentialRampToValueAtTime(0.0001, currentTime + 0.09);
      hoverGain.connect(audioCtx.destination);

      // Layer 1: Warm low-frequency celluloid shutter tone (sine drop 135Hz -> 65Hz)
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, currentTime);
      osc.frequency.exponentialRampToValueAtTime(65, currentTime + 0.08);

      // Low-pass filter for analogue tape warmth
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, currentTime);

      osc.connect(filter);
      filter.connect(hoverGain);

      // Layer 2: Subtle tape head transient (soft optical tick)
      const clickOsc = audioCtx.createOscillator();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(420, currentTime);
      clickOsc.frequency.exponentialRampToValueAtTime(110, currentTime + 0.025);

      const clickGain = audioCtx.createGain();
      clickGain.gain.setValueAtTime(0.02, currentTime);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, currentTime + 0.03);

      clickOsc.connect(clickGain);
      clickGain.connect(hoverGain);

      osc.start(currentTime);
      clickOsc.start(currentTime);

      osc.stop(currentTime + 0.1);
      clickOsc.stop(currentTime + 0.04);
    } catch {
      // Audio may be blocked before first user gesture
    }
  }

  private start() {
    try {
      const audioCtx = this.getAudioContext();
      if (!audioCtx) return;

      // Master gain
      this.gainNode = audioCtx.createGain();
      this.gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime);
      this.gainNode.connect(audioCtx.destination);

      // Warm analog hum (50Hz ground loop + low-pass)
      this.oscNode = audioCtx.createOscillator();
      this.oscNode.type = 'sine';
      this.oscNode.frequency.setValueAtTime(55, audioCtx.currentTime);

      const oscGain = audioCtx.createGain();
      oscGain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      this.oscNode.connect(oscGain);
      oscGain.connect(this.gainNode);
      this.oscNode.start();

      // Tape hiss buffer (filtered pink noise)
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        output[i] = (b0 + b1 + b2) * 0.08;
      }

      this.noiseNode = audioCtx.createBufferSource();
      this.noiseNode.buffer = noiseBuffer;
      this.noiseNode.loop = true;

      // Filter to emulate analog tape
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, audioCtx.currentTime);

      this.noiseNode.connect(filter);
      filter.connect(this.gainNode);
      this.noiseNode.start();

      this.isPlaying = true;
    } catch {
      this.isPlaying = false;
    }
  }

  private stop() {
    try {
      if (this.oscNode) {
        this.oscNode.stop();
        this.oscNode.disconnect();
      }
      if (this.noiseNode) {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      }
      if (this.gainNode) {
        this.gainNode.disconnect();
      }
    } catch {
      // Ignore
    } finally {
      this.isPlaying = false;
    }
  }
}

export const soundscape = new SoundscapeController();
