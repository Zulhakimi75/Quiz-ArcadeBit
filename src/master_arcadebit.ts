// =====================================================================
//  CLASS QUIZ - MASTER (teacher)   micro:bit V2 + Cytron ARCADE:BIT
//  Editor : https://arcade.makecode.com -> New Project -> JavaScript tab
//  Needs  : Extensions -> add "radio"
//  Players: player1_arcadebit.ts, player2_arcadebit.ts ... (up to 8), radio group 50
//
//  Setup screen : UP/DOWN pick a setting, LEFT/RIGHT change it, A start
//  During quiz  : A ends answering time   B pause / resume
//  Results      : A back to setup
// =====================================================================

// ---------------------------------------------------------------------
//  SHARED PART (identical in master and every player file)
//  If you edit the science questions, paste the same list into ALL files.
// ---------------------------------------------------------------------

const RADIO_GROUP = 50
const MAX_PLAYERS = 8
radio.setGroup(RADIO_GROUP)

// Science bank: "question|correct|wrong|wrong|wrong"
// 20 EASY (0-19), 20 MEDIUM (20-39), 20 HARD (40-59)
const SCIENCE = [
    // EASY
    "Which planet do we live on?|Earth|Mars|Venus|Jupiter",
    "What gas do plants take in?|Carbon dioxide|Oxygen|Helium|Nitrogen",
    "At what temperature does water freeze?|0 C|10 C|50 C|100 C",
    "Which organ pumps blood around the body?|Heart|Lungs|Liver|Brain",
    "What is the closest star to Earth?|The Sun|Sirius|Polaris|The Moon",
    "How many legs does an insect have?|6|4|8|10",
    "What do bees make?|Honey|Milk|Silk|Juice",
    "Which sense do we use our nose for?|Smell|Taste|Sight|Hearing",
    "What is ice made of?|Water|Salt|Glass|Sugar",
    "Which animal is a mammal?|Whale|Shark|Eagle|Frog",
    "What force pulls things down to Earth?|Gravity|Magnetism|Friction|Wind",
    "Plants make their food using what?|Sunlight|Moonlight|Sand|Darkness",
    "Which is a liquid at room temperature?|Water|Iron|Wood|Stone",
    "What gas do we breathe in to live?|Oxygen|Helium|Neon|Hydrogen",
    "Which planet is called the Red Planet?|Mars|Venus|Saturn|Neptune",
    "How many planets are in our Solar System?|8|7|9|10",
    "Which part of a plant grows under the soil?|Roots|Leaves|Flowers|Fruit",
    "Which material is attracted to a magnet?|Iron|Plastic|Wood|Glass",
    "What is a baby frog called?|Tadpole|Cub|Chick|Kitten",
    "What gives us light during the day?|The Sun|The Moon|Stars|Clouds",
    // MEDIUM
    "What is the chemical formula for water?|H2O|CO2|O2|NaCl",
    "Which organ helps us breathe?|Lungs|Kidneys|Stomach|Heart",
    "At what temperature does water boil?|100 C|50 C|0 C|200 C",
    "Which is the largest planet?|Jupiter|Saturn|Earth|Neptune",
    "What energy does a battery store?|Chemical|Sound|Light|Nuclear",
    "What is the hardest natural substance?|Diamond|Gold|Iron|Quartz",
    "Which blood cells fight germs?|White cells|Red cells|Platelets|Plasma",
    "What is the centre of an atom called?|Nucleus|Electron|Shell|Orbit",
    "Which gas makes up most of the air?|Nitrogen|Oxygen|Carbon dioxide|Argon",
    "Sound travels fastest through what?|Solids|Liquids|Gases|A vacuum",
    "What is the unit of force?|Newton|Joule|Watt|Volt",
    "Which part of a cell holds the DNA?|Nucleus|Cell wall|Membrane|Vacuole",
    "Animals that eat only plants are called?|Herbivores|Carnivores|Omnivores|Decomposers",
    "Which metal is liquid at room temperature?|Mercury|Iron|Copper|Silver",
    "How long does Earth take to orbit the Sun?|1 year|1 month|1 day|1 week",
    "What gas do plants give out?|Oxygen|Nitrogen|Carbon dioxide|Hydrogen",
    "Which layer of the Earth do we live on?|Crust|Mantle|Outer core|Inner core",
    "What is the largest organ of the body?|Skin|Liver|Heart|Brain",
    "Sunlight takes about how long to reach us?|8 minutes|8 seconds|8 hours|8 days",
    "Which simple machine is a ramp?|Inclined plane|Lever|Pulley|Wheel and axle",
    // HARD
    "What is the speed of light?|300,000 km/s|3,000 km/s|30,000 km/s|3 million km/s",
    "What is the chemical symbol for sodium?|Na|So|Sd|S",
    "Which particle has a negative charge?|Electron|Proton|Neutron|Nucleus",
    "What is the pH of pure water?|7|0|5|14",
    "Ohm's law: voltage V equals what?|I x R|I / R|I + R|R / I",
    "Which organelle releases energy in a cell?|Mitochondria|Ribosome|Nucleus|Golgi body",
    "What is the atomic number of carbon?|6|12|8|14",
    "What is the unit of electrical resistance?|Ohm|Ampere|Volt|Watt",
    "Which of these is a greenhouse gas?|Carbon dioxide|Neon|Helium|Argon",
    "What is the formula for speed?|Distance / time|Time / distance|Mass x time|Force x time",
    "Which planet has the shortest year?|Mercury|Venus|Mars|Earth",
    "What bond is formed by sharing electrons?|Covalent|Ionic|Metallic|Hydrogen",
    "What shape is a DNA molecule?|Double helix|Single ring|Flat sheet|Cube",
    "What is the SI unit of power?|Watt|Joule|Newton|Pascal",
    "Which element has the symbol Fe?|Iron|Fluorine|Lead|Francium",
    "Gravity on Earth accelerates objects at?|9.8 m/s2|1.6 m/s2|98 m/s2|0.98 m/s2",
    "How do plants make glucose?|Photosynthesis|Respiration|Digestion|Fermentation",
    "Which wave cannot travel through a vacuum?|Sound|Light|Radio|X-ray",
    "What is the most common element in the Sun?|Hydrogen|Helium|Oxygen|Carbon",
    "How many chromosomes do humans have?|46|23|44|48",
]
const SCI_PER_LEVEL = 20

