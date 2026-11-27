// Every sound the game makes is synthesized with WebAudio — no audio files, no network.
// Short oscillator blips with envelopes: a gobble, a flap, a thud, a pickup chime, a stun
// squawk, a caught sting and a little escape fanfare, plus a soft bassline while running.
export function createAudio() {
  let context = null;
  let musicTimer = null;
  let musicOn = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function gobbleBurst() {
    const ctx = ensure();
    if (!ctx) return;
    [520, 430, 610, 380].forEach((freq, i) => {
      setTimeout(() => tone(freq, 0.09, 'square', 0.12), i * 70);
    });
  }

  const api = {
    unlock() {
      ensure();
    },
    flap() {
      tone(300, 0.12, 'sine', 0.1, 520);
    },
    jump() {
      tone(280, 0.16, 'triangle', 0.12, 560);
    },
    pickup() {
      tone(880, 0.1, 'sine', 0.12);
      setTimeout(() => tone(1320, 0.12, 'sine', 0.1), 60);
    },
    spit() {
      tone(900, 0.14, 'sawtooth', 0.1, 240);
    },
    stun() {
      tone(180, 0.3, 'square', 0.14, 60);
      gobbleBurst();
    },
    hit() {
      tone(140, 0.25, 'sawtooth', 0.18, 70);
    },
    feather() {
      tone(660, 0.08, 'sine', 0.08, 990);
    },
    dodge() {
      tone(1040, 0.09, 'triangle', 0.1);
      setTimeout(() => tone(1560, 0.1, 'triangle', 0.08), 70);
    },
    stageClear() {
      [523, 659, 784].forEach((freq, i) => setTimeout(() => tone(freq, 0.16, 'triangle', 0.12), i * 110));
    },
    caught() {
      [392, 330, 262, 196].forEach((freq, i) => setTimeout(() => tone(freq, 0.28, 'sawtooth', 0.14), i * 180));
    },
    escaped() {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.13), i * 130));
    },
    startMusic() {
      if (musicOn) return;
      const ctx = ensure();
      if (!ctx) return;
      musicOn = true;
      const bass = [131, 165, 196, 165, 131, 147, 175, 196];
      let step = 0;
      musicTimer = window.setInterval(() => {
        if (!musicOn) return;
        tone(bass[step % bass.length], 0.22, 'triangle', 0.05);
        step += 1;
      }, 240);
    },
    stopMusic() {
      musicOn = false;
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
  return api;
}
