import bomberTimingUrl from '../../Audio/bomber_timing.mp3';
import { FLOORS_PER_BOMB_HIT } from '../config.js';
import { isMobileDevice } from '../utils/device.js';

/**
 * Web Audio – motorsurr, bomb-släpp, träff (bomber_timing.mp3), krasch.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.unlocked = false;
    this._primed = false;
    this.muted = false;
    this._mobile = isMobileDevice();
    this._engineWanted = false;

    this._floorHitBuffer = null;
    this._floorHitStride = 0.1;
    this._floorHitSliceDuration = 0.09;
    this._floorHitGain = 0.62;
    this._floorHitLoadStarted = false;
  }

  async loadFloorHitSample() {
    if (this._floorHitLoadStarted) return;
    this._floorHitLoadStarted = true;

    try {
      const res = await fetch(bomberTimingUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arr = await res.arrayBuffer();
      const ac = this._ensureContext();
      this._floorHitBuffer = await ac.decodeAudioData(arr.slice(0));

      const hitSlots = FLOORS_PER_BOMB_HIT;
      const dur = this._floorHitBuffer.duration;
      this._floorHitStride = dur / hitSlots;
      this._floorHitSliceDuration = Math.min(
        0.14,
        this._floorHitStride * 0.88,
      );
    } catch (err) {
      console.warn('bomber_timing.mp3 kunde inte laddas:', err);
      this._floorHitBuffer = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this._stopEngine();
  }

  get isMuted() {
    return this.muted;
  }

  async unlock() {
    const ac = this._ensureContext();
    if (ac.state === 'suspended') {
      try {
        await ac.resume();
      } catch {
        /* ignore */
      }
    }
    if (!this._primed) {
      this._primeSilentBuffer(ac);
      this._primed = true;
    }
    const wasLocked = !this.unlocked;
    this.unlocked = true;

    if (wasLocked && !this._floorHitBuffer) {
      this.loadFloorHitSample().catch((err) => {
        console.warn('Bombträff-ljud kunde inte laddas:', err);
      });
    }

    if (this._engineWanted) {
      this._startEngine();
    }
  }

  _primeSilentBuffer(ac) {
    const buffer = ac.createBuffer(1, 1, ac.sampleRate);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.connect(ac.destination);
    src.start(0);
    src.stop(0);
  }

  _ensureContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.unlocked && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  resetHitStreak() {
    /* behålls för API-kompatibilitet – används inte längre */
  }

  setEngineActive(active) {
    this._engineWanted = active;
    if (this.muted || !active) {
      this._stopEngine();
      return;
    }
    if (!this.unlocked) return;
    this._startEngine();
  }

  playBombDrop() {
    if (this.muted || !this.unlocked) return;
    const ac = this._ensureContext();
    const now = ac.currentTime;
    const dur = 0.2;
    const osc = ac.createOscillator();
    const gain = ac.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + dur);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.linearRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** Kraftigare detonation när nuclear tar bort översta våningen på alla hus. */
  playNuclearStrike() {
    if (this.muted || !this.unlocked) return;
    const ac = this._ensureContext();
    const now = ac.currentTime;
    const boomDur = 0.72;

    const bufferSize = Math.ceil(ac.sampleRate * boomDur);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = (1 - t) ** 1.4;
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const lowPass = ac.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.setValueAtTime(2200, now);
    lowPass.frequency.exponentialRampToValueAtTime(90, now + boomDur);

    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(this._mobile ? 0.28 : 0.38, now + 0.02);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + boomDur);

    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + boomDur);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(this._mobile ? 0.22 : 0.3, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + boomDur * 0.92);

    const crack = ac.createOscillator();
    const crackGain = ac.createGain();
    crack.type = 'square';
    crack.frequency.setValueAtTime(180, now + 0.04);
    crack.frequency.exponentialRampToValueAtTime(55, now + 0.28);
    crackGain.gain.setValueAtTime(0.001, now + 0.04);
    crackGain.gain.linearRampToValueAtTime(this._mobile ? 0.1 : 0.14, now + 0.06);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    noise.connect(lowPass);
    lowPass.connect(noiseGain);
    sub.connect(subGain);
    crack.connect(crackGain);
    noiseGain.connect(ac.destination);
    subGain.connect(ac.destination);
    crackGain.connect(ac.destination);

    noise.start(now);
    noise.stop(now + boomDur);
    sub.start(now);
    sub.stop(now + boomDur);
    crack.start(now + 0.04);
    crack.stop(now + 0.35);

    if (this._floorHitBuffer) {
      const sliceDur = Math.min(0.16, this._floorHitStride * 1.1);
      const slots = [0, 2, 4];
      for (let i = 0; i < slots.length; i++) {
        const t = now + 0.05 + i * 0.07;
        const offset = slots[i] * this._floorHitStride;
        const src = ac.createBufferSource();
        src.buffer = this._floorHitBuffer;
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(
          (this._mobile ? 0.45 : 0.58) - i * 0.08,
          t + 0.012,
        );
        gain.gain.exponentialRampToValueAtTime(0.001, t + sliceDur);
        src.connect(gain);
        gain.connect(ac.destination);
        src.start(t, offset, sliceDur);
      }
    }
  }

  playBombHit(floorIndex = 0) {
    if (this.muted || !this.unlocked) return;
    const ac = this._ensureContext();

    if (this._floorHitBuffer) {
      const slot = Math.min(
        FLOORS_PER_BOMB_HIT - 1,
        Math.max(0, floorIndex | 0),
      );
      const offset = slot * this._floorHitStride;
      const src = ac.createBufferSource();
      src.buffer = this._floorHitBuffer;
      const gain = ac.createGain();
      gain.gain.value = this._mobile ? this._floorHitGain * 0.85 : this._floorHitGain;
      src.connect(gain);
      gain.connect(ac.destination);
      src.start(0, offset, this._floorHitSliceDuration);
      return;
    }

    this._playBombHitFallback(ac);
  }

  /** Reserv om MP3 saknas */
  _playBombHitFallback(ac) {
    const now = ac.currentTime;
    const dur = 0.07;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playCrash() {
    if (this.muted || !this.unlocked) return;
    const ac = this._ensureContext();
    const now = ac.currentTime;
    const dur = 0.8;

    const bufferSize = Math.ceil(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = ac.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(500, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(60, now + dur);

    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.12, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    const saw = ac.createOscillator();
    const sawGain = ac.createGain();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(90, now);
    saw.frequency.exponentialRampToValueAtTime(40, now + dur);
    sawGain.gain.setValueAtTime(0.06, now);
    sawGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    saw.connect(sawGain);
    noiseGain.connect(ac.destination);
    sawGain.connect(ac.destination);

    noise.start(now);
    noise.stop(now + dur);
    saw.start(now);
    saw.stop(now + dur);
  }

  _startEngine() {
    if (this.engineOsc || !this.unlocked || this.muted) return;
    const ac = this._ensureContext();
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    this.engineOsc = ac.createOscillator();
    this.engineGain = ac.createGain();
    this.engineOsc.type = 'triangle';
    this.engineOsc.frequency.value = 78;
    this.engineGain.gain.value = this._mobile ? 0.014 : 0.022;
    this.engineOsc.connect(this.engineGain);
    this.engineGain.connect(ac.destination);
    this.engineOsc.start();
  }

  _stopEngine() {
    if (!this.engineOsc) return;
    try {
      this.engineOsc.stop();
    } catch {
      /* redan stoppad */
    }
    this.engineOsc.disconnect();
    this.engineGain.disconnect();
    this.engineOsc = null;
    this.engineGain = null;
  }

  destroy() {
    this._stopEngine();
  }
}

export function createAudio() {
  return new SoundManager();
}
