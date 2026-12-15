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
3. Click **JavaScript** at the top, select all the code and delete it.
4. Open `src/master_arcadebit.ts`, copy **everything**, and paste it in.
5. Plug in the teacher's micro:bit → **Download** → choose the **micro:bit V2** hardware.
   - If micro:bit V2 isn't listed, open settings, turn on **Experimental Hardware**, and download again.
6. Put the micro:bit into the ARCADE:BIT and switch it on. You should see the **Class Quiz** setup screen.

## Step 2: Program each student ARCADE:BIT

Repeat Step 1 for every student, using a different file each time:

| Student | File |
|---|---|
| 1 | `src/players/player1_arcadebit.ts` |
| 2 | `src/players/player2_arcadebit.ts` |
| … | … |
| 8 | `src/players/player8_arcadebit.ts` |

When it's switched on, a student's screen turns blue and shows **P1** (or P2 …) with **You're in!**

![Student waiting](screens/player-waiting.png)

> Every student needs a **different** player number. Two boards with the same number would share one score.

## Step 3: Check the connection

Switch on the teacher and all students. The bottom bar on the teacher's screen shows the number of players connected, for example **A  Start   2 players**.

![Teacher setup](screens/master-setup.png)

If a student is missing:
- Check that the student's ARCADE:BIT is switched on and shows **You're in!** If it says **Connecting...**, it can't hear the teacher yet.
- Move it closer to the teacher's ARCADE:BIT.
- Check that its file was flashed with a unique player number.

## Changing the questions

- **Math** questions are generated at random, so there's nothing to edit.
- **Science** questions are in the `SCIENCE` list near the top of every file. Each line is:
  ```
  "Question text?|Correct answer|Wrong 1|Wrong 2|Wrong 3",
  ```
  - Lines 1–20 are Easy, 21–40 are Medium, and 41–60 are Hard. Keep 20 per level.
  - Keep questions under about 70 characters and answers under about 20.
  - **Paste the same list into the master and every player file**, because students' screens read the question text from their own copy.

## Changing the radio group

All files use `RADIO_GROUP = 50`. If another class nearby runs the same quiz, change it to another number (for example 51) in the **master and all players**.
