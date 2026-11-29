// main.js — loop utama Ember Clash: menu, intro ronde, bertarung, KO, pemenang.
// Juga menyediakan scene ?scene=cover|kick|ko|winner untuk screenshot,
// dan window.EmberClash untuk pengujian otomatis.
(function () {
  'use strict';

  var F = window.EmberFighters;
  var C = window.EmberCombat;
  var R = window.EmberRender;
  var Input = window.EmberInput;
  var Audio = window.EmberAudio;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var params = new URLSearchParams(window.location.search);
  var sceneName = params.get('scene') || '';

  var screen = 'menu'; // menu | playing | matchOver
  var p1 = F.createFighter(F.KIRA, 330, true);
  var p2 = F.createFighter(F.BRAM, 630, false);
  var match = C.createMatch();
  var projectiles = [];
  var shakeFrames = 0;
  var lastTime = 0;

  function resetRound() {
    p1 = F.createFighter(F.KIRA, 330, true);
    p2 = F.createFighter(F.BRAM, 630, false);
    p1.roundsWon = match.p1Rounds || 0;
    p2.roundsWon = match.p2Rounds || 0;
    projectiles = [];
    match.timerFrames = C.ROUND_TIME_SECONDS * 60;
    match.phase = 'intro';
    match.phaseFrame = 0;
    match.winner = null;
    match.message = 'RONDE ' + match.round;
  }

  function resetMatch() {
    match = C.createMatch();
    match.p1Rounds = 0;
    match.p2Rounds = 0;
    resetRound();
  }

  function onHit(attacker, defender, damage, blocked) {
    var x = defender.x + (defender.x > attacker.x ? -30 : 30);
    var y = C.FLOOR_Y - defender.def.height * 0.6;
    R.addSparks(x, y, blocked ? '#9fb7c9' : '#ffc53d', blocked ? 6 : 14);
    if (blocked) {
      Audio.play('block');
    } else {
      Audio.play(damage >= 10 ? 'kickHit' : 'jabHit');
      shakeFrames = damage >= 10 ? 7 : 3;
    }
  }

  function endRound(winner) {
    match.phase = 'roundOver';
    match.phaseFrame = 0;
    match.winner = winner;
    if (winner) {
      winner.roundsWon += 1;
      if (winner === p1) match.p1Rounds = p1.roundsWon;
      if (winner === p2) match.p2Rounds = p2.roundsWon;
      match.message = winner.def.name.toUpperCase() + ' MENANG RONDE ' + match.round;
    } else {
      match.message = 'SERI — RONDE DIULANG';
    }
    Audio.play('ko');
  }

  function endMatch(winner) {
    match.phase = 'matchOver';
    match.phaseFrame = 0;
    match.matchWinner = winner;
    match.message = winner.def.name.toUpperCase() + ' JUARA!';
    screen = 'matchOver';
    Audio.play('win');
  }

  function stepFighting() {
    var m1 = Input.playerOneMove();
    var m2 = Input.playerTwoMove();

    // Arah hadap selalu ke lawan saat tidak menyerang.
    if (p1.state !== 'attack') p1.facingRight = p2.x > p1.x;
    if (p2.state !== 'attack') p2.facingRight = p1.x > p2.x;

    p1.blocking = m1.block && p1.state !== 'attack' && p1.state !== 'hit' && p1.state !== 'ko';
    p2.blocking = m2.block && p2.state !== 'attack' && p2.state !== 'hit' && p2.state !== 'ko';
    if (p1.blocking) p1.state = 'idle';
    if (p2.blocking) p2.state = 'idle';

    if (m1.jump) C.tryJump(p1);
    if (m2.jump) C.tryJump(p2);
    if (m1.jab) { var pr1 = C.startMove(p1, 'jab', p2); if (pr1) projectiles.push(pr1); else Audio.play('swing'); }
    if (m1.kick) { C.startMove(p1, 'kick', p2); Audio.play('swing'); }
    if (m1.special) { var sp1 = C.startMove(p1, 'special', p2); if (sp1) { projectiles.push(sp1); Audio.play('special'); } }
    if (m2.jab) { var pr2 = C.startMove(p2, 'jab', p1); if (pr2) projectiles.push(pr2); else Audio.play('swing'); }
    if (m2.kick) { C.startMove(p2, 'kick', p1); Audio.play('swing'); }
    if (m2.special) { var sp2 = C.startMove(p2, 'special', p1); if (sp2) { projectiles.push(sp2); Audio.play('special'); } }

    C.stepPhysics(p1, p1.blocking ? 0 : m1.dir, p2);
    C.stepPhysics(p2, p2.blocking ? 0 : m2.dir, p1);
    C.resolveMeleeHit(p1, p2, onHit);
    C.resolveMeleeHit(p2, p1, onHit);
    stepProjectiles();

    match.timerFrames -= 1;
    if (match.timerFrames <= 0 || p1.health <= 0 || p2.health <= 0) {
      var winner = C.decideRoundWinner(p1, p2);
      endRound(winner);
    }
  }

  function stepProjectiles() {
    for (var i = projectiles.length - 1; i >= 0; i--) {
      var pr = projectiles[i];
      pr.x += pr.vx;
      if (!pr.alive || pr.x < 0 || pr.x > R.W) {
        projectiles.splice(i, 1);
        continue;
      }
      var target = pr.owner === p1 ? p2 : p1;
      var dx = Math.abs(pr.x - target.x);
      var dy = Math.abs(pr.y - (C.FLOOR_Y - target.def.height * 0.55));
      if (dx < target.def.width / 2 + pr.radius && dy < target.def.height / 2 + pr.radius) {
        C.applyDamage(pr.owner, target, F.MOVES.special, onHit);
        projectiles.splice(i, 1);
      }
    }
  }

  function step() {
    if (match.phase === 'intro') {
      match.phaseFrame += 1;
      if (match.phaseFrame > 100) {
        match.phase = 'fighting';
        match.message = '';
        Audio.play('roundStart');
      }
    } else if (match.phase === 'fighting') {
      stepFighting();
    } else if (match.phase === 'roundOver') {
      match.phaseFrame += 1;
      if (match.phaseFrame > 150) {
        if (match.winner && match.winner.roundsWon >= C.ROUNDS_TO_WIN) {
          endMatch(match.winner);
        } else {
          match.round += 1;
          resetRound();
        }
      }
    }
    Input.endFrame();
  }

  function draw(time) {
    ctx.save();
    if (shakeFrames > 0) {
      ctx.translate((Math.random() - 0.5) * shakeFrames, (Math.random() - 0.5) * shakeFrames);
      shakeFrames -= 1;
    }
    R.drawBackground(ctx);
    for (var i = 0; i < projectiles.length; i++) R.drawProjectile(ctx, projectiles[i]);
    R.drawFighter(ctx, p1, time);
    R.drawFighter(ctx, p2, time);
    R.drawSparks(ctx, screen === 'scene' || screen === 'matchOver');
    R.drawHud(ctx, p1, p2, match);
    if (match.phase === 'intro') {
      R.drawBanner(ctx, 'RONDE ' + match.round, 'Bersiap... bertarung!');
    } else if (match.phase === 'roundOver') {
      R.drawBanner(ctx, match.winner ? 'K.O.!' : 'SERI!', match.message);
    }
    if (screen === 'menu') {
      R.drawMenu(ctx);
    } else if (screen === 'matchOver' && match.matchWinner) {
      R.drawBanner(ctx, match.matchWinner.def.name.toUpperCase() + ' JUARA!',
        'Tekan Enter untuk tanding ulang');
    }
    R.drawControlsHint(ctx);
    ctx.restore();
  }

  function loop(time) {
    if (screen === 'playing') step();
    draw(time || 0);
    requestAnimationFrame(loop);
  }

  function startGame() {
    Audio.ensureContext();
    resetMatch();
    screen = 'playing';
  }

  // Scene statis untuk screenshot: render asli dari kode game yang sama.
  function applyScene(name) {
    resetMatch();
    screen = 'playing';
    match.phase = 'fighting';
    if (name === 'cover') {
      p1.x = 400; p2.x = 560;
      p1.state = 'attack'; p1.currentMove = 'kick'; p1.moveFrame = 10;
      p2.state = 'hit'; p2.stateFrame = 2;
      p1.health = 82; p2.health = 64;
      p1.meter = 55; p2.meter = 30;
      R.addSparks(540, 400, '#ffc53d', 18);
    } else if (name === 'kick') {
      p1.x = 380; p2.x = 520;
      p1.state = 'attack'; p1.currentMove = 'kick'; p1.moveFrame = 11;
      p2.state = 'hit'; p2.stateFrame = 1;
      p1.health = 91; p2.health = 48;
      R.addSparks(505, 395, '#ff5340', 22);
    } else if (name === 'ko') {
      p1.x = 420; p2.x = 560;
      p2.health = 0; p2.state = 'ko';
      p1.health = 57; p1.meter = 80;
      match.phase = 'roundOver';
      match.winner = p1;
      match.message = 'KIRA MENANG RONDE 1';
      R.addSparks(560, 420, '#ffc53d', 26);
    } else if (name === 'winner') {
      p1.roundsWon = 2; p2.roundsWon = 1;
      p2.health = 0; p2.state = 'ko';
      p1.health = 44;
      match.round = 3;
      match.phase = 'matchOver';
      match.matchWinner = p1;
      match.message = 'KIRA JUARA!';
      screen = 'matchOver';
    }
    // Bekukan scene: hentikan step agar screenshot stabil.
    screen = name === 'winner' ? 'matchOver' : 'scene';
  }

  canvas.addEventListener('click', function () {
    if (screen === 'menu' || screen === 'matchOver') startGame();
  });

  window.addEventListener('keydown', function (event) {
    if (event.code === 'KeyM') Audio.toggleMute();
    if ((screen === 'menu' || screen === 'matchOver') && (event.code === 'Enter' || event.code === 'Space')) {
      startGame();
    }
  });

  // Pegangan pengujian: keadaan game yang bisa dibaca dari luar.
  window.EmberClash = {
    getState: function () {
      return {
        screen: screen,
        phase: match.phase,
        round: match.round,
        timerFrames: match.timerFrames,
        p1: { x: p1.x, health: p1.health, state: p1.state, roundsWon: p1.roundsWon, meter: p1.meter },
        p2: { x: p2.x, health: p2.health, state: p2.state, roundsWon: p2.roundsWon, meter: p2.meter },
        projectiles: projectiles.length
      };
    },
    startGame: startGame,
    scene: sceneName
  };

  if (sceneName) {
    applyScene(sceneName);
  }
  requestAnimationFrame(loop);
})();
