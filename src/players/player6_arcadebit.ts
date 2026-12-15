// =====================================================================
//  CLASS QUIZ - PLAYER 6 (student)   micro:bit V2 + Cytron ARCADE:BIT
//  Editor : https://arcade.makecode.com -> New Project -> JavaScript tab
//  Needs  : Extensions -> add "radio"
//  Pairs with master_arcadebit.ts (radio group 50)
//
//  Arrows : move between the 4 answer tiles      A : lock it in
//  Every player needs a different PLAYER number (1 to 8).
// =====================================================================

const PLAYER = 6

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
//  PLAYER (student)
// =====================================================================

const ANSWER_RESEND_MS = 300
const HEARTBEAT_MS = 1000
const LINK_MS = 1500

const WAIT = 0, ASK = 1, REVEAL = 2, END = 3

let state = WAIT
let curQ = 0
let total = 0
let isScience = false
let sciId = -1
let qText = ""
let labels = ["", "", "", ""]
let timeLeft = 0
let selected = 0           // highlighted tile: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right
let paused = false
let myChoice = -1          // locked-in answer
let confirmed = false      // master has received it
let correctIdx = -1
let lastHeard = -100000
let rosterMask = 0
let scores: number[] = []
for (let p = 0; p <= MAX_PLAYERS; p++) scores.push(0)

function inQuiz() { return (rosterMask & (1 << (PLAYER - 1))) != 0 }

function newQuestion(n: number) {
    curQ = n
    qText = ""
    labels = ["", "", "", ""]
    selected = 0
    myChoice = -1
    confirmed = false
    correctIdx = -1
    state = ASK
}

// ---------- buttons ----------
// arrows move around the 2 x 2 grid of tiles
function canMove() { return state == ASK && myChoice < 0 && !paused }
controller.up.onEvent(ControllerButtonEvent.Pressed, () => { if (canMove() && selected >= 2) selected -= 2 })
controller.down.onEvent(ControllerButtonEvent.Pressed, () => { if (canMove() && selected < 2) selected += 2 })
controller.left.onEvent(ControllerButtonEvent.Pressed, () => { if (canMove() && selected % 2 == 1) selected -= 1 })
controller.right.onEvent(ControllerButtonEvent.Pressed, () => { if (canMove() && selected % 2 == 0) selected += 1 })
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (canMove() && labels[selected] != "") {
        myChoice = selected
        radio.sendValue("ans", PLAYER * 1000 + curQ * 10 + myChoice)
    }
})

// ---------- radio: send ----------
game.onUpdateInterval(ANSWER_RESEND_MS, () => {
    if (state == ASK && myChoice >= 0 && !confirmed)
        radio.sendValue("ans", PLAYER * 1000 + curQ * 10 + myChoice)
})
game.onUpdateInterval(HEARTBEAT_MS, () => radio.sendValue("hi", PLAYER))

// ---------- radio: receive ----------
radio.onReceivedString((s: string) => {
    lastHeard = game.runtime()
    const kind = s.charAt(0)
    const colon = s.indexOf(":")
    if (colon < 0) return
    const head = s.substr(1, colon - 1)            // "3/10" or "3"
    const body = s.substr(colon + 1, s.length - colon - 1)

    if (kind == "P") { paused = true; return }
    paused = false
    if (kind == "W") {
        state = WAIT; curQ = 0; rosterMask = 0
        for (let p = 0; p <= MAX_PLAYERS; p++) scores[p] = 0
    } else if (kind == "Q" || kind == "S") {
        const hp = head.split("/")
        const n = parseInt(hp[0])
        total = parseInt(hp[1])
        if (n != curQ) newQuestion(n)
        if (state != ASK) return
        isScience = kind == "S"
        if (isScience) {
            sciId = parseInt(body)
            qText = SCIENCE[sciId].split("|")[0]
        } else {
            // "12x7" -> "12 x 7"
            let t = ""
            for (let i = 0; i < body.length; i++) {
                const ch = body.charAt(i)
                t += (ch == "+" || ch == "-" || ch == "x" || ch == "/") ? " " + ch + " " : ch
            }
            qText = t
        }
    } else if (kind == "O") {
        if (parseInt(head) != curQ || state != ASK || qText == "") return
        const parts = body.split(",")
        if (isScience) {
            const f = SCIENCE[sciId].split("|")
            for (let i = 0; i < 4; i++) labels[i] = f[1 + parseInt(parts[i])]
        } else {
            for (let i = 0; i < 4; i++) labels[i] = parts[i]
        }
    } else if (kind == "R") {
        const n = parseInt(head)
        if (n != curQ) newQuestion(n)
        correctIdx = parseInt(body)
        state = REVEAL
    } else if (kind == "E") {
        total = parseInt(body)
        state = END
    }
})

radio.onReceivedValue((name: string, value: number) => {
    lastHeard = game.runtime()
    if (name == "t") {
        if (Math.idiv(value, 100) == curQ) timeLeft = value % 100
    } else if (name == "lock") {
        if (Math.idiv(value, 1000) == curQ && ((value % 1000) & (1 << (PLAYER - 1))) != 0) confirmed = true
    } else if (name == "sc") {
        const p = Math.idiv(value, 1000)
        if (p >= 1 && p <= MAX_PLAYERS) scores[p] = value % 1000
    } else if (name == "pl") {
        rosterMask = value
    }
})

