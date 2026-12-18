// Synthesized Arcade Audio Engine (Web Audio API — zero external dependencies)
window.HSD = window.HSD || {};

window.HSD.Audio = (function () {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  // Upbeat Dublin-arcade bass + catchy jig-style pentatonic riff (MIDI notes)
  const MELODY = [69, 72, 74, 76, 74, 72, 69, 67, 69, 72, 76, 79, 76, 74, 72, 74];
  const BASS = [45, 45, 48, 48, 50, 50, 43, 43];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function tone(freq, endFreq, dur, type = 'triangle', vol = 0.12, delay = 0) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function noiseBurst(dur, vol = 0.14) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  function startMusic() {
    stopMusic();
    step = 0;
    musicTimer = setInterval(() => {
      if (muted) return;
      const melNote = MELODY[step % MELODY.length];
      const bassNote = BASS[Math.floor(step / 2) % BASS.length];
      tone(midiToFreq(melNote), midiToFreq(melNote) * 0.995, 0.13, 'triangle', 0.045);
      if (step % 2 === 0) {
        tone(midiToFreq(bassNote), midiToFreq(bassNote) * 0.98, 0.18, 'sawtooth', 0.03);
      }
      step++;
    }, 155);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    startMusic,
    stopMusic,
    sfxLane: () => tone(280, 380, 0.055, 'sine', 0.07),
    sfxJump: () => tone(210, 560, 0.14, 'triangle', 0.13),
    sfxDuck: () => tone(300, 110, 0.11, 'sawtooth', 0.09),
    sfxPunchSwing: () => {
      tone(190, 75, 0.09, 'square', 0.1);
      noiseBurst(0.06, 0.08);
    },
    sfxPunchHit: () => {
      tone(140, 440, 0.13, 'sawtooth', 0.16);
      noiseBurst(0.11, 0.18);
    },
    sfxSeagull: () => {
      tone(980, 620, 0.12, 'sawtooth', 0.09);
      tone(840, 520, 0.1, 'sawtooth', 0.07, 0.09);
    },
    sfxGuitar: () => {
      tone(330, 330, 0.16, 'triangle', 0.09);
      tone(440, 440, 0.16, 'triangle', 0.08, 0.04);
      tone(554, 554, 0.18, 'triangle', 0.08, 0.08);
    },
    sfxPickup: () => {
      tone(523, 659, 0.09, 'sine', 0.12);
      tone(659, 1046, 0.12, 'sine', 0.12, 0.07);
    },
    sfxSpiceBag: () => {
      tone(440, 554, 0.1, 'square', 0.1);
      tone(554, 659, 0.1, 'square', 0.1, 0.08);
      tone(659, 880, 0.18, 'square', 0.12, 0.16);
    },
    sfxHit: () => {
      tone(160, 48, 0.25, 'sawtooth', 0.2);
      noiseBurst(0.18, 0.2);
    },
    sfxStart: () => {
      tone(330, 440, 0.09, 'triangle', 0.12);
      tone(440, 660, 0.14, 'triangle', 0.14, 0.08);
    }
  };
})();
