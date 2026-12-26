# royal-art

- `royal-art.cpp` + `encode-royal-art.py` made the medallion rings, the laurel and the ornamental rules that stand in `public/royal337/art/`.
- `royal-scene.cpp`, `royal-sanctum.cpp` + `encode-royal-scene.py` are a stopped study of room skies and a gate picture (ZURIEL 26.12.2026: the pictures come from another art
  direction). They are kept as a record only. None of their pictures is in `public/`, none is a candidate, and nothing in the site reads them.

What the art is made of is decided in one place, `src/lib/royalArtKit2029.js`. Where it is worn is decided in another, `src/lib/royalArtRooms2029.js`, one room at a time after ZURIEL approved that room.
Today no room wears it, and the site looks exactly as it did.

The kits: `royal` is the first and the default; `plain` and `hues` are examples; `essence` is Royal Essence, the art that ZURIEL approved on 26.12.2026 (journal cff63044), with its own files in
`public/royal337/art/essence/`. A connection line names it: `{ room, parts: ["material", "loading"], kit: "essence", approved }`.

A finish and a measure are two things. A room that stands today and is connected takes the finish only: metal, enamel, glass, light and colour. Its sizes, gaps, type, order and the size of its signs stay
as they were approved, and `test/royal-art-kit-337.test.mjs` fails on a rule that would move them. A medallion that a room
already draws by itself (the emblem at the head of a room, the treasury, the line of a gematria) is left exactly as it is: its name stands in the exception of every medallion rule, and the same test keeps the list. A new page and the library take the measures of the family as well. The one place where the form changes
in a connected room is the waiting, empty and error message, because that is what the part `loading` is.

New pictures: [ART-INTAKE.md](ART-INTAKE.md) says what to deliver. `python3 scripts/royal-art/intake-royal-art.py <folder> <kit>` checks a delivery, and `--write` cuts it to size and prints the lines for the kit.
The entrance of the Hall is an approved exception: its originals are listed in `slots.json` under `owned`, and a test keeps them.
