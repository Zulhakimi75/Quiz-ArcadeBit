# Quiz ArcadeBit

A Kahoot-style classroom quiz for **BBC micro:bit V2 + Cytron ARCADE:BIT**. One ARCADE:BIT is the **teacher (master)** and runs the quiz. Up to **8 ARCADE:BITs are students (players)**, who answer over the micro:bit radio. Questions follow the **KSSM Form 5** Mathematics, Physics, Chemistry and Biology textbooks.

## Source code

| Board | Program (copy into MakeCode Arcade, JavaScript tab) |
|---|---|
| Teacher | [**code/master_teacher.ts**](code/master_teacher.ts) |
| Student 1 | [**code/player1_student.ts**](code/player1_student.ts) |
| Student 2 | [**code/player2_student.ts**](code/player2_student.ts) |
| Students 3–8 | [code/more-players/](code/more-players/) |

> **Updating from an older version?** Re-flash **every** board, teacher and students. The question lists changed, and a board on an old version would show the wrong questions.

| Teacher setup | Question | Student answering | Correct | Leaderboard | Results |
|---|---|---|---|---|---|
| ![](docs/screens/master-setup.png) | ![](docs/screens/master-question.png) | ![](docs/screens/player-answering.png) | ![](docs/screens/player-streak.png) | ![](docs/screens/master-board.png) | ![](docs/screens/master-results.png) |

> Screen images are captured from the programs' own drawing code, with the quiz colours, at 4× size. On the ARCADE:BIT the lettering is Arcade's pixel font.

## Features

**Questions**
- **4 subjects:** Math, Physics, Chemistry and Biology, each with **120 questions** (40 Easy, 40 Medium, 40 Hard). That's 480 in total, all listed in [docs/QUESTIONS.md](docs/QUESTIONS.md).
- **One-line explanations** on the teacher's screen after every question, for example *"V = IR, so 12 / 4 = 3 A"*.
- Each quiz picks a **random set** of questions and **shuffles the answers**.

**Game**
- **Speed points:** a correct answer scores **1000** if answered instantly, down to **500** at the last second.
- **Streaks:** from 3 correct in a row, each answer gives a bonus of +100, rising to a maximum of +500.
- **Leaderboard** between questions, a **podium** at the end, and every student sees their own place.
- **Sounds:** a countdown tick, lock-in, correct, wrong, and a fanfare at the end.
- **Team mode:** odd player numbers are Team A and even numbers are Team B. Team scores are averages, so uneven teams stay fair.

**Students**
- **5-letter nicknames**, remembered on each board.
- **4 colour answer tiles.** Students move between them with the arrow keys and lock in with **A**.
- After locking in: *"Locked in - waiting for 2"*. After the reveal, the whole screen turns green (Correct) or red (Wrong, with the right answer shown).

**Teacher**
- **Setup:** subject, level, 5/10/15/20 questions, 10/20/30 seconds, and Solo or Teams. Settings are remembered after power-off.
- **A** ends a question early and **B** pauses or resumes the quiz.
- **Review** each question after the quiz: how many chose each answer, plus the explanation.
- **Saved results:** the last 5 quizzes, with every student's name, points and number correct, kept after power-off.
- **Switched-off boards are skipped:** the quiz doesn't wait for a student whose board has died.

## Files

```
code/
  master_teacher.ts            teacher ARCADE:BIT
  player1_student.ts           student 1
  player2_student.ts           student 2
  more-players/                player3_student.ts ... player8_student.ts
docs/
  HOW_TO_USE.md                setup: programming the boards, editing questions
  USER_GUIDE.md                running a quiz (teacher and students)
  HOW_IT_WORKS.md              radio messages, scoring, storage
  QUESTIONS.md                 all 480 questions with answers and explanations
  screens/                     screen images
```

The student files are identical except for one line: `const PLAYER = 1` (2, 3 … 8).

## Quick start

1. Open **https://arcade.makecode.com** and start a **New Project**.
2. Click **Extensions** and add **radio**.
3. Open the **JavaScript** tab, delete everything, and paste in `code/master_teacher.ts`.
4. **Download** to the micro:bit in the teacher's ARCADE:BIT (choose the micro:bit V2 hardware).
5. Repeat steps 1–4 for each student with `player1_student.ts`, `player2_student.ts` and so on.
6. Each student enters a 5-letter nickname and presses **A**. The teacher's screen shows how many players are connected. Press **A** to start.

Step-by-step setup: [docs/HOW_TO_USE.md](docs/HOW_TO_USE.md). Running a quiz: [docs/USER_GUIDE.md](docs/USER_GUIDE.md). Technical details: [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

## Controls

| Teacher (master) | |
|---|---|
| Setup: UP / DOWN | move between the setting tiles |
| Setup: LEFT / RIGHT | change the selected setting |
| Setup: A | start the quiz |
| Setup: B | saved results (LEFT/RIGHT for older ones, B back) |
| During the quiz: A | end the question now / skip the wait |
| During the quiz: B | pause / resume |
| Results: A | new quiz |
| Results: B | review each question (arrows to move, A for the explanation, B back) |

| Student (player) | |
|---|---|
| Name screen: UP / DOWN | change a letter |
| Name screen: LEFT / RIGHT | move between letters |
| Name screen: A | done (on the waiting screen, B changes the name) |
| Question: arrows | move between the 4 answer tiles |
| Question: A | lock in the answer (it can't be changed afterwards) |

## Software

| | |
|---|---|
| Editor | MakeCode Arcade, https://arcade.makecode.com (JavaScript) |
| Extension | `radio` (colours, sounds and storage are built in) |
| Hardware | micro:bit **V2** + Cytron ARCADE:BIT (one per teacher/student) |
| Radio group | 50 (doesn't clash with other projects on other groups) |
