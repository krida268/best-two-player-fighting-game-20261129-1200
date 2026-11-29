// input.js — membaca keyboard untuk kedua pemain dan klik mouse untuk menu.
// P1: WASD bergerak, F jab, G kick, E jurus api.
// P2: panah bergerak, K jab, L kick, I jurus batu.
(function () {
  'use strict';

  var keysDown = {};
  var keysPressed = {}; // tombol yang baru ditekan sejak frame terakhir dibaca

  function onKeyDown(event) {
    var code = event.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(code) !== -1) {
      event.preventDefault();
    }
    if (!keysDown[code]) {
      keysPressed[code] = true;
    }
    keysDown[code] = true;
  }

  function onKeyUp(event) {
    keysDown[event.code] = false;
  }

  function isDown(code) {
    return !!keysDown[code];
  }

  // Sekali pakai: benar hanya di frame pertama tombol ditekan.
  function wasPressed(code) {
    if (keysPressed[code]) {
      keysPressed[code] = false;
      return true;
    }
    return false;
  }

  function endFrame() {
    keysPressed = {};
  }

  // Arah gerak P1 dari WASD: -1 kiri, 0 diam, 1 kanan. Lompat dan blok terpisah.
  function playerOneMove() {
    var dir = 0;
    if (isDown('KeyA')) dir -= 1;
    if (isDown('KeyD')) dir += 1;
    return {
      dir: dir,
      jump: wasPressed('KeyW'),
      block: isDown('KeyS'),
      jab: wasPressed('KeyF'),
      kick: wasPressed('KeyG'),
      special: wasPressed('KeyE')
    };
  }

  // Arah gerak P2 dari tombol panah.
  function playerTwoMove() {
    var dir = 0;
    if (isDown('ArrowLeft')) dir -= 1;
    if (isDown('ArrowRight')) dir += 1;
    return {
      dir: dir,
      jump: wasPressed('ArrowUp'),
      block: isDown('ArrowDown'),
      jab: wasPressed('KeyK'),
      kick: wasPressed('KeyL'),
      special: wasPressed('KeyI')
    };
  }

  function anyConfirmPressed() {
    return wasPressed('Enter') || wasPressed('Space');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  window.EmberInput = {
    isDown: isDown,
    wasPressed: wasPressed,
    endFrame: endFrame,
    playerOneMove: playerOneMove,
    playerTwoMove: playerTwoMove,
    anyConfirmPressed: anyConfirmPressed
  };
})();
