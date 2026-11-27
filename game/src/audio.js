// Gobble Run — synthesized sound with WebAudio.
// No audio files: every effect is an oscillator (or a burst of filtered
// noise) shaped by a gain envelope. The context is created lazily on the
// first user gesture, so the page never needs an autoplay permission.

export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, duration, type, volume, slideTo, delay) {
    if (muted || !ensure()) return;
    const start = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.2, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noiseBurst(duration, volume, lowFreq) {
    if (muted || !ensure()) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq || 800;
    const gain = context.createGain();
    gain.gain.value = volume || 0.3;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // The turkey's own voice: three fast low blips.
    gobble() {
      tone(320, 0.09, 'square', 0.16, 180);
      tone(300, 0.09, 'square', 0.16, 170, 0.1);
      tone(340, 0.12, 'square', 0.18, 190, 0.2);
    },
    jump() {
      tone(280, 0.14, 'sine', 0.14, 520);
    },
    dash() {
      noiseBurst(0.25, 0.22, 2400);
      tone(500, 0.2, 'sawtooth', 0.1, 900);
    },
    pickup() {
      tone(880, 0.1, 'sine', 0.18);
      tone(1320, 0.14, 'sine', 0.16, null, 0.07);
    },
    wishbone() {
      tone(660, 0.12, 'triangle', 0.2);
      tone(880, 0.12, 'triangle', 0.2, null, 0.1);
      tone(1320, 0.2, 'triangle', 0.22, null, 0.2);
    },
    thud() {
      noiseBurst(0.22, 0.4, 500);
      tone(120, 0.25, 'sine', 0.3, 55);
    },
    alarm() {
      tone(740, 0.16, 'sawtooth', 0.14, 740);
      tone(560, 0.16, 'sawtooth', 0.14, 560, 0.18);
    },
    spotted() {
      tone(980, 0.1, 'square', 0.12);
      tone(980, 0.1, 'square', 0.12, null, 0.13);
    },
    click() {
      tone(600, 0.05, 'sine', 0.12);
    },
    zone() {
      tone(523, 0.12, 'triangle', 0.16);
      tone(784, 0.18, 'triangle', 0.16, null, 0.11);
    },
    win() {
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.2, null, i * 0.13));
    },
    lose() {
      const notes = [392, 330, 262, 196];
      notes.forEach((freq, i) => tone(freq, 0.3, 'sawtooth', 0.14, null, i * 0.16));
    },
  };
}
