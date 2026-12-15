# Quiz ArcadeBit

A classroom quiz game for **BBC micro:bit V2 + Cytron ARCADE:BIT**. One ARCADE:BIT is the **teacher (master)** and runs the quiz. Up to **8 ARCADE:BITs are students (players)** who answer over the micro:bit radio. After the last question everyone sees the class ranking.

| Teacher setup | Question | Student answering | Correct | Class results |
|---|---|---|---|---|
| ![](docs/screens/master-setup.png) | ![](docs/screens/master-question.png) | ![](docs/screens/player-press-a.png) | ![](docs/screens/player-correct.png) | ![](docs/screens/master-results.png) |

> Screen images are rendered from the programs' own drawing code with the quiz colours. On the ARCADE:BIT the lettering uses Arcade's pixel font.

## Features

- **Math or Science.** Math questions are generated at random (+, −, ×, ÷). Science comes from 60 built-in questions, 20 per level.
- **Teacher picks** the subject, level (Easy / Medium / Hard), number of questions (5 / 10 / 15 / 20) and time per question (5 / 10 / 15 s).
- **Four colour answer tiles.** Students move between them with the arrow keys and lock in with **A**.
- **Instant feedback.** After each question the student's screen turns green (Correct +1), red (Wrong, with the right answer shown) or grey (Time's up), along with their score and current place.
- **Class ranking.** The teacher sees a podium plus the rest of the class. Each student sees their own place and the top 3.
- **Teacher controls:** **A** ends the answering time early, and **B** pauses and resumes the quiz.
- **Theme:** white with Cytron blue (#0FA6DD), green for correct and red for wrong. The colours are set in the code.

## Files

```
src/
  master_arcadebit.ts          teacher ARCADE:BIT
  players/
    player1_arcadebit.ts       student 1
    player2_arcadebit.ts       student 2
    ...                        up to player8_arcadebit.ts
docs/
  HOW_TO_USE.md                setup: programming the boards
  USER_GUIDE.md                running a quiz (teacher and students)
  HOW_IT_WORKS.md              radio messages, timing, scoring
  screens/                     screen images
```

The player files are identical except for one line: `const PLAYER = 1` (2, 3 … 8).

## Quick start

1. Open **https://arcade.makecode.com** and start a **New Project**.
2. Click **Extensions** and add **radio**.
3. Open the **JavaScript** tab, delete everything, and paste in `src/master_arcadebit.ts`.
4. **Download** to the micro:bit in the teacher's ARCADE:BIT (choose the micro:bit V2 hardware).
5. Repeat steps 1–4 for each student with `player1_arcadebit.ts`, `player2_arcadebit.ts` and so on.
6. Switch everything on. The teacher's screen shows how many players are connected. Press **A** to start.

Step-by-step setup: [docs/HOW_TO_USE.md](docs/HOW_TO_USE.md). Running a quiz: [docs/USER_GUIDE.md](docs/USER_GUIDE.md). Technical details: [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

## Controls

| Teacher (master) | |
|---|---|
| Setup: UP / DOWN | move between the 4 setting tiles |
| Setup: LEFT / RIGHT | change the selected setting |
| Setup: A | start the quiz |
| During a question: A | end the answering time now |
| During the quiz: B | pause / resume |
| Results: A | back to setup |

| Student (player) | |
|---|---|
| UP / DOWN / LEFT / RIGHT | move between the 4 answer tiles |
| A | lock in the answer (it can't be changed afterwards) |

## Software

| | |
|---|---|
| Editor | MakeCode Arcade, https://arcade.makecode.com (JavaScript) |
| Extension | `radio` |
| Hardware | micro:bit **V2** + Cytron ARCADE:BIT (one per teacher/student) |
| Radio group | 50 (doesn't clash with other projects on other groups) |
