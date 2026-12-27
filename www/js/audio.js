/* ==========================================================================
   NAVAL COMMAND — Web Audio API Military Naval March BGM & SFX Engine
   金管ブラス合奏（トランペット／ホルン／トロンボーン）＋軍楽スネアロール＋ティンパニで
   重厚な海軍ミリタリーマーチを外部ファイルなしで合成します。
   ========================================================================== */

(function (global) {
  'use strict';

  // C Minor / Bb Major 軍楽マーチ音階 (Hz)
  const N = {
    G1: 49.00, Ab1: 51.91, Bb1: 58.27, C2: 65.41, D2: 73.42, Eb2: 77.78, F2: 87.31, G2: 98.00,
    Ab2: 103.83, Bb2: 116.54, C3: 130.81, D3: 146.83, Eb3: 155.56, F3: 174.61, G3: 196.00,
    Ab3: 207.65, Bb3: 233.08, B3: 246.94, C4: 261.63, D4: 293.66, Eb4: 311.13, F4: 349.23,
    G4: 392.00, Ab4: 415.30, Bb4: 466.16, C5: 523.25
  };

  // =========================================================================
  // 交戦フェーズ：堂々たる海軍ミリタリーマーチ（64ステップ = 4小節×16分音符）
  // =========================================================================
  // トランペット主旋律（ファンファーレ＆勇壮マーチ）
  const MARCH_TRUMPET = [
    // Bar 1 (Cm): ター・タタ・ターン！タ・タ・ターン！
    [N.C4, 3], 0, 0, [N.G3, 1], [N.C4, 2], 0, [N.Eb4, 2], 0,
    [N.G4, 4], 0, 0, 0, [N.F4, 2], 0, [N.Eb4, 2], 0,
    // Bar 2 (Ab -> G): 力強く上昇→決める
    [N.F4, 3], 0, 0, [N.Eb4, 1], [N.D4, 2], 0, [N.C4, 2], 0,
    [N.D4, 4], 0, 0, 0, [N.G3, 2], 0, [N.B3, 2], 0,
    // Bar 3 (Cm -> Fm): 高音へ駆け上がる軍艦ファンファーレ
    [N.C4, 3], 0, 0, [N.Eb4, 1], [N.G4, 2], 0, [N.Bb4, 2], 0,
    [N.C5, 4], 0, 0, 0, [N.Bb4, 2], 0, [N.Ab4, 2], 0,
    // Bar 4 (G7 -> Cm): 堂々のキメ＆スネアロール繋ぎ
    [N.G4, 3], 0, 0, [N.F4, 1], [N.Eb4, 2], 0, [N.D4, 2], 0,
    [N.C4, 6], 0, 0, 0, 0, 0, [N.G3, 1], [N.G3, 1]
  ];

  // トロンボーン＆チューバ低音（行進曲の力強い1拍・3拍ベース）
  const MARCH_TUBA = [
    [N.C2, 3], 0, 0, 0, [N.G2, 3], 0, 0, 0, [N.C2, 3], 0, 0, 0, [N.Eb2, 2], 0, [N.G2, 2], 0,
    [N.Ab1, 3], 0, 0, 0, [N.Eb2, 3], 0, 0, 0, [N.G1, 3], 0, 0, 0, [N.D2, 2], 0, [N.G2, 2], 0,
    [N.C2, 3], 0, 0, 0, [N.G2, 3], 0, 0, 0, [N.F2, 3], 0, 0, 0, [N.C2, 2], 0, [N.Ab1, 2], 0,
    [N.G1, 3], 0, 0, 0, [N.G2, 2], 0, [N.F2, 2], 0, [N.C2, 4], 0, 0, 0, [N.G1, 2], 0, [N.G1, 2], 0
  ];

  // ホルン中音ハーモニー（裏打ち＆和音厚み）
  const MARCH_HORN = [
    0, 0, [N.G3, 2], 0, 0, 0, [N.G3, 2], 0, 0, 0, [N.C4, 2], 0, 0, 0, [N.G3, 2], 0,
    0, 0, [N.Ab3, 2], 0, 0, 0, [N.Ab3, 2], 0, 0, 0, [N.G3, 2], 0, 0, 0, [N.G3, 2], 0,
    0, 0, [N.G3, 2], 0, 0, 0, [N.C4, 2], 0, 0, 0, [N.Ab3, 2], 0, 0, 0, [N.Ab3, 2], 0,
    0, 0, [N.G3, 2], 0, 0, 0, [N.G3, 2], 0, [N.G3, 4], 0, 0, 0, 0, 0, 0, 0
  ];

  // 軍楽隊マーチング・スネア（1=弱打, 2=強アクセント, 3=タタタ・ロール連打）
  const MARCH_SNARE = [
    2, 0, 0, 1, 2, 0, 1, 1, 2, 0, 0, 1, 2, 1, 1, 1,
    2, 0, 0, 1, 2, 0, 1, 1, 2, 0, 3, 0, 2, 0, 1, 1,
    2, 0, 0, 1, 2, 0, 1, 1, 2, 0, 0, 1, 2, 1, 1, 1,
    2, 0, 3, 0, 2, 0, 3, 0, 2, 0, 0, 0, 3, 3, 2, 0
  ];

  // ティンパニ（1=通常, 2=強打）
  const MARCH_TIMPANI = [
    [N.C2, 2], 0, 0, 0, 0, 0, 0, 0, [N.G2, 1], 0, 0, 0, 0, 0, 0, 0,
    [N.Ab1, 2], 0, 0, 0, 0, 0, 0, 0, [N.G1, 2], 0, 0, 0, [N.G1, 1], 0, [N.G1, 1], 0,
    [N.C2, 2], 0, 0, 0, 0, 0, 0, 0, [N.F2, 2], 0, 0, 0, 0, 0, 0, 0,
    [N.G1, 2], 0, 0, 0, [N.G1, 1], 0, [N.G1, 1], 0, [N.C2, 2], 0, 0, 0, [N.G1, 1], [N.G1, 1], [N.G1, 2], 0
  ];

  // =========================================================================
  // 配置フェーズ：出撃前の重厚な軍艦行進（32ステップ = 2小節）
  // =========================================================================
  const DEPLOY_HORN = [
    [N.C3, 8], 0, 0, 0, 0, 0, 0, 0,
    [N.G2, 8], 0, 0, 0, 0, 0, 0, 0,
    [N.Ab2, 8], 0, 0, 0, 0, 0, 0, 0,
    [N.G2, 6], 0, 0, 0, 0, 0, [N.G2, 2], 0
  ];

  const DEPLOY_SNARE = [
    2, 0, 0, 1, 1, 0, 0, 0, 2, 0, 0, 1, 1, 0, 1, 1,
    2, 0, 0, 1, 1, 0, 0, 0, 2, 0, 3, 0, 2, 0, 0, 0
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
        this.bgmGain.gain.value = 0.28;
        this.bgmGain.connect(this.ctx.destination);
      }
      if (!this.snareBuffer && this.ctx) {
        this.snareBuffer = this._noiseBuffer(this.ctx, 0.16);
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
        this.bgmGain.gain.linearRampToValueAtTime(0.28, now + 0.45);
      }

      // 軍艦行進曲テンポ（交戦: BPM 112 -> 16分音符 134ms / 配置: ゆっくり 175ms）
      const stepMs = this.bgmMode === 'battle' ? 134 : 175;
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
        const stepSec = 0.175;
        const idx = this.bgmStep % DEPLOY_HORN.length;
        const horn = DEPLOY_HORN[idx];
        const snare = DEPLOY_SNARE[idx];

        if (horn) {
          this._playBrass(ctx, now, horn[0], horn[1] * stepSec, 0.16, 620, 0.06);
          this._playBrass(ctx, now, horn[0] * 1.5, horn[1] * stepSec, 0.08, 720, 0.08);
        }
        if (snare === 1) this._playMarchSnare(ctx, now, 0.075);
        if (snare === 2) this._playMarchSnare(ctx, now, 0.14);
        if (snare === 3) this._playSnareRoll(ctx, now, stepSec * 1.8, 0.11);
        if (idx % 8 === 0) {
          this._playTimpani(ctx, now, idx === 16 ? N.Ab1 : N.C2, 0.22);
        }

        this.bgmStep += 1;
        return;
      }

      if (this.bgmMode === 'battle') {
        const stepSec = 0.134;
        const idx = this.bgmStep % MARCH_TRUMPET.length;
        const trp = MARCH_TRUMPET[idx];
        const tuba = MARCH_TUBA[idx];
        const horn = MARCH_HORN[idx];
        const snare = MARCH_SNARE[idx];
        const timp = MARCH_TIMPANI[idx];

        if (trp) {
          // 堂々たるトランペット主旋律（金管ブライトネス強め）
          this._playBrass(ctx, now, trp[0], trp[1] * stepSec * 0.92, 0.17, 1950, 0.025);
        }
        if (horn) {
          // ホルン裏打ちハーモニー
          this._playBrass(ctx, now, horn[0], horn[1] * stepSec * 0.85, 0.11, 980, 0.03);
        }
        if (tuba) {
          // チューバ／トロンボーン重低音
          this._playBrass(ctx, now, tuba[0], tuba[1] * stepSec * 0.9, 0.25, 420, 0.02);
        }
        if (timp) {
          this._playTimpani(ctx, now, timp[0], timp[1] === 2 ? 0.30 : 0.18);
        }
        if (snare === 1) {
          this._playMarchSnare(ctx, now, 0.09);
        } else if (snare === 2) {
          this._playMarchSnare(ctx, now, 0.19);
        } else if (snare === 3) {
          // 軍楽隊の「タタタッ！」スネアロール
          this._playSnareRoll(ctx, now, stepSec * 1.9, 0.16);
        }

        this.bgmStep += 1;
      }
    }

    /**
     * 金管ブラス合奏シンセ（2本デチューンSawtooth＋ブラス特有のフィルター立ち上がり）
     */
    _playBrass(ctx, now, freq, dur, vol, peakCutoff, attackSec) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.0045, now); // 合奏の厚み（わずかなデチューン）

      filter.type = 'lowpass';
      filter.Q.value = 1.8;
      filter.frequency.setValueAtTime(Math.max(180, peakCutoff * 0.35), now);
      filter.frequency.exponentialRampToValueAtTime(peakCutoff, now + attackSec + 0.03);
      filter.frequency.exponentialRampToValueAtTime(Math.max(220, peakCutoff * 0.55), now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + attackSec);
      gain.gain.setValueAtTime(vol * 0.85, now + Math.max(attackSec + 0.01, dur * 0.78));
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.03);
      osc2.stop(now + dur + 0.03);
    }

    /**
     * 軍楽ティンパニ（重く響く皮の低音）
     */
    _playTimpani(ctx, now, freq, vol) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 1.35, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.32);

      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.36);
    }

    /**
     * マーチング・スネア単打（スナッピーノイズ＋胴の鳴り）
     */
    _playMarchSnare(ctx, now, vol) {
      if (!this.snareBuffer) return;

      const src = ctx.createBufferSource();
      src.buffer = this.snareBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2100, now);
      hp.Q.value = 0.9;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.bgmGain);
      src.start(now);

      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, now);
      body.frequency.exponentialRampToValueAtTime(125, now + 0.05);
      bGain.gain.setValueAtTime(vol * 0.55, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      body.connect(bGain);
      bGain.connect(this.bgmGain);
      body.start(now);
      body.stop(now + 0.07);
    }

    /**
     * 軍楽隊スネアロール（「タタタッ！」4連打クレッシェンド）
     */
    _playSnareRoll(ctx, now, totalSec, peakVol) {
      const hits = 4;
      const gap = totalSec / hits;
      for (let i = 0; i < hits; i++) {
        const v = peakVol * (0.45 + 0.55 * (i / (hits - 1)));
        this._playMarchSnare(ctx, now + i * gap, v);
      }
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
      const notes = [392, 523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.value = 1800;
        osc.frequency.setValueAtTime(freq, now + i * 0.13);
        gain.gain.setValueAtTime(0.14, now + i * 0.13);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.42);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.13);
        osc.stop(now + i * 0.13 + 0.44);
      });
    }

    playDefeat() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [311.13, 293.66, 261.63, 196];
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

    /**
     * 航空機通過音（プロペラ機 / 現代ジェット機）
     */
    playAircraftFlyby(style = 'prop') {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (style === 'jet') {
        const dur = 1.05;
        const src = ctx.createBufferSource();
        src.buffer = this._noiseBuffer(ctx, dur);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 1.8;
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.exponentialRampToValueAtTime(1650, now + 0.42);
        filter.frequency.exponentialRampToValueAtTime(240, now + dur);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.38);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + dur + 0.04);
      } else {
        const dur = 1.15;
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.linearRampToValueAtTime(98, now + 0.55);
        osc.frequency.linearRampToValueAtTime(76, now + dur);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(19, now);
        lfoGain.gain.setValueAtTime(14, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(380, now);
        filter.frequency.linearRampToValueAtTime(640, now + 0.48);
        filter.frequency.linearRampToValueAtTime(220, now + dur);

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.42);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        lfo.start(now);
        osc.start(now);
        lfo.stop(now + dur + 0.04);
        osc.stop(now + dur + 0.04);
      }
    }

    /**
     * 航空爆弾の投下・連続着弾音
     */
    playBombDrop(count = 2) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const n = Math.max(1, Math.min(4, count));
      const base = ctx.currentTime;
      for (let i = 0; i < n; i++) {
        const t = base + i * 0.16;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(720, t);
        osc.frequency.exponentialRampToValueAtTime(110, t + 0.2);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.22);
      }
    }
  }

  global.NavalAudio = NavalAudio;
})(window);