// ---------- screens ----------
function myRank(): number[] {
    const all: number[] = []
    for (let p = 1; p <= MAX_PLAYERS; p++) if ((rosterMask & (1 << (p - 1))) != 0) all.push(scores[p])
    return [rankOf(scores[PLAYER], all), all.length]
}

function drawWait(t: Image) {
    const linked = game.runtime() - lastHeard < LINK_MS
    t.fillRect(0, 0, 160, 120, ACCENT)
    centre(t, "P" + PLAYER, 32, BG, BIG)
    centre(t, linked ? "You're in!" : "Connecting...", 60, BG, image.font8)
    if (linked) centre(t, "Wait for the teacher", 74, ACCENT_LIGHT, image.font5)
}

function drawAsk(t: Image) {
    header(t, "P" + PLAYER + "   " + curQ + "/" + total, timeLeft)
    drawQuestion(t, qText)
    for (let i = 0; i < 4; i++) {
        if (myChoice < 0) tile(t, i, labels[i], TILE[i], BG, i == selected)
        else tile(t, i, labels[i], i == myChoice ? TILE[i] : LINE, i == myChoice ? BG : MUTED, i == myChoice)
    }
    if (myChoice >= 0) footer(t, confirmed ? "Locked in" : "Sending...", ACCENT_LIGHT, ACCENT)
    else if (paused) footer(t, "Paused", LINE, MUTED)
    else if (labels[0] != "") footer(t, "Press A to lock in", ACCENT, BG)
}

function drawReveal(t: Image) {
    const rk = myRank()
    const right = myChoice >= 0 && myChoice == correctIdx
    const fill = myChoice < 0 ? LINE : right ? OK : BAD
    const ink = myChoice < 0 ? TEXT : BG
    t.fillRect(0, 0, 160, 120, fill)
    centre(t, myChoice < 0 ? "Time's up" : right ? "Correct" : "Wrong", 26, ink, BIG)
    if (right) centre(t, "+1", 50, ink, BIG)
    else if (correctIdx >= 0) {
        const lines = wrap("Answer: " + labels[correctIdx], 25)
        for (let k = 0; k < Math.min(2, lines.length); k++) centre(t, lines[k], 52 + k * 10, ink, image.font8)
    }
    centre(t, "Score " + scores[PLAYER], 82, ink, image.font8)
    if (rk[1] > 0) centre(t, ordinal(rk[0]) + " of " + rk[1], 96, ink, image.font8)
}

function drawResults(t: Image) {
    const rk = myRank()
    t.fillRect(0, 0, 160, 120, rk[0] == 1 ? OK : ACCENT)
    centre(t, rk[0] == 1 ? "Winner!" : "Final place", 12, BG, image.font8)
    centre(t, ordinal(rk[0]), 28, BG, BIG)
    centre(t, "of " + rk[1] + " players", 50, BG, image.font8)
    centre(t, scores[PLAYER] + " / " + total + " correct", 64, BG, image.font8)
    // top 3
    const ids: number[] = []
    for (let p = 1; p <= MAX_PLAYERS; p++) if ((rosterMask & (1 << (p - 1))) != 0) ids.push(p)
    ids.sort((a, b) => scores[b] != scores[a] ? scores[b] - scores[a] : a - b)
    const all: number[] = []
    for (const p of ids) all.push(scores[p])
    for (let i = 0; i < Math.min(3, ids.length); i++) {
        const p = ids[i]
        const y = 82 + i * 11
        if (p == PLAYER) t.fillRect(30, y - 2, 100, 11, BG)
        const c = p == PLAYER ? ACCENT : BG
        t.print("" + rankOf(scores[p], all), 36, y, c, image.font8)
        t.print(p == PLAYER ? "You" : "P" + p, 56, y, c, image.font8)
        const sc = "" + scores[p]
        t.print(sc, 124 - sc.length * 6, y, c, image.font8)
    }
}

scene.createRenderable(0, (t: Image, camera: scene.Camera) => {
    if (state == WAIT) drawWait(t)
    else if (state == END) drawResults(t)
    else if (!inQuiz() && rosterMask != 0) {
        header(t, "P" + PLAYER, -1)
        centre(t, "Quiz in progress", 50, TEXT, image.font8)
        centre(t, "Join the next round", 64, MUTED, image.font8)
    }
    else if (state == ASK) drawAsk(t)
    else drawReveal(t)
    if (paused && state != WAIT && state != END) {
        t.fillRect(10, 40, 140, 40, ACCENT)
        t.drawRect(10, 40, 140, 40, TEXT); t.drawRect(11, 41, 138, 38, TEXT)   // black outline
        centre(t, "Paused", 47, BG, BIG)
        centre(t, "Wait for the teacher", 68, ACCENT_LIGHT, image.font5)
    }
})
