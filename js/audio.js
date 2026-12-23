/* ============================================================================
   7 — Local Web Audio API Sound Synthesizer (No External Files)
   ============================================================================ */
(function (global) {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, delay, endFreq) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function setEnabled(val) {
    enabled = !!val;
  }

  function isEnabled() {
    return enabled;
  }

  function playTap() {
    tone(520, 0.07, 'triangle', 0.1, 0, 340);
  }

  function playDot() {
    tone(220, 0.08, 'sine', 0.08, 0, 170);
  }

  function playExtra() {
    tone(440, 0.1, 'triangle', 0.11, 0);
    tone(554, 0.11, 'triangle', 0.09, 0.07);
  }

  function playFour() {
    tone(523.25, 0.16, 'triangle', 0.16, 0);
    tone(659.25, 0.18, 'triangle', 0.16, 0.08);
    tone(783.99, 0.28, 'sine', 0.18, 0.16);
  }

  function playSix() {
    // Rising triumphant arpeggio
    tone(392.0, 0.16, 'triangle', 0.15, 0);
    tone(523.25, 0.16, 'triangle', 0.16, 0.07);
    tone(659.25, 0.18, 'triangle', 0.17, 0.14);
    tone(783.99, 0.24, 'sawtooth', 0.07, 0.21);
    tone(1046.5, 0.42, 'sine', 0.2, 0.22);
  }

  function playWicket() {
    // Dramatic descending timber crack
    tone(260, 0.18, 'sawtooth', 0.12, 0, 95);
    tone(180, 0.34, 'square', 0.08, 0.06, 62);
    tone(110, 0.42, 'triangle', 0.15, 0.12, 55);
  }

  function playOverComplete() {
    tone(587.33, 0.12, 'sine', 0.12, 0);
    tone(880.0, 0.22, 'sine', 0.13, 0.1);
  }

  function noiseBurst(duration, filterFreq, volume, delay, endFreq) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + (delay || 0);
    const len = Math.floor(ac.sampleRate * duration);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq || 1800, now);
    if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    filter.Q.value = 1.6;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  function coinClink(delay, pitchScale, vol) {
    const s = pitchScale || 1;
    const v = vol || 0.1;
    tone(2480 * s, 0.24, 'sine', v, delay);
    tone(3720 * s, 0.16, 'triangle', v * 0.5, delay);
    tone(5160 * s, 0.11, 'sine', v * 0.35, delay);
  }

  function playCoinFlip() {
    // 1. Coin pickup metallic tap (0.00s)
    coinClink(0.0, 0.85, 0.065);
    tone(420, 0.05, 'triangle', 0.06, 0.0, 620);

    // 2. Thumb flick / launch whoosh through air (0.10s)
    tone(1850, 0.36, 'sine', 0.085, 0.10, 2900);
    noiseBurst(0.32, 950, 0.065, 0.09, 2800);

    // 3. Rapid metallic spinning ticks slowing down naturally (0.18s -> 1.72s)
    const spinTimes = [0.22, 0.32, 0.43, 0.55, 0.69, 0.84, 1.01, 1.20, 1.42, 1.66];
    spinTimes.forEach((t, i) => {
      const pitch = 0.96 + (i % 2) * 0.14;
      coinClink(t, pitch, 0.032 * (1 - i * 0.04));
    });

    // 4. First landing impact (1.98s)
    tone(160, 0.09, 'triangle', 0.14, 1.98, 70);
    coinClink(1.98, 1.02, 0.11);

    // 5. Bounce 1 (2.34s)
    tone(190, 0.06, 'sine', 0.08, 2.34, 95);
    coinClink(2.34, 1.12, 0.075);

    // 6. Micro settle bounce 2 (2.60s)
    coinClink(2.60, 1.20, 0.045);

    // 7. Reveal metallic triumph shimmer (2.82s)
    tone(783.99, 0.28, 'triangle', 0.11, 2.82);
    tone(1046.5, 0.38, 'sine', 0.13, 2.91);
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.12, 0.24, 0.36, 0.56, 0.68];
    const durs  = [0.14, 0.14, 0.14, 0.26, 0.14, 0.55];
    notes.forEach((f, i) => {
      tone(f, durs[i], i >= 3 ? 'triangle' : 'sine', 0.17, times[i]);
    });
  }

  function playUndo() {
    tone(420, 0.09, 'sine', 0.09, 0, 290);
  }

  global.CricketAudio = {
    setEnabled,
    isEnabled,
    playTap,
    playDot,
    playExtra,
    playFour,
    playSix,
    playWicket,
    playOverComplete,
    playCoinFlip,
    playWin,
    playUndo
  };
})(window);
