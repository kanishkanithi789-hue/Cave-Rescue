(function (global) {
  "use strict";

  const CR = (global.CaveRescue = global.CaveRescue || {});

  class SoundManager {
    constructor() {
      this.enabled = true;
      this.ctx = null;
    }

    _ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    _tone(freqStart, freqEnd, duration, type = "sine", volume = 0.08) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    jump() {
      this._tone(180, 340, 0.11, "triangle", 0.07);
    }

    pickup() {
      this._tone(520, 780, 0.12, "sine", 0.08);
      setTimeout(() => this._tone(780, 1040, 0.14, "sine", 0.07), 65);
    }

    rescue() {
      this._tone(440, 660, 0.12, "triangle", 0.09);
      setTimeout(() => this._tone(660, 880, 0.18, "triangle", 0.09), 90);
    }

    flare() {
      this._tone(260, 600, 0.25, "sawtooth", 0.05);
    }

    flashlight() {
      this._tone(920, 680, 0.07, "square", 0.035);
    }

    firstAid() {
      this._tone(390, 620, 0.16, "triangle", 0.07);
      setTimeout(() => this._tone(620, 820, 0.13, "sine", 0.06), 85);
    }

    hurt() {
      this._tone(180, 75, 0.22, "sawtooth", 0.09);
    }

    levelComplete() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => {
        setTimeout(() => this._tone(n, n, 0.18, "triangle", 0.08), i * 95);
      });
    }

    gameOver() {
      const notes = [330, 277, 220, 165];
      notes.forEach((n, i) => {
        setTimeout(() => this._tone(n, n * 0.96, 0.22, "sawtooth", 0.06), i * 110);
      });
    }
  }

  CR.SoundManager = SoundManager;
})(window);
