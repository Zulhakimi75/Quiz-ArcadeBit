# How It Works

## Overview

```
                ┌──────────────────────┐
                │  TEACHER (master)    │   creates questions, runs the timer,
                │  ARCADE:BIT          │   scores answers, ranks the class
                └──────────┬───────────┘
          radio group 50   │  broadcast every 400 ms
     ┌─────────────┬───────┴──────┬──────────────┐
┌────┴────┐   ┌────┴────┐    ┌────┴────┐    ┌────┴────┐
│ PLAYER 1│   │ PLAYER 2│    │ PLAYER 3│ …  │ PLAYER 8│   show question, send answer,
└─────────┘   └─────────┘    └─────────┘    └─────────┘   show result and rank
```

- The **master is in charge** of everything: questions, timing, scoring and ranking. Players only display what the master sends and report their own answer.
- The master **repeats its current state every 400 ms**, so a player that misses a radio packet catches up on the next one.
- A player **keeps re-sending its answer every 300 ms** until the master confirms it received it (the "lock" message).

## Radio messages

A micro:bit radio string can carry at most **19 characters**, so messages are short codes.

### Master → players

| Message | Example | Meaning |
|---|---|---|
| `W:` | `W:` | in setup; players reset and wait |
| `Q<n>/<total>:<sum>` | `Q3/10:12x7` | math question 3 of 10 |
| `S<n>/<total>:<id>` | `S3/10:27` | science question 3 of 10, bank entry 27 |
| `O<n>:<a,b,c,d>` | `O3:84,82,74,94` | the 4 math answers (tile order) |
| `O<n>:<perm>` | `O3:2,0,3,1` | science: which bank answer goes in each tile |
| `R<n>:<tile>` | `R3:1` | reveal: tile 1 is correct |
| `E:<total>` | `E:10` | quiz finished |
| `P:` | `P:` | paused |
| value `t` | `305` | question 3, 5 s left (`n*100 + seconds`) |
| value `lock` | `3005` | question 3; players 1 and 3 answered (bit mask) |
| value `sc` | `2004` | player 2 has 4 points (`player*1000 + score`) |
| value `pl` | `7` | players 1, 2 and 3 are in this quiz (bit mask) |

### Players → master

| Message | Example | Meaning |
|---|---|---|
| value `hi` | `2` | player 2 is switched on (sent every second) |
| value `ans` | `2031` | player 2, question 3, tile 1 (`player*1000 + n*10 + tile`) |

## Why science questions are stored on every board

A science question such as *"Which organelle releases energy in a cell?"* is far longer than 19 characters. So the 60-question bank is written into **every** program, and the master only sends the question number and the order of the answers. The player looks up the text in its own copy.

## Scoring and ranking

- 1 point per correct answer. Only the first answer a player locks in counts.
- A question ends when every player in the quiz has answered, when the time runs out, or when the teacher presses **A**.
- Ranking: players are sorted by score. Equal scores share a place (for example two players on 1st).

## Pause

While paused, the master stops its timer (remembering the milliseconds left), ignores answers and broadcasts `P:`. On resume, the deadline is set to *now + time left*.

## Screen

- 160 × 120 pixels. The text uses Arcade's `font8` and `font5` (6 px per character) and a double-size font for short math questions.
- The palette is set in code with `image.setPalette(...)`: white, Cytron blue #0FA6DD, light blue, green #2EB851 (correct), red #E5383B (wrong), and the tile colours purple, amber and magenta.
- Answer tiles sit in a 2 × 2 grid: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right.
