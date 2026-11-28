// ============================================================================
// Gobble Break: The Great Thanksgiving Escape
// Module 12 — 100% Offline Procedural Web Audio Synthesizer & Banjo Loop
// Synthesizes Gobbles, Close-Shave Shimmer, Skillet Clang, Decoy & Banjo Music
// ============================================================================

const BANJO_SCALE_HZ = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 440.0, 392.0];
const BASS_ROOTS_HZ = [146.83, 196.0, 146.83, 220.0];

export class OfflineThanksgivingSoundSynth {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.muted = false;

    this.musicStepAccumulator = 0;
    this.musicStepIndex = 0;
  }

  ensureAudioUnlocked() {
    if (this.muted) return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.28;
        this.masterGain.connect(this.ctx.destination);
        this.noiseBuffer = this.buildWhiteNoiseBuffer(1.2);
      } catch {
        return false;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  toggleMuteState() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime);
    }
    if (!this.muted) {
      this.ensureAudioUnlocked();
    }
    return this.muted;
  }

  buildWhiteNoiseBuffer(durationSeconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSeconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playExpressiveTurkeyGobbleCall(mood = 'startled') {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const duration = mood === 'triumphant' ? 0.54 : 0.36;

    const carrier = this.ctx.createOscillator();
    const vibrato = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    carrier.type = 'sawtooth';
    const baseFreq = mood === 'triumphant' ? 430 : mood === 'hurt' ? 305 : 375;
    carrier.frequency.setValueAtTime(baseFreq, now);
    carrier.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + duration * 0.35);
    carrier.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + duration);

    vibrato.type = 'sine';
    vibrato.frequency.setValueAtTime(mood === 'triumphant' ? 21 : 18.5, now);
    vibratoGain.gain.setValueAtTime(80, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);

    vibrato.connect(vibratoGain);
    vibratoGain.connect(carrier.frequency);
    carrier.connect(env);
    env.connect(this.masterGain);

    vibrato.start(now);
    carrier.start(now);
    vibrato.stop(now + duration);
    carrier.stop(now + duration);
  }

  playGobbleDecoySqueak() {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const notes = [580, 740, 620];
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], now + i * 0.065);
      env.gain.setValueAtTime(0.17, now + i * 0.065);
      env.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.08);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.085);
    }
  }

  playCloseShaveSlowMoShimmer() {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const shimmerNotes = [880, 1174.66, 1760];
    for (let i = 0; i < shimmerNotes.length; i++) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(shimmerNotes[i], now + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(shimmerNotes[i] * 1.12, now + i * 0.03 + 0.18);
      env.gain.setValueAtTime(0.18, now + i * 0.03);
      env.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.22);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.23);
    }
  }

  playCastIronSkilletClang() {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const partials = [512, 792, 1245];
    for (let i = 0; i < partials.length; i++) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(partials[i], now);
      env.gain.setValueAtTime(0.16 / (i + 1), now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  }

  playSmokeBasterHiss() {
    if (!this.ensureAudioUnlocked() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.28);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.19, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.31);
  }

  playHoundWhistleAndBark() {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    // Brass whistle trill
    const whistle = this.ctx.createOscillator();
    const wEnv = this.ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(1480, now);
    whistle.frequency.linearRampToValueAtTime(1760, now + 0.14);
    wEnv.gain.setValueAtTime(0.14, now);
    wEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    whistle.connect(wEnv);
    wEnv.connect(this.masterGain);
    whistle.start(now);
    whistle.stop(now + 0.19);

    // Coonhound "ARF!" bark
    const bark = this.ctx.createOscillator();
    const bEnv = this.ctx.createGain();
    bark.type = 'sawtooth';
    bark.frequency.setValueAtTime(280, now + 0.2);
    bark.frequency.exponentialRampToValueAtTime(135, now + 0.34);
    bEnv.gain.setValueAtTime(0.18, now + 0.2);
    bEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    bark.connect(bEnv);
    bEnv.connect(this.masterGain);
    bark.start(now + 0.2);
    bark.stop(now + 0.37);
  }

  playSoftFootstepTap() {
    if (!this.ensureAudioUnlocked() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420 + Math.random() * 160, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.045, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.05);
  }

  playFlutterJumpWingWhoosh(isDoubleFlutter = false) {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDoubleFlutter ? 310 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(isDoubleFlutter ? 690 : 520, now + 0.16);

    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playFeatherDashBurst() {
    if (!this.ensureAudioUnlocked() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(900, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.2, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.2);
  }

  playCarvingKnifeWhooshAndChop(isHeavyChop = false) {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = isHeavyChop ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isHeavyChop ? 640 : 1280, now);
    osc.frequency.exponentialRampToValueAtTime(isHeavyChop ? 110 : 380, now + 0.14);

    env.gain.setValueAtTime(0.15, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playRoastingOvenFlameRoar() {
    if (!this.ensureAudioUnlocked() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, now);
    filter.frequency.linearRampToValueAtTime(160, now + 0.48);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.23, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.52);
  }

  playFarmerSightedAlarmHorn() {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const notes = [440, 587.33];
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(notes[i], now + i * 0.09);
      env.gain.setValueAtTime(0.15, now + i * 0.09);
      env.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.12);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.13);
    }
  }

  playHarvestPickupChime(isGoldenAcorn = false) {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const freqs = isGoldenAcorn ? [587.33, 783.99, 1174.66] : [523.25, 659.25];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now + i * 0.055);
      env.gain.setValueAtTime(0.16, now + i * 0.055);
      env.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.16);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.17);
    }
  }

  playFarmerGravySlipSlide() {
    if (!this.ensureAudioUnlocked()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.28);
    env.gain.setValueAtTime(0.2, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  updateAdaptiveHarvestBanjoLoop(dtSeconds, farmerProximityRatio = 0, isChased = false) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

    const tempoHz = isChased ? 6.5 + farmerProximityRatio * 2.2 : 4.3;
    this.musicStepAccumulator += dtSeconds * tempoHz;

    if (this.musicStepAccumulator >= 1) {
      this.musicStepAccumulator -= 1;
      const now = this.ctx.currentTime;
      const stepIdx = this.musicStepIndex;
      const pitchShift = isChased ? 1.122 : 1;
      const noteFreq = BANJO_SCALE_HZ[stepIdx % BANJO_SCALE_HZ.length] * pitchShift;
      this.musicStepIndex += 1;

      const pluck = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      pluck.type = 'triangle';
      pluck.frequency.setValueAtTime(noteFreq, now);

      env.gain.setValueAtTime(0.052, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      pluck.connect(env);
      env.connect(this.masterGain);
      pluck.start(now);
      pluck.stop(now + 0.14);

      // Warm upright bass root pluck every 2 steps
      if (stepIdx % 2 === 0) {
        const bass = this.ctx.createOscillator();
        const bEnv = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(BASS_ROOTS_HZ[(stepIdx >> 1) % BASS_ROOTS_HZ.length] * pitchShift, now);
        bEnv.gain.setValueAtTime(0.065, now);
        bEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        bass.connect(bEnv);
        bEnv.connect(this.masterGain);
        bass.start(now);
        bass.stop(now + 0.19);
      }
    }
  }
}