// ---------- look & feel ----------
// Theme set in code: white background, Cytron blue #0FA6DD, green = correct, red = wrong.
// Answer tiles: Cytron blue, purple, amber, magenta.
image.setPalette(hex`000000FFFFFFE5383BD6336CE09500FFF609249CA32EB8510FA6DDDDF2FB864CBF8A8F985C406CE8EAED91463D1F2328`)
const BG = 1, TEXT = 15, MUTED = 11, LINE = 13, ACCENT = 8, ACCENT_LIGHT = 9, OK = 7, BAD = 2
const TILE = [8, 10, 4, 3]
const BIG = image.doubledFont(image.font8)
scene.setBackgroundColor(BG)

function centre(t: Image, s: string, y: number, c: number, f: image.Font) {
    t.print(s, Math.idiv(160 - s.length * f.charWidth, 2), y, c, f)
}
function centreIn(t: Image, s: string, x: number, w: number, y: number, c: number, f: image.Font) {
    t.print(s, x + Math.idiv(w - s.length * f.charWidth, 2), y, c, f)
}

// split text into lines of at most `width` characters; very long words get a hyphen
function wrap(s: string, width: number): string[] {
    const words = s.split(" ")
    const lines: string[] = []
    let line = ""
    for (let w of words) {
        while (w.length > width) {
            if (line != "") { lines.push(line); line = "" }
            lines.push(w.substr(0, width - 1) + "-")
            w = w.substr(width - 1, w.length - width + 1)
        }
        if (line == "") line = w
        else if (line.length + 1 + w.length <= width) line = line + " " + w
        else { lines.push(line); line = w }
    }
    if (line != "") lines.push(line)
    return lines
}

// small header line: left text, optional timer badge on the right
function header(t: Image, left: string, timer: number) {
    t.print(left, 4, 3, MUTED, image.font8)
    if (timer >= 0) {
        t.fillRect(134, 1, 24, 12, timer <= 3 ? BAD : ACCENT)
        centreIn(t, "" + timer, 134, 24, 3, BG, image.font8)
    }
}

// question: big for short maths, wrapped for science
function drawQuestion(t: Image, q: string) {
    if (q.length <= 12) { centre(t, q, 21, TEXT, BIG); return }
    const lines = wrap(q, 25)
    const y0 = 30 - lines.length * 5
    for (let i = 0; i < lines.length; i++) centre(t, lines[i], y0 + i * 10, TEXT, image.font8)
}

