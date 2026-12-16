# How to Use: Setup

This guide gets every ARCADE:BIT programmed and connected. For running a quiz in class, see [USER_GUIDE.md](USER_GUIDE.md).

## What you need

| Qty | Item |
|---|---|
| 1 | micro:bit **V2** + Cytron ARCADE:BIT for the **teacher** |
| 1–8 | micro:bit **V2** + Cytron ARCADE:BIT, one per **student** |
| – | A computer with Chrome or Edge, and a USB cable |
| – | Batteries for each ARCADE:BIT |

> Label each micro:bit (for example **T**, **P1**, **P2** …) so you know which program is on which board.

## Step 1: Program the teacher ARCADE:BIT

1. Go to **https://arcade.makecode.com** → **New Project** → name it `quiz-master`.
2. Click **Extensions** (in the toolbox, or ⚙ → Extensions), search **radio** and add it.
   - If it shows up as *radio-broadcast*, that works too.
   - Nothing else is needed: colours, sounds and saved settings are built into MakeCode Arcade.
3. Click **JavaScript** at the top, select all the code and delete it.
4. Open [`code/master_teacher.ts`](../code/master_teacher.ts), copy **everything**, and paste it in.
5. Plug in the teacher's micro:bit → **Download** → choose the **micro:bit V2** hardware.
   - If micro:bit V2 isn't listed, open settings, turn on **Experimental Hardware**, and download again.
6. Put the micro:bit into the ARCADE:BIT and switch it on. You should see the **Class Quiz** setup screen.

![Teacher setup](screens/master-setup.png)

## Step 2: Program each student ARCADE:BIT

Repeat Step 1 for every student, using a different file each time:

| Student | File |
|---|---|
| 1 | [`code/player1_student.ts`](../code/player1_student.ts) |
| 2 | [`code/player2_student.ts`](../code/player2_student.ts) |
| 3–8 | [`code/more-players/player3_student.ts`](../code/more-players/) … `player8_student.ts` |

> Every student needs a **different** player number. Two boards with the same number would share one score.

## Step 3: Enter nicknames

The first time a student board is switched on, it asks for a **5-letter nickname**.

![Name entry](screens/player-name.png)

| Button | Action |
|---|---|
| UP / DOWN | change the letter (A–Z, 0–9 or a space) |
| LEFT / RIGHT | move to another letter |
| A | done |

The name is saved on the board. Next time, the screen starts with the saved name, so the student just presses **A**. To change it later, press **B** on the waiting screen.

![Waiting](screens/player-waiting.png)

## Step 4: Check the connection

Switch on the teacher and all students. The **PLAYERS** tile on the teacher's screen shows how many are connected.

If a student is missing:
- Check that the student's screen says **You're in!** If it says **Connecting...**, it can't hear the teacher yet.
- Move it closer to the teacher's ARCADE:BIT.
- Check that its file was flashed with a unique player number.

## Changing the questions

All questions are listed in [QUESTIONS.md](QUESTIONS.md). In the code they're in four lists near the top of each file: `MATH`, `PHYSICS`, `CHEMISTRY` and `BIOLOGY`.

- **Teacher file:** each line is
  ```
  "Question?|Correct answer|Wrong 1|Wrong 2|Wrong 3|Explanation",
  ```
- **Student files:** the same, **without** the explanation:
  ```
  "Question?|Correct answer|Wrong 1|Wrong 2|Wrong 3",
  ```
- Each list must have exactly **40 Easy, then 40 Medium, then 40 Hard** questions, in the same order in every file. Students' screens look the questions up by their position.
- Keep questions under about 70 characters, answers under about 20, and explanations under about 70.
- A `~` inside a long answer word marks where it may break across two lines in a tile, for example `Photo~synthesis`. It's shown as a hyphen only when the word breaks.
- After editing, **re-flash the teacher and every student**.

## Changing the radio group

All files use `RADIO_GROUP = 50`. If another class nearby runs the same quiz, change it to another number (for example 51) in the **teacher and all student** files.
