# Penjaga Lentera Terakhir

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/SamuraiCodeX/makefun-lantern-wardens/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/SamuraiCodeX/makefun-lantern-wardens/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Kabut menelan desa, dan tiga warden menjaga lentera terakhir yang masih
menyala. **Penjaga Lentera Terakhir** adalah game taktik bergiliran di atas
grid: posisikan regumu, manfaatkan medan, dan kalahkan semua bayangan dalam
3 peta sebelum cahaya padam. Entry untuk bounty make.fun
[“Make the best turn-based tactics game”](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

## Cara main

- **Pilih unit** (klik atau Tab): unit yang aktif berbingkai emas dan tampil
  di urutan giliran sebelah kanan.
- **Bergerak** (klik petak biru): tiap unit bergerak sekali per giliran, sejauh
  angka geraknya. Air dan reruntuhan tidak bisa dilewati.
- **Menyerang** (klik musuh berbingkai merah): arahkan kursor ke musuh untuk
  melihat pratinjau — kisaran damage, akurasi, dan peluang kritis — sebelum
  menyerang. Serangan yang meleset dijelaskan alasannya di catatan.
- **Kemampuan** (tombol atau `1`): tiap warden punya satu kemampuan dengan
  cooldown — Bara mengangkat Dinding Perisai (+3 DEF), Kirana menembakkan
  Panah Tembus (jarak 4, abaikan DEF), Senja meledakkan Ledakan Lentera
  (5 damage ke semua musuh di sekitar satu petak).
- **Akhiri giliran** (tombol atau Enter): setelah semua unit beraksi, bayangan
  bergerak sendiri.
- **Menang**: kalahkan semua bayangan di peta. **Kalah**: semua warden gugur.

## Medan itu penting

| Medan | Efek |
| --- | --- |
| Hutan | +1 pertahanan bagi yang berdiri di dalamnya, dan −15% akurasi penyerang |
| Dataran tinggi | +1 damage dan +10% akurasi saat menyerang dari sini |
| Air | Tidak bisa dilewati (panah tetap melayang di atasnya) |
| Reruntuhan | Menghalangi jalan dan pandangan — panah tidak bisa menembusnya |

## Regu dan musuh

| Unit | Peran | HP | Gerak | Jangkauan | Damage |
| --- | --- | --- | --- | --- | --- |
| Bara — Vanguard | Perisai garis depan | 26 | 3 | 1 | 6–8 |
| Kirana — Archer | Penembak jarak jauh | 15 | 4 | 3 | 5–7 |
| Senja — Mystic | Sihir area | 13 | 3 | 2 | 4–6 |
| Bayang — Chaser | Mengejar lentera terdekat | 11 | 3 | 1 | 4–5 |
| Penyembur — Ranged | Meludah kabut dari jauh | 9 | 2 | 3 | 3–5 |
| Golem Bayang — Tank | Lambat, memukul keras | 22 | 2 | 1 | 6–8 |

Urutan giliran dihitung dari inisiatif tiap unit dan tampil di panel kanan.
Tiap peta makin sulit: lebih banyak musuh, medan makin rapat, dan Golem
Bayang muncul mulai peta 2.

## Mainkan

```sh
node serve.ts
# buka http://localhost:8080
```

Tanpa build step, tanpa network: `game/` adalah file statis biasa. Screenshot
adegan gamenya: `http://localhost:8080/?shot=cover|battle|ability|victory`.
Suara dibuat dengan WebAudio (tanpa file eksternal).

## Serahkan

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) menyalin `game/` dan `screenshots/`
ke folder output dan menulis `dossier.json` dengan `buildDossier` dari kit.

## Tata letak

- `game/index.html` — halaman; `game/styles.css` — tampilan halaman
- `game/src/config.js` — ukuran, warna, dan angka aturan
- `game/src/random.js` — angka acak ber-seed (mulberry32)
- `game/src/grid.js` — koordinat, jarak, garis pandang, BFS
- `game/src/terrain.js` — peta medan dan efeknya
- `game/src/units.js` — kelas warden dan jenis musuh
- `game/src/levels.js` — tiga peta kampanye
- `game/src/combat.js` — akurasi, damage, dan penyelesaian serangan
- `game/src/ai.js` — otak musuh: kejar, dekati, serang yang terlemah
- `game/src/state.js` — mesin giliran, seleksi, kemampuan, menang/kalah
- `game/src/render.js` — semua gambar di canvas: papan, unit, panel, layar
- `game/src/audio.js` — bunyi WebAudio
- `game/src/shots.js` — empat adegan screenshot deterministik
- `game/src/main.js` — input mouse/keyboard, loop, hook `?shot=`
- `main.ts` — program penyerahan; `vendor/makefun-game.ts` — library kit

## Lisensi

MIT — lihat [LICENSE](LICENSE).