// answer tile i (2 x 2 grid, order: top-left, top-right, bottom-left, bottom-right)
function tile(t: Image, i: number, label: string, fill: number, txt: number, selected: boolean) {
    const x = 2 + (i % 2) * 79, y = 46 + Math.idiv(i, 2) * 31
    t.fillRect(x, y, 77, 29, fill)
    if (selected) { t.drawRect(x, y, 77, 29, TEXT); t.drawRect(x + 1, y + 1, 75, 27, TEXT) }
    const lines = wrap(label, 12)
    const n = Math.min(2, lines.length)
    const y0 = y + 15 - n * 5
    for (let k = 0; k < n; k++) centreIn(t, lines[k], x, 77, y0 + k * 10, txt, image.font8)
}

// full-width bar at the bottom
function footer(t: Image, s: string, fill: number, txt: number) {
    t.fillRect(0, 108, 160, 12, fill)
    centre(t, s, 110, txt, image.font8)
}

// rank of score s among scores (1 = best, ties share a rank)
function rankOf(s: number, all: number[]): number {
    let r = 1
    for (const o of all) if (o > s) r++
    return r
}

function ordinal(n: number): string {
    return n + (n == 1 ? "st" : n == 2 ? "nd" : n == 3 ? "rd" : "th")
}

// =====================================================================
//  MASTER (teacher)
// =====================================================================

const BROADCAST_MS = 400
const REVEAL_MS = 3000
const ONLINE_MS = 2500

const SETUP = 0, ASK = 1, REVEAL = 2, END = 3
const SUBJECTS = ["Math", "Science"]
const LEVELS = ["Easy", "Medium", "Hard"]
const COUNTS = [5, 10, 15, 20]
const TIMES = [5, 10, 15]

// setup choices (index into the lists above)
let subject = 0, level = 0, countIdx = 1, timeIdx = 2
let row = 0                                  // highlighted setup row

let state = SETUP
let total = 10
let qNum = 0
let qText = ""                               // shown on screen
let qWire = ""                               // sent over radio
let labels = ["", "", "", ""]                // 4 answers as shown
let wireOpts = ""                            // answers / order sent over radio
let correctIdx = 0
let deadline = 0
let revealUntil = 0
let sciOrder: number[] = []
let paused = false
let pausedLeft = 0                           // ms left on the timer when paused

let lastSeen: number[] = []
let scores: number[] = []
let answers: number[] = []
let roster: number[] = []                    // players taking part (1..8)
for (let p = 0; p <= MAX_PLAYERS; p++) { lastSeen.push(-100000); scores.push(0); answers.push(-1) }

function online(p: number) { return game.runtime() - lastSeen[p] < ONLINE_MS }
function onlineCount() { let n = 0; for (let p = 1; p <= MAX_PLAYERS; p++) if (online(p)) n++; return n }
function rosterMask() { let m = 0; for (const p of roster) m |= 1 << (p - 1); return m }

function shuffle(a: number[]) {
    for (let i = a.length - 1; i > 0; i--) { const j = randint(0, i); const t = a[i]; a[i] = a[j]; a[j] = t }
}

// ---------- questions ----------
function makeMath() {
    let a = 0, b = 0, ans = 0, op = "+"
    const kind = randint(0, level + 1)               // easy: + -, medium: + - x, hard: + - x /
    const maxAdd = [20, 100, 400][level]
    if (kind == 0) { a = randint(1, maxAdd); b = randint(1, maxAdd); ans = a + b; op = "+" }
    else if (kind == 1) { a = randint(2, maxAdd); b = randint(1, a); ans = a - b; op = "-" }
    else if (kind == 2) { const m = level == 1 ? 10 : 12; a = randint(2, m); b = randint(2, m); ans = a * b; op = "x" }
    else { b = randint(2, 12); ans = randint(2, 12); a = b * ans; op = "/" }
    const opts = [ans]
    const steps = [1, 2, 3, 5, 10]
    while (opts.length < 4) {
        let d = steps[randint(0, steps.length - 1)]
        if (op == "x" && randint(0, 1) == 0) d = b
        const v = ans + (randint(0, 1) == 0 ? d : -d)
        if (v >= 0 && opts.indexOf(v) < 0) opts.push(v)
    }
    shuffle(opts)
    correctIdx = opts.indexOf(ans)
    qText = a + " " + op + " " + b
    qWire = "Q" + qNum + "/" + total + ":" + a + op + b
    for (let i = 0; i < 4; i++) labels[i] = "" + opts[i]
    wireOpts = "O" + qNum + ":" + opts.join(",")
}

function makeScience() {
    const id = sciOrder[qNum - 1]
    const f = SCIENCE[id].split("|")
    const perm = [0, 1, 2, 3]                        // perm[i] = which answer sits in slot i
    shuffle(perm)
    correctIdx = perm.indexOf(0)
    qText = f[0]
    qWire = "S" + qNum + "/" + total + ":" + id
    for (let i = 0; i < 4; i++) labels[i] = f[1 + perm[i]]
    wireOpts = "O" + qNum + ":" + perm.join(",")
}

