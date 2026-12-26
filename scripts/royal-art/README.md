# royal-art

- `royal-art.cpp` + `encode-royal-art.py` made the medallion rings, the laurel and the ornamental rules that stand in `public/royal337/art/`.
- `royal-scene.cpp`, `royal-sanctum.cpp` + `encode-royal-scene.py` are a stopped study of room skies and a gate picture (ZURIEL 26.12.2026: the pictures come from another art
  direction). They are kept as a record only. None of their pictures is in `public/`, none is a candidate, and nothing in the site reads them.

What the art is made of is decided in one place, `src/lib/royalArtKit2029.js`. Where it is worn is decided in another, `src/lib/royalArtRooms2029.js`, one room at a time after ZURIEL approved that room.
Today no room wears it, and the site looks exactly as it did.

New pictures: [ART-INTAKE.md](ART-INTAKE.md) says what to deliver. `python3 scripts/royal-art/intake-royal-art.py <folder> <kit>` checks a delivery, and `--write` cuts it to size and prints the lines for the kit.
The entrance of the Hall is an approved exception: its originals are listed in `slots.json` under `owned`, and a test keeps them.
