// Thunder Wing — original sequenced music and synthesized arcade effects.
(() => {
  'use strict';

  let ctx, master, noise, waves, band, ticker;
  let enabled = true, mode = 'silent', stage = 1, saved = null;
  const last = Object.create(null);
  const spacing = { hover: .09, click: .035, kill: .057, heavy: .12, shoot: .046, warn: .4 };
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);

  function gain(out, value) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(out);
    return node;
  }

  function channels(out, pan) {
    if (!ctx.createStereoPanner) return out;
    const node = ctx.createStereoPanner();
    node.pan.value = pan;
    node.connect(out);
    return node;
  }

  function setup() {
    // Keep simultaneous explosions under control while preserving soft transients.
    const limiter = ctx.createWaveShaper();
    limiter.curve = Float32Array.from({length: 1025}, (_, i) => {
      const x = i / 512 - 1;
      return Math.abs(x) < .65 ? x :
        Math.sign(x) * (.65 + .3 * Math.tanh((Math.abs(x) - .65) / .3));
    });
    limiter.connect(ctx.destination);
    master = gain(limiter, enabled ? 1 : 0);
    noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const wave = (...partials) => ctx.createPeriodicWave(
      new Float32Array(partials.length + 1), Float32Array.of(0, ...partials)
    );
    waves = {
      cloud: wave(1, .26, .11, .046, .025),
      glass: wave(1, .22, .09, .16, .04, .04, 0, .027),
      bass: wave(1, .5, .33, .1, .08, .09, .03, .02),
      lead: wave(1, .15, .27, .09, .12, .05, .04)
    };
  }

  function env(out, t, length, volume, attack, hold) {
    const node = gain(out, 0);
    const g = node.gain;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(volume, t + attack);
    if (hold > attack) g.exponentialRampToValueAtTime(volume * .72, t + hold);
    g.exponentialRampToValueAtTime(.00003, t + length);
    return node;
  }

  function tone(out, type, t, pitch, length, volume, end = pitch, attack = .004, hold = 0) {
    const voice = ctx.createOscillator();
    if (waves[type]) voice.setPeriodicWave(waves[type]);
    else voice.type = type;
    voice.frequency.setValueAtTime(pitch, t);
    if (pitch !== end) voice.frequency.exponentialRampToValueAtTime(end, t + length * .84);
    voice.connect(env(out, t, length, volume, attack, hold));
    voice.start(t);
    voice.stop(t + length + .005);
  }

  function air(out, t, pitch, end, length, volume, type = 'bandpass') {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    src.buffer = noise;
    filter.type = type;
    filter.frequency.setValueAtTime(pitch, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + length * .9);
    filter.Q.value = .8;
    src.connect(filter);
    filter.connect(env(out, t, length, volume, .004, .016));
    src.start(t, Math.random() * .5, length);
  }

  // Offsets from the tonic. Each row contains a bass note and four open voices.
  const chords = [
    [ 0, 3, 7, 12, 14],  // i add9
    [-4, 5, 7, 12, 15],  // VI maj7
    [ 3, 7,10, 15, 19],  // III add9
    [-2, 5,10, 14, 17],  // VII add9
    [ 5, 3, 8, 12, 17],  // iv7
    [-5, 4, 7, 11, 14]   // V7
  ];
  const forms = {
    menu: [0,1,2,3,4,1,0,3],
    wave: [0,1,2,3,0,1,4,3,4,3,0,0,1,3,0,5],
    boss: [0,0,1,5,4,1,0,5,0,3,1,5,4,0,1,5]
  };
  // Lead phrases: sixteenth-note position, interval, duration.
  const phrases = [
    [[0,19,4],[6,17,2],[8,15,3],[12,14,2],[14,12,2]],
    [[0,12,6],[9,15,1],[10,17,2],[12,19,3]],
    [[2,22,5],[8,19,4],[14,15,2]],
    [[0,17,5],[6,14,3],[11,10,2],[13,14,2]],
    [[0,15,3],[4,17,2],[7,20,4],[12,17,4]],
    [[0,14,4],[6,11,3],[10,14,2],[12,16,4]]
  ];

  function step(b, n, t) {
    const { name, d, root, dry, left, right, echo } = b;
    const calm = name === 'menu', intense = name === 'boss';
    const bar = Math.floor(n / 16), pos = n % 16;
    const form = forms[name], chord = form[bar % form.length], notes = chords[chord];
    const bass = hz(root + notes[0] - 12);
    if (!pos) {
      for (let i = 1; i < notes.length; i++) {
        const pitch = hz(root + notes[i]);
        tone(i % 2 ? left : right, 'cloud', t, pitch, d * 21, calm ? .038 : .026,
          pitch * (i % 2 ? 1.004 : .996), d * 1.8, d * 14);
      }
      if (calm) tone(dry, 'bass', t, bass, d * 20, .069, bass, .07, d * 12);
    }
    if (!calm) {
      const groove = intense ? [0,2,3,6,8,10,11,14] : [0,3,6,8,11,14];
      if (groove.includes(pos)) {
        const f = bass * ((pos === 6 || pos === 14) ? 2 : 1);
        tone(dry, 'bass', t + .008, f, d * 2.7, .104, f, .007, d * .78);
      }
      if (!(pos % 4) || (intense && (pos === 7 || (pos === 14 && bar % 2)))) {
        tone(dry, 'sine', t, 128, .24, .24, 34, .002, .045);
        air(dry, t, 2500, 480, .046, .07);
      }
      if (pos % 8 === 4 || (intense && bar % 4 === 3 && pos >= 14)) {
        tone(dry, 'sine', t, 225, .16, .082, 124);
        air(dry, t, 3700, 1450, .23, .13);
        air(right, t + .017, 1900, 760, .22, .064);
      }
      if (pos % 4 === 2 || (intense && pos % 4 === 3)) {
        air(left, t, 8900, 5400, pos === 10 ? .2 : .081, pos % 2 ? .021 : .044);
      }
    }

    if (pos % (calm ? 4 : 2) === 0) {
      const pattern = bar % 4 < 2 ? [1,2,3,2,4,3,2,3] : [3,2,1,3,2,3,4,2];
      const index = pattern[(pos / (calm ? 4 : 2) + (calm ? bar : 0)) % 8];
      const f = hz(root + notes[index] + (intense ? 0 : 12));
      tone(echo, 'glass', t, f, d * (calm ? 8 : 4), calm ? .044 : .027, f, .01, .038);
    }
    if (!calm && (bar % 8 < 4 || (intense && bar % 8 >= 6))) {
      const melody = phrases[chord];
      for (const [at, key, beats] of melody) {
        if (at !== pos) continue;
        const pitch = hz(root + key);
        tone(echo, intense ? 'lead' : 'cloud', t, pitch, d * (beats + 2), .062,
          pitch, .018, d * beats * .78);
        tone(left, 'sine', t + .016, pitch * 1.004, d * (beats + 1), .019);
      }
    }
  }

  function schedule() {
    if (!band) return;
    const now = ctx.currentTime;
    if (band.next < now - .025) band.next = now + .008;
    while (band.next < now + .135) {
      step(band, band.count++, band.next);
      band.next += band.d;
    }
  }

  function stopMusic(remember) {
    if (!remember) saved = null;
    if (!band) return;
    clearInterval(ticker);
    const now = ctx.currentTime;
    if (remember) {
      const pending = Math.max(0, Math.floor((band.next - now) / band.d));
      saved = { name: band.name, stage: band.stage, count: Math.max(0, band.count - pending) };
    }
    const bus = band.dry;
    bus.gain.setTargetAtTime(0, now, .023);
    setTimeout(() => bus.disconnect(), 175);
    band = null;
  }

  function startMusic() {
    if (!ctx || !enabled || band || !forms[mode] || document.hidden) return;
    const bpm = mode === 'menu' ? 94 : mode === 'wave' ? 123 + stage : 141 + stage;
    const d = 15 / bpm;
    const dry = gain(master, 1);
    const echo = gain(dry, 1);
    const tap = ctx.createDelay(1);
    tap.delayTime.value = d * 3;
    echo.connect(tap);
    tap.connect(gain(channels(dry, .38), .28));
    const count = saved && saved.name === mode && saved.stage === stage ? saved.count : 0;
    const root = mode === 'menu' ? 50 : [50,52,49,53,48][Math.floor((stage - 1) / 3)];
    saved = null;
    band = { name: mode, stage, count, root, d, dry, echo, left: channels(dry, -.46),
      right: channels(dry, .46), next: ctx.currentTime + .025 };
    schedule();
    ticker = setInterval(schedule, 35);
  }

  function unlock() {
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        setup();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      startMusic();
    } catch (_) {
      if (ctx && ctx.close) ctx.close().catch(() => {});
      ctx = null;
    }
  }

  function enable(value) {
    enabled = !!value;
    if (!ctx) return;
    master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, .012);
    if (enabled) startMusic();
    else stopMusic(true);
  }

  function scene(name, level = 1) {
    level = Math.min(15, Math.max(1, Math.floor(Number(level)) || 1));
    if (mode === name && stage === level) return;
    stopMusic(name === 'pause' || (saved && saved.name === name && saved.stage === level));
    mode = name;
    stage = level;
    startMusic();
  }

  function play(key) {
    if (!ctx || !enabled || document.hidden) return;
    const t = ctx.currentTime + .003;
    if (t - last[key] < (spacing[key] || .025)) return;
    last[key] = t;
    const ping = (f, end, dur, vol, dt = 0, type = 'sine') =>
      tone(master, type, t + dt, f, dur, vol, end);
    const chord = (notes, speed, length, volume, type = 'glass') => {
      notes.forEach((n, i) => {
        const f = hz(n);
        tone(master, type, t + i * speed, f, length, volume, f, .01, length * .28);
      });
    };
    switch (key) {
      case 'hover':
        ping(720, 880, .07, .036);
        break;
      case 'click':
        ping(638, 500, .079, .092);
        ping(915, 1000, .114, .065, .042);
        break;
      case 'shoot': {
        const f = 780 + 48 * Math.random();
        ping(f, 215, .098, .033);
        air(master, t, 2400, 1020, .065, .018);
        break;
      }
      case 'kill':
        ping(176 + Math.random() * 50, 51, .21, .10, 0, 'triangle');
        air(master, t, 1850 + Math.random() * 480, 115, .283, .148, 'lowpass');
        break;
      case 'heavy':
        ping(134, 34, .53, .188, 0, 'bass');
        air(master, t, 2900, 130, .59, .243, 'lowpass');
        air(master, t + .079, 980, 95, .65, .21);
        break;
      case 'hit':
        ping(383, 91, .358, .15, 0, 'lead');
        ping(301, 74, .315, .103, .091, 'lead');
        air(master, t, 3270, 410, .31, .25);
        break;
      case 'pickup':
        chord([74,81,86], .053, .24, .081);
        break;
      case 'boost':
        chord([62,69,74,78,81,86], .048, .41, .085);
        ping(130, 1040, .55, .078, 0, 'cloud');
        break;
      case 'bomb':
        ping(123, 31, .92, .31, 0, 'bass');
        ping(1210, 63, .64, .106);
        air(master, t, 5100, 65, 1.3, .315, 'lowpass');
        air(master, t + .122, 910, 70, 1.36, .28);
        break;
      case 'warn':
        for (let i = 0; i < 3; i++) {
          tone(master, 'lead', t + i * .32, 342, .26, .103, 472, .025, .15);
        }
        break;
      case 'win':
        chord([62,66,69,74,78,81], .079, .62, .106);
        chord([50,57,66], .018, 1.17, .113, 'cloud');
        break;
      case 'fail':
        chord([65,62,57,50], .166, .94, .114, 'cloud');
        ping(137, 52, 1.05, .09, .1, 'bass');
        break;
      case 'final':
        chord([50,57,62,66,69,74,78,81,86], .106, .86, .12);
        chord([50,57,66,74], .032, 2.15, .089, 'cloud');
        air(master, t + .84, 7300, 3300, 1.22, .08);
        break;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMusic(true);
    else startMusic();
  });
  window.Sound = { unlock, enable, scene, play };
})();
