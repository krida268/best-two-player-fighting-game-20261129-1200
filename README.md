# Ember Clash — Duel Dua Pemain

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/krida268/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/krida268/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Referral: `enzt809f`

**Ember Clash** adalah game fighting dua pemain yang lengkap dan orisinal, dimainkan
di satu layar dengan satu keyboard di desktop Chrome — tanpa network request,
tanpa library eksternal. Kira si Rubah Api melawan Bram si Musang Batu di arena
lentera senja: best-of-3, timer 60 detik per ronde, health bar, meter jurus,
blok, lompat, dan jurus proyektil. Suara dibuat dengan WebAudio synthesized.

## Cara main

Buka `game/index.html` di desktop Chrome (atau sajikan `game/` lewat server
statis apa pun), klik arena atau tekan Enter, lalu bertarung:

| | P1 — Kira | P2 — Bram |
|---|---|---|
| Gerak | A / D | Panah Kiri / Kanan |
| Lompat | W | Panah Atas |
| Blok | S (tahan) | Panah Bawah (tahan) |
| Jab (cepat, jarak dekat) | F | K |
| Tendang (lambat, jarak jauh) | G | L |
| Jurus proyektil (butuh meter 25) | E | I |
| Bisu | M | M |

Menang 2 ronde dulu untuk jadi juara. Isi meter dengan memukul lawan.

## Struktur

- `main.ts` — entrypoint Node 22: menyalin `game/` + `screenshots/` ke `/output`
  dan menulis `dossier.json` dengan `buildDossier` dari `vendor/makefun-game.ts`.
- `game/index.html` — halaman game (canvas 960×540).
- `game/src/fighters.js` — definisi petarung dan jurus.
- `game/src/input.js` — pembacaan keyboard dua pemain.
- `game/src/combat.js` — gerakan, hit, blok, damage, dan ronde.
- `game/src/audio.js` — efek suara WebAudio synthesized.
- `game/src/render.js` — gambar arena, petarung, HUD, dan menu.
- `game/src/main.js` — loop utama dan mesin status game.
- `screenshots/` — render asli game di browser.

Lisensi: MIT.
