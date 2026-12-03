# Sink or Spell

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/davidfrancis-bit/makefun-word-game-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/davidfrancis-bit/makefun-word-game-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game: letters fall one by one into a 7×6 well. Pick a column
to drop each letter. Spell a real word of 3 or more letters in a row or a
column and it clears, the letters above fall, and chains multiply the score.
Fill the well and the game is over.

Scoring: a word scores `length² × 10 × chain` (3 letters 90, 4 letters 160,
5 letters 250, 6 letters 360; the second chain in a row doubles, and so on).
One free letter swap per letter (S key or button), a preview of the next two
letters, and a locally saved best score.

Controls: ←/→ move, ↓/Space drop, S swap, P pause, or click a column to drop
there. The title screen explains the rules; the end screen shows the score,
words cleared and the words found.

Play it: serve `game/` with any static HTTP server and open
`game/index.html` in desktop Chrome — no install, no network.

```sh
cd game && python3 -m http.server 8932
```

`main.ts` (Node 22, standard library only) builds the entry dossier from the
game and its screenshots.

Entry: https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01
