# User Guide: Running a Quiz

## For the teacher

### 1. Choose the quiz

![Setup](screens/master-setup.png)

| Button | Action |
|---|---|
| UP / DOWN | move between the tiles (the dark border shows which one is selected) |
| LEFT / RIGHT | change the selected tile |
| A | start the quiz |
| B | saved results (see step 7) |

| Tile | Choices |
|---|---|
| Subject | Math, Physics, Chemistry, Biology |
| Level | Easy, Medium, Hard |
| Questions | 5, 10, 15, 20 |
| Seconds | 10, 20, 30 (time per question) |
| Mode | Solo, Teams |
| Players | how many student boards are connected (information only) |

- Your choices are remembered after power-off.
- Only students who are connected when you press **A** take part. Anyone who switches on later joins the next quiz.
- **Teams mode:** students with odd numbers (1, 3, 5, 7) are **Team A**, and even numbers (2, 4, 6, 8) are **Team B**.

### 2. During a question

![Question](screens/master-question.png)

- The question and four answer tiles appear on your screen and on every student's.
- The top-right badge counts down, turning red with a ticking sound for the last 3 seconds.
- The bottom bar shows how many students have answered.
- The question ends when **everyone has answered**, when the **time runs out**, or when you press **A**.
- If a student's board switches off or its battery dies, the quiz **stops waiting for it** after about 4 seconds.

| Button | Action |
|---|---|
| A | end the answering time now |
| B | pause (press B again to resume) |

### 3. Answer reveal and explanation

![Reveal](screens/master-reveal.png)

- The correct tile turns **green** and the others grey.
- The small number on each tile is how many students chose it.
- In place of the question, a **one-line explanation** appears in blue, for you to explain to the class.
- The reveal lasts 5 seconds. Press **B** to pause it while you explain, or **A** to move on.

### 4. Leaderboard

| Solo | Teams |
|---|---|
| ![Leaderboard](screens/master-board.png) | ![Team leaderboard](screens/master-board-teams.png) |

- **Solo:** the top 5 students, the points each just gained, and their streak (x4 means 4 correct in a row).
- **Teams:** a bar for each team's average score.
- The next question starts after 3 seconds, or press **A**.

### 5. Pause

![Paused](screens/master-paused.png)

Press **B** at any time during a question, reveal or leaderboard. The timer stops and every student's screen shows **Paused**. Press **B** again to carry on from the same second.

### 6. Results and review

| Results | Teams results |
|---|---|
| ![Results](screens/master-results.png) | ![Team results](screens/master-results-teams.png) |

A podium shows the top 3, with everyone else listed below. Students with the same score share a place.

| Button | Action |
|---|---|
| A | back to setup for a new quiz |
| B | **review** the questions |

| Review: question | Review: explanation |
|---|---|
| ![Review](screens/master-review.png) | ![Review explanation](screens/master-review-explain.png) |

In review, each page shows one question, how many students chose each answer, and how many got it right.

| Button | Action |
|---|---|
| Arrows | previous / next question |
| A | switch between the question and its explanation |
| B | back to results |

### 7. Saved results

![Saved results](screens/master-history.png)

The teacher's board saves every finished quiz: the subject, level, number of questions, mode, and each student's name, points and number correct. It keeps the **last 5 quizzes**, even after power-off.

On the setup screen, press **B** (the bottom bar shows **B Results** once a quiz has been saved).

| Button | Action |
|---|---|
| LEFT / RIGHT | newer / older quizzes |
| B | back to setup |

---

## For students

### 1. Your name

![Name](screens/player-name.png)

The first time, type a nickname of up to 5 letters: **UP/DOWN** changes a letter, **LEFT/RIGHT** moves, and **A** is done. Your board remembers it.

### 2. Join

![Waiting](screens/player-waiting.png)

When the screen says **You're in!**, you're connected. Wait for the teacher to start. Press **B** here if you want to change your name. In team mode, the screen shows your team.

### 3. Answer

| Choosing | Locked in |
|---|---|
| ![Answering](screens/player-answering.png) | ![Locked](screens/player-locked.png) |

| Button | Action |
|---|---|
| UP / DOWN / LEFT / RIGHT | move the dark border to an answer |
| A | lock in your answer |

- **Faster correct answers score more:** 1000 points for an instant answer, down to 500 at the last second.
- Once you lock in, the other tiles turn grey. You can't change your answer after that.
- The bar shows how many classmates are still answering: *"Locked in - waiting for 2"*.

### 4. See how you did

| Correct | Correct, with a streak | Wrong |
|---|---|---|
| ![Correct](screens/player-correct.png) | ![Streak](screens/player-streak.png) | ![Wrong](screens/player-wrong.png) |

- **Green:** correct. You see the points you earned and, from 3 in a row, your streak bonus.
- **Red:** wrong. You see the right answer, and "Streak lost" if you had a streak.
- **Grey:** time ran out before you answered.
- You also see your total score and your place, for example *1st of 3*.

### 5. Paused

![Paused](screens/player-paused.png)

If the teacher pauses, wait. Your answer and the timer are kept.

### 6. Final place

| Solo | Teams |
|---|---|
| ![Final](screens/player-results.png) | ![Final teams](screens/player-results-teams.png) |

At the end you see your place in the class, your points and the top 3. The screen turns green if you won. In team mode it shows which team won.

---

## Tips

- **"Sending..."** means the answer hasn't reached the teacher yet. It keeps retrying automatically, so move closer.
- **No students connected:** the setup bar says **No players yet**, and **A** won't start the quiz.
- **Fresh batteries** keep the radio reliable when there are many boards in one room.
- **Check the questions:** they're all in [QUESTIONS.md](QUESTIONS.md), so subject teachers can review them before class.