function nextQuestion() {
    qNum += 1
    if (subject == 0) makeMath(); else makeScience()
    for (let p = 0; p <= MAX_PLAYERS; p++) answers[p] = -1
    deadline = game.runtime() + TIMES[timeIdx] * 1000
    state = ASK
}

function allAnswered() {
    for (const p of roster) if (answers[p] < 0) return false
    return roster.length > 0
}

function reveal() {
    for (const p of roster) if (answers[p] == correctIdx) scores[p] += 1
    revealUntil = game.runtime() + REVEAL_MS
    state = REVEAL
}

function startQuiz() {
    roster = []
    for (let p = 1; p <= MAX_PLAYERS; p++) { scores[p] = 0; if (online(p)) roster.push(p) }
    if (roster.length == 0) return                   // nobody connected yet
    total = COUNTS[countIdx]
    sciOrder = []
    for (let i = 0; i < SCI_PER_LEVEL; i++) sciOrder.push(level * SCI_PER_LEVEL + i)
    shuffle(sciOrder)
    qNum = 0
    nextQuestion()
}

// players sorted best first
function ranking(): number[] {
    const r = roster.slice()
    r.sort((a, b) => scores[b] != scores[a] ? scores[b] - scores[a] : a - b)
    return r
}

// ---------- buttons ----------
function change(d: number) {
    if (row == 0) subject = (subject + d + 2) % 2
    else if (row == 1) level = Math.max(0, Math.min(2, level + d))
    else if (row == 2) countIdx = Math.max(0, Math.min(3, countIdx + d))
    else timeIdx = Math.max(0, Math.min(2, timeIdx + d))
}
controller.up.onEvent(ControllerButtonEvent.Pressed, () => { if (state == SETUP) row = (row + 3) % 4 })
controller.down.onEvent(ControllerButtonEvent.Pressed, () => { if (state == SETUP) row = (row + 1) % 4 })
controller.left.onEvent(ControllerButtonEvent.Pressed, () => { if (state == SETUP) change(-1) })
controller.right.onEvent(ControllerButtonEvent.Pressed, () => { if (state == SETUP) change(1) })
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == SETUP) startQuiz()
    else if (state == ASK && !paused) reveal()      // end answering time now
    else if (state == END) state = SETUP
})
// B: pause / resume (timer freezes, players see "Paused")
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state != ASK && state != REVEAL) return
    const now = game.runtime()
    if (!paused) {
        pausedLeft = (state == ASK ? deadline : revealUntil) - now
        paused = true
    } else {
        if (state == ASK) deadline = now + pausedLeft
        else revealUntil = now + pausedLeft
        paused = false
    }
})

// ---------- game flow ----------
game.onUpdate(() => {
    if (paused) return
    const now = game.runtime()
    if (state == ASK && (allAnswered() || now > deadline)) reveal()
    else if (state == REVEAL && now > revealUntil) {
        if (qNum >= total) state = END
        else nextQuestion()
    }
})

// ---------- radio ----------
function sendScores() {
    for (const p of roster) radio.sendValue("sc", p * 1000 + scores[p])
    radio.sendValue("pl", rosterMask())
}

game.onUpdateInterval(BROADCAST_MS, () => {
    if (paused) {
        radio.sendString("P:")
        radio.sendValue("pl", rosterMask())
    } else if (state == SETUP) {
        radio.sendString("W:")
    } else if (state == ASK) {
        radio.sendString(qWire)
        radio.sendString(wireOpts)
        const left = Math.max(0, Math.ceil((deadline - game.runtime()) / 1000))
        radio.sendValue("t", qNum * 100 + left)
        let mask = 0
        for (const p of roster) if (answers[p] >= 0) mask |= 1 << (p - 1)
        radio.sendValue("lock", qNum * 1000 + mask)
        radio.sendValue("pl", rosterMask())
    } else if (state == REVEAL) {
        radio.sendString("R" + qNum + ":" + correctIdx)
        sendScores()
    } else {
        radio.sendString("E:" + total)
        sendScores()
    }
})

radio.onReceivedValue((name: string, value: number) => {
    if (name == "hi") {
        if (value >= 1 && value <= MAX_PLAYERS) lastSeen[value] = game.runtime()
    } else if (name == "ans") {
        const p = Math.idiv(value, 1000)
        const n = Math.idiv(value % 1000, 10)
        const c = value % 10
        if (p < 1 || p > MAX_PLAYERS) return
        lastSeen[p] = game.runtime()
        if (state == ASK && !paused && n == qNum && roster.indexOf(p) >= 0 && answers[p] < 0 && c <= 3) answers[p] = c
    }
})

