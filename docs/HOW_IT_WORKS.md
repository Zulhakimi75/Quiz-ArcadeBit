# How It Works

## Overview

```
                ┌──────────────────────┐
                │  TEACHER (master)    │   picks questions, runs the timer,
                │  ARCADE:BIT          │   scores answers, ranks the class, saves results
                └──────────┬───────────┘
          radio group 50   │  broadcast every 300 ms
     ┌─────────────┬───────┴──────┬──────────────┐
┌────┴────┐   ┌────┴────┐    ┌────┴────┐    ┌────┴────┐
│ PLAYER 1│   │ PLAYER 2│    │ PLAYER 3│ …  │ PLAYER 8│   show question, send answer,
└─────────┘   └─────────┘    └─────────┘    └─────────┘   show result and place
```

- The **master is in charge** of everything: questions, timing, scoring, ranking and saving. Players display what the master sends and report their own answer and nickname.
- The master **repeats its current state every 300 ms**, so a player that misses a radio packet catches up on the next one.
- A player **re-sends its answer every 250 ms** until the master confirms it received it (the `lock` message).
- Player **heartbeats** are sent at random intervals of 0.8–1.2 s, so all the students don't transmit at the same moment.
- The radio uses **maximum transmit power**. Typical traffic is about 25 packets per second.

## Radio messages

A micro:bit radio string can carry at most **19 characters**, so messages are short codes.

### Master → players

| Message | Example | Meaning |
|---|---|---|
| `W:` | `W:` | in setup; players reset and wait |
| `Q<n>/<total>:<subject>,<id>` | `Q3/10:1,47` | question 3 of 10: Physics (1), bank entry 47 |
| `O<n>:<order>` | `O3:2,0,3,1` | which bank answer goes in each tile (0 = correct) |
| `R<n>:<tile>` | `R3:1` | reveal: tile 1 is correct |
| `E:<total>` | `E:10` | quiz finished |
| `P:` | `P:` | paused |
| `N<p>:<names>` | `N3:AMIRABENNY` | nicknames of players 3 and 4 (5 letters each) |
| value `t` | `305` | question 3, 5 s left (`n*100 + seconds`) |
| value `lock` | `3005` | question 3; players 1 and 3 have answered (bit mask) |
| value `s<p>` | `s2` = `42174` | player 2: score 4217, streak 4 (`score*10 + streak`) |
| value `pl` | | players in the quiz + boards still on × 256 + team mode × 65536 |

### Players → master

| Message | Example | Meaning |
|---|---|---|
| `H<p>:<name>` | `H2:AMIRA` | player 2 is switched on, nickname AMIRA (heartbeat) |
| value `ans` | `2031` | player 2, question 3, tile 1 (`player*1000 + n*10 + tile`) |

## Why the questions are stored on every board

Questions are much longer than 19 characters, so all **480 questions** are written into **every** program. The master only sends the subject, the question number in the bank and the answer order. Each player looks up the text in its own copy.

The **explanations** are only needed on the teacher's screen, so they're only in `master_teacher.ts`. That makes the student files about a third smaller.

## Scoring

- **Speed points:** `500 + 500 × (time left / time limit)`, so 1000 for an instant answer and 500 at the last moment. Time is measured when the master receives the answer.
- **Streak bonus:** from the 3rd correct answer in a row, `+100 × (streak − 2)`, up to +500.
- Wrong or no answer: 0 points, and the streak resets.
- **Ranking:** by total points. Equal scores share a place.
- **Teams:** each team's score is the **average** of its members' scores, so a team of 3 isn't beaten just for being bigger than a team of 2.

## Timing

| Phase | Length |
|---|---|
| Question | 10, 20 or 30 s (or until everyone still connected has answered, or the teacher presses A) |
| Reveal + explanation | 5 s |
| Leaderboard | 3 s (skipped after the last question) |

A board is treated as switched off if the master hasn't heard from it for **4 s**. The question then stops waiting for it.

**Pause:** the master stops its timer and remembers how many milliseconds were left. It ignores answers and broadcasts `P:`. On resume, the deadline is set to *now + time left*.

## Saved data

MakeCode Arcade's built-in `settings` storage keeps data in the micro:bit's flash memory, so it survives power-off.

| Board | Key | Holds |
|---|---|---|
| Teacher | `q_subject`, `q_level`, `q_count`, `q_time`, `q_mode` | last setup choices |
| Teacher | `q_hn` | number of quizzes saved so far |
| Teacher | `q_h0` … `q_h4` | the last 5 quizzes (oldest is overwritten) |
| Student | `q_name` | nickname |

Each saved quiz is one line, with players listed best first:

```
6;1;1;10;0;ZULHA,12839,10;BENNY,6523,7;AMIRA,4758,5
│ │ │ │  │ └ name,points,correct ...
│ │ │ │  └ mode (0 solo, 1 teams)
│ │ │ └ questions
│ │ └ level (0 easy, 1 medium, 2 hard)
│ └ subject (0 math, 1 physics, 2 chemistry, 3 biology)
└ quiz number
```

## Screen

- 160 × 120 pixels. Text uses Arcade's `font8` and `font5` (6 px per character) and a double-size font for headings.
- Text for each question is laid out **once** when it arrives, not on every frame.
- The palette is set in code with `image.setPalette(...)`:
  - white background, Cytron blue **#0FA6DD**, light blue
  - green **#2EB851** for correct, red **#E5383B** for wrong
  - tile colours purple, amber and magenta
- Answer tiles sit in a 2 × 2 grid: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right.

## Testing

Each version was checked in a simulator that runs the real teacher and student programs together, with **15% of radio packets dropped at random**. The checks cover:
- full quizzes in all four subjects, in Solo and Teams mode
- pause and resume
- a board switched off mid-quiz
- remembered settings and saved results after a reboot
- every one of the 480 questions and answers fitting on the screen

It has not yet been tested in a classroom with real boards.
