/* ==========================================================================
   NAVAL COMMAND — Web Audio API Tactical Sound & BGM Engine
   外部音声ファイルなしで、効果音および硬派ミリタリー＆戦術ソナーBGMを合成します。
   ========================================================================== */

(function (global) {
  'use strict';

  // D minor tactical scale frequencies (Hz)
  const NOTE = {
    A1: 55.00, Bb1: 58.27, C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00,
    D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, C4: 261.63,
    D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00
  };

  // 戦闘フェーズ：16ステップ×2小節（32ステップ）のベース＆メロディ＆スネアパターン
  const BATTLE_BASS = [
    NOTE.D2, 0, NOTE.D2, 0, NOTE.D2, 0, NOTE.F2, NOTE.G2,
    NOTE.D2, 0, NOTE.D2, 0, NOTE.C2, 0, NOTE.A1, 0,
    NOTE.Bb1, 0, NOTE.Bb1, 0, NOTE.Bb1, 0, NOTE.C2, 0,
    NOTE.A1, 0, NOTE.A1, NOTE.C2, NOTE.E2, 0, NOTE.A1, 0
  ];

  const BATTLE_LEAD = [
    NOTE.D4, 0, 0, NOTE.F4, 0, 0, NOTE.E4, 0,
    NOTE.D4, 0, NOTE.C4, 0, NOTE.A3, 0, 0, 0,
    NOTE.Bb3, 0, 0, NOTE.D4, 0, 0, NOTE.C4, 0,
    NOTE.A3, 0, 0, 0, NOTE.E4, 0, 0, 0
  ];

  // 軍楽スネアパターン（1=弱, 2=強アクセント）
  const BATTLE_SNARE = [
    2, 0, 0, 1, 2, 0, 1, 0,
    2, 0, 1, 1, 2, 0, 0, 1,
    2, 0, 0, 1, 2, 0, 1, 0,
    2, 1, 1, 0, 2, 1, 2, 0
  ];

  // 配置フェーズ：静かな深海ベース（16ステップ）
  const DEPLOY_BASS = [
    NOTE.D2, 0, 0, 0, 0, 0, 0, 0,
    NOTE.C2, 0, 0, 0, NOTE.A1, 0, 0, 0
  ];

  class NavalAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.bgmEnabled = true;
      this.bgmMode = 'off'; // 'off' | 'deploy' | 'battle'
      this.bgmGain = null;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.snareBuffer = null;
      this.unlocked = false;
      this.hiddenPaused = false;
    }

    setEnabled(flag) {
      this.enabled = Boolean(flag);
      if (!this.enabled) {
        this._stopBgmLoop();
      } else if (this.bgmEnabled && this.bgmMode !== 'off' && this.unlocked && !this.hiddenPaused) {
        this._startBgmLoop();
      }
    }

    setBgmEnabled(flag) {
      this.bgmEnabled = Boolean(flag);
      if (!this.bgmEnabled) {
        this._stopBgmLoop();
      } else if (this.enabled && this.bgmMode !== 'off' && this.unlocked && !this.hiddenPaused) {
        this._startBgmLoop();
      }
    }

    unlock() {
      this.unlocked = true;
      const ctx = this._ensureContext();
      if (ctx && this.enabled && this.bgmEnabled && this.bgmMode !== 'off' && !this.hiddenPaused) {
        this._startBgmLoop();
      }
    }

    setHidden(isHidden) {
      this.hiddenPaused = Boolean(isHidden);
      if (this.hiddenPaused) {
        this._stopBgmLoop();
      } else if (this.enabled && this.bgmEnabled && this.bgmMode !== 'off' && this.unlocked) {
        this._startBgmLoop();
      }
    }

    setBgmMode(mode) {
      if (this.bgmMode === mode && this.bgmTimer) return;
      this.bgmMode = mode;
      this.bgmStep = 0;
      this._stopBgmLoop();
      if (mode !== 'off' && this.enabled && this.bgmEnabled && this.unlocked && !this.hiddenPaused) {
        this._startBgmLoop();
      }
    }

    _ensureContext() {
      if (!this.enabled) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.bgmGain && this.ctx) {
        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = 0.32;
        this.bgmGain.connect(this.ctx.destination);
      }
      if (!this.snareBuffer && this.ctx) {
        this.snareBuffer = this._noiseBuffer(this.ctx, 0.14);
      }
      return this.ctx;
    }

    _noiseBuffer(ctx, durationSec) {
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    _startBgmLoop() {
      if (this.bgmTimer) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      if (this.bgmGain) {
        const now = ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setValueAtTime(0.001, now);
        this.bgmGain.gain.linearRampToValueAtTime(0.32, now + 0.45);
      }

      const stepMs = this.bgmMode === 'battle' ? 128 : 260;
      this._tickBgm();
      this.bgmTimer = setInterval(() => this._tickBgm(), stepMs);
    }

    _stopBgmLoop() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      if (this.ctx && this.bgmGain) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    }

    _tickBgm() {
      if (!this.enabled || !this.bgmEnabled || this.hiddenPaused || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state !== 'running') return;

      const ctx = this.ctx;
      const now = ctx.currentTime;

      if (this.bgmMode === 'deploy') {
        const idx = this.bgmStep % DEPLOY_BASS.length;
        const bassFreq = DEPLOY_BASS[idx];
        if (bassFreq) {
          this._playBgmBass(ctx, now, bassFreq, 1.4, 0.24);
        }
        // 16ステップごとに静かな遠方ソナーパルス
        if (idx === 0) {
          this._playBgmSonarPulse(ctx, now, 1320, 0.06);
        }
        this.bgmStep += 1;
        return;
      }

      if (this.bgmMode === 'battle') {
        const idx = this.bgmStep % BATTLE_BASS.length;
        const bassFreq = BATTLE_BASS[idx];
        const leadFreq = BATTLE_LEAD[idx];
        const snareLvl = BATTLE_SNARE[idx];

        if (bassFreq) {
          this._playBgmBass(ctx, now, bassFreq, 0.22, 0.34);
        }
        if (leadFreq) {
          this._playBgmLead(ctx, now, leadFreq, 0.34, 0.13);
        }
        if (snareLvl > 0) {
          this._playBgmSnare(ctx, now, snareLvl === 2 ? 0.16 : 0.075);
        }
        // キック（4つ打ちの重低音パルス）
        if (idx % 4 === 0) {
          this._playBgmKick(ctx, now, 0.26);
        }
        // 32ステップごとにソナーの緊張アクセント
        if (idx === 0) {
          this._playBgmSonarPulse(ctx, now, 1480, 0.055);
        }

        this.bgmStep += 1;
      }
    }

    _playBgmBass(ctx, now, freq, dur, vol) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _playBgmLead(ctx, now, freq, dur, vol) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _playBgmKick(ctx, now, vol) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    _playBgmSnare(ctx, now, vol) {
      if (!this.snareBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.snareBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850, now);
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      src.start(now);
    }

    _playBgmSonarPulse(ctx, now, freq, vol) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.65);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.68);
    }

    // ==================== 効果音 (SE) ====================

    playPlace() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    playSonar() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.28].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 1320 : 1280, now + offset);
        gain.gain.setValueAtTime(idx === 0 ? 0.18 : 0.07, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.7);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.72);
      });
    }

    playSplash() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuffer(ctx, 0.28);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.26);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    playHit() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.34);
      oscGain.gain.setValueAtTime(0.24, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);

      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuffer(ctx, 0.38);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.36);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
    }

    playSunk() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      this.playHit();
      const now = ctx.currentTime + 0.14;
      [520, 390, 260].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        gain.gain.setValueAtTime(0.09, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.13);
      });
    }

    playVictory() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.14, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.36);
      });
    }

    playDefeat() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [330, 293.66, 246.94, 196];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.16);
        gain.gain.setValueAtTime(0.09, now + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.32);
      });
    }
  }

  global.NavalAudio = NavalAudio;
})(window);