// ---------- screens ----------
function drawSetup(t: Image) {
    const n = onlineCount()
    centre(t, "Class Quiz", 3, TEXT, image.font8)
    const names = ["SUBJECT", "LEVEL", "QUESTIONS", "SECONDS"]
    const values = [SUBJECTS[subject], LEVELS[level], "" + COUNTS[countIdx], "" + TIMES[timeIdx]]
    for (let i = 0; i < 4; i++) {
        const x = 2 + (i % 2) * 79, y = 16 + Math.idiv(i, 2) * 45
        t.fillRect(x, y, 77, 42, TILE[i])
        if (i == row) { t.drawRect(x, y, 77, 42, TEXT); t.drawRect(x + 1, y + 1, 75, 40, TEXT) }
        centreIn(t, names[i], x, 77, y + 8, BG, image.font5)
        centreIn(t, i == row ? "< " + values[i] + " >" : values[i], x, 77, y + 22, BG, image.font8)
    }
    if (n == 0) footer(t, "Waiting for players", LINE, MUTED)
    else footer(t, "A  Start   " + n + (n == 1 ? " player" : " players"), ACCENT, BG)
}

function drawQuestionScreen(t: Image) {
    const msLeft = paused ? pausedLeft : deadline - game.runtime()
    const left = Math.max(0, Math.ceil(msLeft / 1000))
    header(t, qNum + "/" + total, state == ASK ? left : -1)
    drawQuestion(t, qText)
    const picks = [0, 0, 0, 0]
    let done = 0, right = 0
    for (const p of roster) if (answers[p] >= 0) { done++; picks[answers[p]]++; if (answers[p] == correctIdx) right++ }
    for (let i = 0; i < 4; i++) {
        if (state == ASK) tile(t, i, labels[i], TILE[i], BG, false)
        else {
            const ok = i == correctIdx
            tile(t, i, labels[i], ok ? OK : LINE, ok ? BG : MUTED, false)
            const x = 2 + (i % 2) * 79, y = 46 + Math.idiv(i, 2) * 31
            t.print("" + picks[i], x + 70 - ("" + picks[i]).length * 6, y + 2, ok ? BG : MUTED, image.font5)
        }
    }
    if (state == ASK) footer(t, done + " of " + roster.length + " answered", ACCENT_LIGHT, ACCENT)
    else footer(t, right + " of " + roster.length + " correct", OK, BG)
}

function drawResults(t: Image) {
    centre(t, "Results", 3, TEXT, image.font8)
    const r = ranking()
    const all: number[] = []
    for (const p of roster) all.push(scores[p])
    // podium: 2nd, 1st, 3rd
    const slots = [1, 0, 2]
    const heights = [30, 42, 22]
    for (let k = 0; k < 3; k++) {
        const i = slots[k]
        if (i >= r.length) continue
        const p = r[i]
        const x = 14 + k * 46, h = heights[k], base = 84
        t.fillRect(x, base - h, 40, h, i == 0 ? ACCENT : ACCENT_LIGHT)
        centreIn(t, "" + rankOf(scores[p], all), x, 40, base - h + 4, i == 0 ? BG : ACCENT, image.font8)
        centreIn(t, "P" + p, x, 40, base - h - 10, TEXT, image.font8)
        centreIn(t, scores[p] + "/" + total, x, 40, base - 10, i == 0 ? BG : ACCENT, image.font5)
    }
    // everyone else in two columns
    for (let i = 3; i < r.length; i++) {
        const p = r[i]
        const col = (i - 3) % 2, line = Math.idiv(i - 3, 2)
        t.print(rankOf(scores[p], all) + "  P" + p + "  " + scores[p], 12 + col * 78, 88 + line * 7, MUTED, image.font5)
    }
    footer(t, "A  New quiz", ACCENT, BG)
}

scene.createRenderable(0, (t: Image, camera: scene.Camera) => {
    if (state == SETUP) drawSetup(t)
    else if (state == END) drawResults(t)
    else {
        drawQuestionScreen(t)
        if (paused) {
            t.fillRect(10, 40, 140, 40, ACCENT)
            t.drawRect(10, 40, 140, 40, TEXT); t.drawRect(11, 41, 138, 38, TEXT)   // black outline
            centre(t, "Paused", 47, BG, BIG)
            centre(t, "B to resume", 68, ACCENT_LIGHT, image.font5)
        }
    }
})
