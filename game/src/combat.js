// combat.js — aturan pertarungan: gerakan, serangan, blok, damage, dan ronde.
// Dipakai main.js setiap frame; tidak menggambar apa pun ke layar.
(function () {
  'use strict';

  var F = window.EmberFighters;
  var GRAVITY = 0.8;
  var FLOOR_Y = 470; // garis lantai arena dalam piksel canvas
  var ARENA_LEFT = 40;
  var ARENA_RIGHT = 920;
  var ROUND_TIME_SECONDS = 60;
  var ROUNDS_TO_WIN = 2;
  var SPECIAL_METER_COST = 25;

  // Proyektil jurus api/batu yang melayang melintasi arena.
  function createProjectile(owner, x, y, direction) {
    return {
      owner: owner,
      x: x,
      y: y,
      vx: 9 * direction,
      radius: 14,
      damage: F.MOVES.special.damage,
      alive: true
    };
  }

  // Satu petarung memulai jurus; mengembalikan proyektil bila jurus special.
  function startMove(fighter, moveKey, opponent) {
    var move = F.MOVES[moveKey];
    if (!move) return null;
    if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'ko') return null;
    if (moveKey === 'special' && fighter.meter < SPECIAL_METER_COST) return null;
    if (moveKey === 'special') fighter.meter -= SPECIAL_METER_COST;
    fighter.state = 'attack';
    fighter.stateFrame = 0;
    fighter.currentMove = moveKey;
    fighter.moveFrame = 0;
    fighter.hasHitThisSwing = false;
    fighter.vx = 0;
    if (moveKey === 'special') {
      var dir = fighter.facingRight ? 1 : -1;
      return createProjectile(
        fighter,
        fighter.x + dir * (fighter.def.width / 2 + 18),
        FLOOR_Y - fighter.def.height * 0.6,
        dir
      );
    }
    return null;
  }

  // Fase aktif sebuah pukulan/tendangan: cek apakah mengenai lawan.
  function resolveMeleeHit(attacker, defender, onHit) {
    if (attacker.state !== 'attack' || attacker.hasHitThisSwing) return;
    if (!attacker.currentMove || attacker.currentMove === 'special') return;
    var move = F.MOVES[attacker.currentMove];
    var frame = attacker.moveFrame;
    if (frame < move.startupFrames || frame >= move.startupFrames + move.activeFrames) return;
    if (!F.isFacingOpponent(attacker, defender)) return;
    if (F.gapBetween(attacker, defender) > move.range) return;
    attacker.hasHitThisSwing = true;
    applyDamage(attacker, defender, move, onHit);
  }

  // Damage masuk: blok mengurangi jadi 1 dan tanpa knockback besar.
  function applyDamage(attacker, defender, move, onHit) {
    var blocked = defender.blocking && defender.state !== 'hit' && defender.state !== 'ko';
    var damage = blocked ? 1 : move.damage;
    defender.health = Math.max(0, defender.health - damage);
    attacker.meter = Math.min(100, attacker.meter + move.meterGain);
    if (!blocked) {
      defender.state = 'hit';
      defender.stateFrame = 0;
      var dir = defender.x > attacker.x ? 1 : -1;
      defender.vx = move.knockback * dir / 10;
      defender.x += move.knockback * dir / 10;
    }
    if (onHit) onHit(attacker, defender, damage, blocked);
    if (defender.health <= 0) {
      defender.state = 'ko';
      defender.stateFrame = 0;
    }
  }

  // Gerak horizontal + gravitasi + batas arena untuk satu petarung.
  function stepPhysics(fighter, dirInput, opponent) {
    if (fighter.state === 'ko') return;
    if (fighter.state === 'attack' || fighter.state === 'hit') {
      fighter.vx *= 0.8;
    } else if (dirInput !== 0) {
      fighter.vx = dirInput * fighter.def.walkSpeed;
      fighter.state = fighter.onGround ? 'walk' : 'jump';
    } else if (fighter.onGround) {
      fighter.vx = 0;
      if (fighter.state === 'walk' || fighter.state === 'idle') fighter.state = 'idle';
    }
    fighter.x += fighter.vx;
    // Petarung tidak boleh saling tembus: dorong keluar dari badan lawan.
    var minGap = (fighter.def.width + opponent.def.width) / 2 + 4;
    if (Math.abs(fighter.x - opponent.x) < minGap) {
      fighter.x = opponent.x + (fighter.x < opponent.x ? -minGap : minGap);
    }
    fighter.x = Math.max(ARENA_LEFT + fighter.def.width / 2,
      Math.min(ARENA_RIGHT - fighter.def.width / 2, fighter.x));
    // Lompat dan jatuh.
    if (!fighter.onGround) {
      fighter.vy += GRAVITY;
      fighter.y += fighter.vy;
      if (fighter.y >= 0) {
        fighter.y = 0;
        fighter.vy = 0;
        fighter.onGround = true;
        if (fighter.state === 'jump') fighter.state = 'idle';
      }
    }
    fighter.stateFrame += 1;
    if (fighter.state === 'attack' && fighter.currentMove) {
      fighter.moveFrame += 1;
      var move = F.MOVES[fighter.currentMove];
      if (fighter.moveFrame >= move.startupFrames + move.activeFrames + move.recoverFrames) {
        fighter.state = 'idle';
        fighter.currentMove = null;
        fighter.moveFrame = 0;
      }
    }
    if (fighter.state === 'hit' && fighter.stateFrame > 12) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  }

  function tryJump(fighter) {
    if (fighter.onGround && fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'ko') {
      fighter.vy = -fighter.def.jumpSpeed;
      fighter.y += fighter.vy;
      fighter.onGround = false;
      fighter.state = 'jump';
    }
  }

  // Status ronde: 'fighting' | 'roundOver' | 'matchOver'.
  function createMatch() {
    return {
      round: 1,
      timerFrames: ROUND_TIME_SECONDS * 60,
      phase: 'intro', // intro | fighting | roundOver | matchOver
      phaseFrame: 0,
      winner: null, // petarung pemenang ronde
      matchWinner: null,
      message: ''
    };
  }

  // Tentukan pemenang ronde dari HP saat timer habis atau ada yang KO.
  function decideRoundWinner(a, b) {
    if (a.health <= 0 && b.health <= 0) return null; // seri: ronde diulang
    if (a.health <= 0) return b;
    if (b.health <= 0) return a;
    return a.health > b.health ? a : b;
  }

  window.EmberCombat = {
    GRAVITY: GRAVITY,
    FLOOR_Y: FLOOR_Y,
    ARENA_LEFT: ARENA_LEFT,
    ARENA_RIGHT: ARENA_RIGHT,
    ROUND_TIME_SECONDS: ROUND_TIME_SECONDS,
    ROUNDS_TO_WIN: ROUNDS_TO_WIN,
    SPECIAL_METER_COST: SPECIAL_METER_COST,
    createProjectile: createProjectile,
    startMove: startMove,
    resolveMeleeHit: resolveMeleeHit,
    applyDamage: applyDamage,
    stepPhysics: stepPhysics,
    tryJump: tryJump,
    createMatch: createMatch,
    decideRoundWinner: decideRoundWinner
  };
})();
