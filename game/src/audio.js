// audio.js — semua suara dibuat dengan WebAudio oscillator, tanpa file eksternal.
// Dipanggil dari main.js saat pukulan, blok, KO, dan pergantian ronde.
(function () {
  'use strict';

  var ctx = null;
  var muted = false;

  function ensureContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Satu denting/nada pendek: frekuensi awal turun ke frekuensi akhir.
  function tone(freqStart, freqEnd, durationSec, type, volume) {
    if (muted) return;
    var ac = ensureContext();
    if (!ac) return;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    var now = ac.currentTime;
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + durationSec);
    gain.gain.setValueAtTime(volume || 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  // Desis noise singkat untuk ayunan yang meleset.
  function whoosh() {
    if (muted) return;
    var ac = ensureContext();
    if (!ac) return;
    var len = Math.floor(ac.sampleRate * 0.12);
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var gain = ac.createGain();
    gain.gain.value = 0.12;
    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  var sounds = {
    jabHit: function () { tone(220, 90, 0.09, 'square', 0.18); },
    kickHit: function () { tone(160, 55, 0.16, 'sawtooth', 0.22); },
    block: function () { tone(520, 420, 0.06, 'triangle', 0.14); },
    special: function () { tone(880, 220, 0.25, 'sine', 0.16); whoosh(); },
    ko: function () { tone(320, 40, 0.7, 'sawtooth', 0.25); tone(160, 30, 0.7, 'square', 0.18); },
    roundStart: function () { tone(440, 440, 0.1, 'square', 0.14); tone(660, 660, 0.14, 'square', 0.14); },
    win: function () { tone(523, 523, 0.15, 'triangle', 0.16); tone(659, 659, 0.15, 'triangle', 0.16); tone(784, 784, 0.3, 'triangle', 0.18); },
    swing: whoosh
  };

  function play(name) {
    if (sounds[name]) sounds[name]();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  window.EmberAudio = {
    ensureContext: ensureContext,
    play: play,
    toggleMute: toggleMute,
    isMuted: function () { return muted; }
  };
})();
