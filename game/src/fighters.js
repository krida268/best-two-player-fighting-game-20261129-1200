// fighters.js — definisi kedua petarung Ember Clash dan data jurus mereka.
// Semua nama, warna, dan statistik adalah ciptaan asli untuk game ini.
(function () {
  'use strict';

  // Satu jurus: jangkauan dalam piksel, damage, durasi, dan jeda setelahnya.
  function makeMove(name, range, damage, startupFrames, activeFrames, recoverFrames, knockback, meterGain) {
    return {
      name: name,
      range: range,
      damage: damage,
      startupFrames: startupFrames,
      activeFrames: activeFrames,
      recoverFrames: recoverFrames,
      knockback: knockback,
      meterGain: meterGain
    };
  }

  // Dua jurus jarak dekat dengan jangkauan berbeda, plus satu jurus proyektil.
  var MOVES = {
    jab: makeMove('Ember Jab', 72, 6, 4, 3, 8, 60, 8),
    kick: makeMove('Cinder Kick', 104, 11, 9, 4, 14, 170, 12),
    special: makeMove('Foxfire Bolt', 900, 9, 12, 1, 20, 120, 0)
  };

  // Petarung 1: Kira, si rubah api. Cepat, lompat tinggi, HP standar.
  var KIRA = {
    id: 'kira',
    name: 'Kira',
    title: 'Rubah Api',
    bodyColor: '#e8632c',
    darkColor: '#8f3410',
    accentColor: '#ffc53d',
    width: 56,
    height: 108,
    walkSpeed: 4.6,
    jumpSpeed: 13.5,
    maxHealth: 100
  };

  // Petarung 2: Bram, si musang batu. Lambat tapi pukulannya berat.
  var BRAM = {
    id: 'bram',
    name: 'Bram',
    title: 'Musang Batu',
    bodyColor: '#2e7f9e',
    darkColor: '#17495e',
    accentColor: '#7fe0c3',
    width: 64,
    height: 112,
    walkSpeed: 3.7,
    jumpSpeed: 12.0,
    maxHealth: 100
  };

  // Status awal satu petarung di arena.
  function createFighter(def, startX, facingRight) {
    return {
      def: def,
      x: startX,
      y: 0, // 0 = berdiri di lantai; naik saat melompat
      vx: 0,
      vy: 0,
      facingRight: facingRight,
      health: def.maxHealth,
      meter: 0,
      state: 'idle', // idle | walk | jump | attack | block | hit | ko
      stateFrame: 0,
      currentMove: null,
      moveFrame: 0,
      hasHitThisSwing: false,
      blocking: false,
      roundsWon: 0,
      onGround: true
    };
  }

  // Jarak tepi-ke-tepi antara dua petarung (dipakai combat.js).
  function gapBetween(a, b) {
    var left = a.x < b.x ? a : b;
    var right = a.x < b.x ? b : a;
    return (right.x - right.def.width / 2) - (left.x + left.def.width / 2);
  }

  // Apakah penyerang menghadap ke arah lawan?
  function isFacingOpponent(attacker, defender) {
    return attacker.facingRight === (defender.x > attacker.x);
  }

  window.EmberFighters = {
    MOVES: MOVES,
    KIRA: KIRA,
    BRAM: BRAM,
    createFighter: createFighter,
    gapBetween: gapBetween,
    isFacingOpponent: isFacingOpponent
  };
})();
