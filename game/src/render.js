// render.js — menggambar arena, kedua petarung, HUD, dan layar menu/akhir.
// Semua gambar digambar langsung di canvas; tidak ada aset gambar eksternal.
(function () {
  'use strict';

  var C = window.EmberCombat;
  var W = 960;
  var H = 540;

  // Percikan benturan: daftar partikel hidup yang digambar lalu dibuang.
  var sparks = [];

  function addSparks(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      sparks.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.7) * 8,
        life: 14 + Math.floor(Math.random() * 10),
        color: color,
        size: 3 + Math.random() * 4
      });
    }
  }

  function drawBackground(ctx) {
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b2a4a');
    sky.addColorStop(0.6, '#3a2b52');
    sky.addColorStop(1, '#5c2e3e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // Bulan dan siluet bukit.
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(800, 90, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241d33';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.quadraticCurveTo(200, 300, 420, 370);
    ctx.quadraticCurveTo(650, 430, 960, 340);
    ctx.lineTo(960, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    // Lentera gantung di tepi arena.
    drawLantern(ctx, 90, 150, '#ffc53d');
    drawLantern(ctx, 870, 150, '#7fe0c3');
    // Lantai arena: papan kayu dengan garis batas.
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(0, C.FLOOR_Y, W, H - C.FLOOR_Y);
    ctx.fillStyle = '#7d5a38';
    for (var x = 0; x < W; x += 80) {
      ctx.fillRect(x, C.FLOOR_Y, 3, H - C.FLOOR_Y);
    }
    ctx.fillStyle = '#ffc53d';
    ctx.fillRect(0, C.FLOOR_Y - 4, W, 4);
  }

  function drawLantern(ctx, x, y, glow) {
    ctx.strokeStyle = '#3a2b22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 40);
    ctx.lineTo(x, y - 8);
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(x, y, 14, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 6, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Satu petarung: tubuh, telinga/ekor khas, dan pose sesuai state.
  function drawFighter(ctx, f, time) {
    var def = f.def;
    var feetY = C.FLOOR_Y - f.y;
    var cx = f.x;
    var topY = feetY - def.height;
    var dir = f.facingRight ? 1 : -1;
    var bob = f.state === 'idle' ? Math.sin(time / 300 + (f.def.id === 'kira' ? 0 : 2)) * 2 : 0;

    ctx.save();
    ctx.translate(cx, topY + bob);
    if (f.state === 'ko') {
      ctx.rotate(dir * Math.PI / 2 * 0.9);
      ctx.translate(0, def.height / 2);
    }
    // Ekor.
    ctx.fillStyle = def.darkColor;
    ctx.beginPath();
    ctx.ellipse(-dir * 26, def.height - 34, 20, 10, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.ellipse(-dir * 38, def.height - 30, 8, 6, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Kaki.
    ctx.fillStyle = def.darkColor;
    var legSwing = f.state === 'walk' ? Math.sin(time / 90) * 8 : 0;
    ctx.fillRect(-14 + legSwing, def.height - 22, 12, 22);
    ctx.fillRect(2 - legSwing, def.height - 22, 12, 22);
    // Badan.
    ctx.fillStyle = def.bodyColor;
    ctx.beginPath();
    ctx.roundRect(-def.width / 2, 30, def.width, def.height - 52, 12);
    ctx.fill();
    // Sabuk.
    ctx.fillStyle = def.accentColor;
    ctx.fillRect(-def.width / 2, def.height - 34, def.width, 7);
    // Lengan: pose berubah saat menyerang atau blok.
    drawArm(ctx, f, dir, true);
    drawArm(ctx, f, dir, false);
    // Kepala + telinga khas tiap karakter.
    ctx.fillStyle = def.bodyColor;
    ctx.beginPath();
    ctx.arc(0, 16, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.darkColor;
    if (def.id === 'kira') {
      // Telinga rubah runcing.
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.lineTo(-12, -16);
      ctx.lineTo(-2, 2);
      ctx.closePath();
      ctx.moveTo(18, 4);
      ctx.lineTo(12, -16);
      ctx.lineTo(2, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Telinga musang bulat + garis putih khas di kepala.
      ctx.beginPath();
      ctx.arc(-14, -2, 8, 0, Math.PI * 2);
      ctx.arc(14, -2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(-4, -4, 8, 22);
    }
    // Mata: menatap ke arah lawan.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(dir * 6, 14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(dir * 8, 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Blok: perisai setengah lingkaran di depan.
    if (f.blocking && f.state !== 'ko') {
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(dir * (def.width / 2 + 6), def.height / 2, 26, -Math.PI / 2, Math.PI / 2, dir < 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArm(ctx, f, dir, front) {
    var def = f.def;
    var reaching = f.state === 'attack' && f.currentMove !== 'special';
    var extended = reaching ? (f.currentMove === 'kick' ? 52 : 38) : 14;
    var armY = front ? 52 : 44;
    var armX = dir * (def.width / 2 - 6);
    ctx.strokeStyle = def.bodyColor;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(armX, armY);
    if (f.currentMove === 'kick' && front) {
      // Tendangan: kaki depan terulur diagonal ke atas, terlihat jelas.
      ctx.moveTo(dir * 8, def.height - 28);
      ctx.lineTo(dir * (extended + 8), def.height - 48);
      ctx.stroke();
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(dir * (extended + 8), def.height - 48, 8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.lineTo(armX + dir * extended, armY + (reaching ? -4 : 12));
    ctx.stroke();
    if (reaching) {
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(armX + dir * extended, armY - 4, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawProjectile(ctx, p) {
    ctx.fillStyle = p.owner.def.id === 'kira' ? '#ff9a3d' : '#7fe0c3';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x - 3, p.y - 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // HUD: health bar, meter, timer, ronde, dan nama petarung.
  function drawHud(ctx, p1, p2, match) {
    drawHealthBar(ctx, 40, 24, 380, p1, false);
    drawHealthBar(ctx, 540, 24, 380, p2, true);
    // Timer di tengah.
    ctx.fillStyle = '#14101e';
    ctx.beginPath();
    ctx.arc(W / 2, 44, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffc53d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var seconds = Math.max(0, Math.ceil(match.timerFrames / 60));
    ctx.fillText(String(seconds), W / 2, 45);
    // Pip ronde yang sudah dimenangi (di bawah meter, agar tak menutupi nama).
    drawRoundPips(ctx, 40, 90, p1);
    drawRoundPips(ctx, 920, 90, p2);
    // Label ronde.
    ctx.fillStyle = '#e8dcc8';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('RONDE ' + match.round, W / 2, 96);
  }

  function drawHealthBar(ctx, x, y, w, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, 26);
    var ratio = Math.max(0, f.health / f.def.maxHealth);
    var grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ff5340');
    grad.addColorStop(0.55, '#ffc53d');
    grad.addColorStop(1, '#7fe07f');
    ctx.fillStyle = '#3a0d0d';
    ctx.fillRect(x, y, w, 20);
    ctx.fillStyle = grad;
    if (flip) {
      ctx.fillRect(x + w * (1 - ratio), y, w * ratio, 20);
    } else {
      ctx.fillRect(x, y, w * ratio, 20);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(f.def.name + '  ·  ' + f.def.title, flip ? x + w : x, y + 26);
    // Meter jurus di bawah nama.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y + 46, w, 8);
    ctx.fillStyle = f.def.accentColor;
    ctx.fillRect(x, y + 46, w * (f.meter / 100), 8);
  }

  function drawRoundPips(ctx, x, y, f) {
    for (var i = 0; i < 2; i++) {
      ctx.fillStyle = i < f.roundsWon ? '#ffc53d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBanner(ctx, text, subtext) {
    ctx.fillStyle = 'rgba(10,8,18,0.55)';
    ctx.fillRect(0, 190, W, 130);
    ctx.fillStyle = '#ffc53d';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, 240);
    if (subtext) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(subtext, W / 2, 292);
    }
  }

  function drawControlsHint(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'P1 Kira — WASD gerak · F jab · G tendang · E jurus api      |      P2 Bram — Panah gerak · K jab · L tendang · I jurus batu      |      M bisu',
      W / 2, H - 17
    );
  }

  function drawMenu(ctx) {
    ctx.fillStyle = 'rgba(10,8,18,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffc53d';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER CLASH', W / 2, 130);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Duel dua pemain di arena lentera senja', W / 2, 172);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('Kira si Rubah Api  vs  Bram si Musang Batu  —  best of 3, 60 detik per ronde', W / 2, 210);
    ctx.fillStyle = '#7fe0c3';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Klik atau tekan Enter untuk mulai', W / 2, 300);
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '15px sans-serif';
    ctx.fillText('P1: WASD gerak · F jab · G tendang · E jurus api', W / 2, 350);
    ctx.fillText('P2: tombol panah gerak · K jab · L tendang · I jurus batu', W / 2, 376);
    ctx.fillText('Blok: tahan S (P1) / Panah Bawah (P2) · Isi meter dengan memukul, lalu lepaskan jurus', W / 2, 402);
  }

  function drawSparks(ctx, frozen) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      if (!frozen) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.4;
        s.life -= 1;
      }
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, s.life / 10);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      ctx.globalAlpha = 1;
    }
  }

  window.EmberRender = {
    W: W,
    H: H,
    drawBackground: drawBackground,
    drawFighter: drawFighter,
    drawProjectile: drawProjectile,
    drawHud: drawHud,
    drawBanner: drawBanner,
    drawControlsHint: drawControlsHint,
    drawMenu: drawMenu,
    drawSparks: drawSparks,
    addSparks: addSparks
  };
})();
