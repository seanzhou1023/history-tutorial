/*
 * audio.js — subtle Web Audio sound effects (tap, correct, wrong, done, chime)
 * with zero external audio files so the site works offline and on GitHub Pages.
 */
(function () {
  'use strict';
  var HT = window.HT;
  var util = HT.util;

  var ctx = null;
  var master = null;
  var muted = !!util.store.get('muted', false);
  var events = util.emitter();

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function unlock() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(midi, start, dur, vel, type) {
    var osc = ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.value = midiToFreq(midi);
    var g = ctx.createGain();
    var peak = 0.28 * (vel === undefined ? 1 : vel);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  function sfx(kind) {
    if (muted || !unlock()) return;
    var t = ctx.currentTime + 0.01;
    if (kind === 'correct') {
      tone(74, t, 0.14, 0.75, 'sine');
      tone(81, t + 0.09, 0.28, 0.85, 'sine');
    } else if (kind === 'wrong') {
      tone(52, t, 0.16, 0.6, 'triangle');
      tone(48, t + 0.12, 0.26, 0.55, 'triangle');
    } else if (kind === 'done') {
      [72, 76, 79, 84].forEach(function (m, i) { tone(m, t + i * 0.1, 0.42, 0.72, 'sine'); });
    } else if (kind === 'step') {
      tone(67, t, 0.08, 0.35, 'sine');
    } else {
      tone(72, t, 0.06, 0.32, 'triangle');
    }
  }

  function setMuted(v) {
    muted = !!v;
    util.store.set('muted', muted);
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.02);
    events.emit('mute', muted);
  }

  HT.audio = {
    unlock: unlock,
    sfx: sfx,
    stop: function () { /* no persistent sequences to stop */ },
    get muted() { return muted; },
    setMuted: setMuted,
    onMute: function (fn) { return events.on('mute', fn); }
  };
})();
