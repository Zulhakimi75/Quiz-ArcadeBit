// =====================================================================
//  CLASS QUIZ - PLAYER 5 (student)   micro:bit V2 + Cytron ARCADE:BIT
//  Editor : https://arcade.makecode.com -> New Project -> JavaScript tab
//  Needs  : Extensions -> add "radio"
//  Pairs with master_teacher.ts (radio group 50)
//
//  Name   : 5 letters. UP/DOWN letter, LEFT/RIGHT move, A done (B on waiting screen to change)
//  Quiz   : arrows move between the 4 answer tiles, A locks in
//  Every player needs a different PLAYER number (1 to 8).
// =====================================================================

const PLAYER = 5

// ---------------------------------------------------------------------
//  SHARED PART (identical in the master and every player file)
// ---------------------------------------------------------------------

const RADIO_GROUP = 50
const MAX_PLAYERS = 8
radio.setGroup(RADIO_GROUP)
radio.setTransmitPower(7)                     // strongest signal

// scoring (master decides, players display)
const MAX_POINTS = 1000                       // answered instantly
const MIN_POINTS = 500                        // answered at the last moment
const STREAK_STEP = 100                       // bonus per answer in a streak of 3+
const STREAK_MAX = 500

// ---------- look & feel ----------
// White background, Cytron blue #0FA6DD, green = correct, red = wrong.
// Answer tiles: Cytron blue, purple, amber, magenta.
image.setPalette(hex`000000FFFFFFE5383BD6336CE09500FFF609249CA32EB8510FA6DDDDF2FB864CBF8A8F985C406CE8EAED91463D1F2328`)
const BG = 1, TEXT = 15, MUTED = 11, LINE = 13, ACCENT = 8, ACCENT_LIGHT = 9, OK = 7, BAD = 2
const TILE = [8, 10, 4, 3]
const TEAM_COLOUR = [8, 10]                   // Team A blue, Team B purple
const TEAM_NAME = ["Team A", "Team B"]
const BIG = image.doubledFont(image.font8)
scene.setBackgroundColor(BG)

function teamOf(p: number) { return p % 2 == 1 ? 0 : 1 }   // odd = A, even = B

function centre(t: Image, s: string, y: number, c: number, f: image.Font) {
    t.print(s, Math.idiv(160 - s.length * f.charWidth, 2), y, c, f)
}
function centreIn(t: Image, s: string, x: number, w: number, y: number, c: number, f: image.Font) {
    t.print(s, x + Math.idiv(w - s.length * f.charWidth, 2), y, c, f)
}

// split text into lines of at most `width` characters.
// "~" inside a long word marks where it may break (shown as "-" only when it breaks).
function wrap(s: string, width: number): string[] {
    const words = s.split(" ")
    const lines: string[] = []
    let line = ""
    for (let w of words) {
        let plain = w.split("~").join("")
        if (plain.length > width) {
            // break the word at its "~" marks (or anywhere, if it has none)
            if (line != "") { lines.push(line); line = "" }
            const parts = w.split("~")
            let chunk = ""
            for (let k = 0; k < parts.length; k++) {
                let part = parts[k]
                while (part.length > width - 1 && parts.length == 1) {
                    lines.push(part.substr(0, width - 1) + "-"); part = part.substr(width - 1, part.length - width + 1)
                }
                const last = k == parts.length - 1
                if (chunk == "") chunk = part
                else if (chunk.length + part.length + (last ? 0 : 1) <= width) chunk += part
                else { lines.push(chunk + "-"); chunk = part }
            }
            plain = chunk
        }
        if (line == "") line = plain
        else if (line.length + 1 + plain.length <= width) line = line + " " + plain
        else { lines.push(line); line = plain }
    }
    if (line != "") lines.push(line)
    return lines
}

// prepared (cached) text for one question, so nothing is re-wrapped every frame
let qLines: string[] = []
let tileLines: string[][] = [[], [], [], []]
function prepare(question: string, answers: string[]) {
    qLines = question.length <= 12 ? [question] : wrap(question, 25)
    for (let i = 0; i < 4; i++) tileLines[i] = wrap(answers[i], 12)
}

// small header line: left text, optional timer badge on the right
function header(t: Image, left: string, timer: number) {
    t.print(left, 4, 3, MUTED, image.font8)
    if (timer >= 0) {
        t.fillRect(134, 1, 24, 12, timer <= 3 ? BAD : ACCENT)
        centreIn(t, "" + timer, 134, 24, 3, BG, image.font8)
    }
}

function drawQuestion(t: Image) {
    if (qLines.length == 1 && qLines[0].length <= 12) { centre(t, qLines[0], 21, TEXT, BIG); return }
    const y0 = 30 - qLines.length * 5
    for (let i = 0; i < qLines.length; i++) centre(t, qLines[i], y0 + i * 10, TEXT, image.font8)
}

function tileX(i: number) { return 2 + (i % 2) * 79 }
function tileY(i: number) { return 46 + Math.idiv(i, 2) * 31 }

// answer tile i (2 x 2 grid: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right)
function tile(t: Image, i: number, fill: number, txt: number, selected: boolean) {
    const x = tileX(i), y = tileY(i)
    t.fillRect(x, y, 77, 29, fill)
    if (selected) { t.drawRect(x, y, 77, 29, TEXT); t.drawRect(x + 1, y + 1, 75, 27, TEXT) }
    const lines = tileLines[i]
    const n = Math.min(2, lines.length)
    const y0 = y + 15 - n * 5
    for (let k = 0; k < n; k++) centreIn(t, lines[k], x, 77, y0 + k * 10, txt, image.font8)
}

// full-width bar at the bottom
function footer(t: Image, s: string, fill: number, txt: number) {
    t.fillRect(0, 108, 160, 12, fill)
    centre(t, s, 110, txt, image.font8)
}

// box shown over the screen while paused
function pausedBox(t: Image, sub: string) {
    t.fillRect(10, 40, 140, 40, ACCENT)
    t.drawRect(10, 40, 140, 40, TEXT); t.drawRect(11, 41, 138, 38, TEXT)
    centre(t, "Paused", 47, BG, BIG)
    centre(t, sub, 68, ACCENT_LIGHT, image.font5)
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

function countBits(m: number): number {
    let n = 0
    for (let i = 0; i < MAX_PLAYERS; i++) if ((m & (1 << i)) != 0) n++
    return n
}

// nicknames: always NAME_LEN characters: A-Z, 0-9 or space
const NAME_CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const NAME_LEN = 5
function cleanName(s: string, p: number): string {
    let out = ""
    for (let i = 0; i < NAME_LEN; i++) {
        const ch = i < s.length ? s.charAt(i) : " "
        out += NAME_CHARS.indexOf(ch) >= 0 ? ch : " "
    }
    return out == "     " ? ("P" + p + "     ").substr(0, NAME_LEN) : out
}
// name without trailing/leading spaces, for display
function shown(name: string): string {
    let a = 0, b = name.length
    while (a < b && name.charAt(a) == " ") a++
    while (b > a && name.charAt(b - 1) == " ") b--
    return name.substr(a, b - a)
}

// ---------------------------------------------------------------------
//  QUESTION BANKS - KSSM Form 5 textbooks
//  Format: "question|correct answer|wrong|wrong|wrong"
//  "~" marks where a long answer word may break across two lines in a tile.
//  Each subject: 40 EASY, then 40 MEDIUM, then 40 HARD (in this order).
//  The questions and answers must be the same in the master and every player file.
// ---------------------------------------------------------------------

// Mathematics: Variation, Matrices, Insurance, Taxation, Transformations, Trig graphs, Dispersion, Modelling
const MATH = [
    // EASY
    "If y varies directly as x, then y = ?|kx|k/x|k + x|x - k",
    "If y varies inversely as x, then y = ?|k/x|kx|k - x|k + x",
    "y = 3x. When x = 4, y = ?|12|7|1|34",
    "A matrix with 2 rows and 3 columns has order?|2 x 3|3 x 2|5|6",
    "How many elements are in a 3 x 3 matrix?|9|6|3|12",
    "The identity matrix has 1s along its?|Main diagonal|Top row|Last column|Corners",
    "An insurance premium is paid to the?|Insurer|Government|Hospital|Bank",
    "Insurance protects people against?|Financial loss|Inflation|Tax|Interest",
    "Which tax is charged on yearly earnings?|Income tax|Road tax|Sales tax|Quit rent",
    "Road tax is paid for owning a?|Vehicle|House|Land|Shop",
    "Congruent shapes have the same?|Shape and size|Colour only|Position|Area only",
    "Scale factor 2 makes every length?|Twice as long|Half as long|4 times longer|The same",
    "Which transformation turns a shape about a point?|Rotation|Reflection|Translation|Enlargement",
    "sin 90 deg = ?|1|0|-1|0.5",
    "cos 0 deg = ?|1|0|-1|0.5",
    "tan 45 deg = ?|1|0|0.5|Undefined",
    "The range of 3, 7, 9, 15 is?|12|15|3|34",
    "Which of these measures the spread of data?|Standard deviation|Mean|Mode|Median",
    "The class with the highest frequency is the?|Modal class|Median class|Range|Class width",
    "Mathematical modelling begins by?|Identifying problem|Writing the answer|Drawing a graph|Checking units",
    "If y varies directly as x and x doubles, y?|Doubles|Halves|Stays same|Squares",
    "If y varies inversely as x and x doubles, y?|Halves|Doubles|Stays same|Squares",
    "A matrix with only one row is called a?|Row matrix|Column matrix|Square matrix|Zero matrix",
    "A 2 x 2 matrix is an example of a?|Square matrix|Row matrix|Column matrix|Zero matrix",
    "Two matrices can be added if they have the same?|Order|Determinant|First element|Size of numbers",
    "(1 2) + (3 4) = ?|(4 6)|(3 8)|(4 2)|(2 6)",
    "2 x (3 5) = ?|(6 10)|(5 7)|(6 5)|(3 10)",
    "Life insurance pays out when the insured person?|Dies|Buys a car|Pays tax|Changes job",
    "The person who buys an insurance policy is the?|Policyholder|Insurer|Agent|Doctor",
    "Insurance that pays hospital bills is called?|Medical insurance|Motor insurance|Fire insurance|Travel tax",
    "Who collects income tax in Malaysia?|LHDN|Bank Negara|JPJ|The police",
    "Assessment tax on property is paid to the?|Local council|LHDN|Bank|School",
    "A reflection flips a shape over a?|Line|Point only|Circle|Corner",
    "A translation moves a shape without?|Turning it|Sliding it|Moving it|Shifting it",
    "Enlargement with scale factor 1 gives an image that is?|The same size|Twice as big|Half the size|Upside down",
    "sin 0 deg = ?|0|1|-1|0.5",
    "cos 90 deg = ?|0|1|-1|0.5",
    "The graph of y = sin x repeats every?|360 deg|90 deg|45 deg|30 deg",
    "The middle value of ordered data is the?|Median|Mode|Mean|Range",
    "Class width = upper boundary minus?|Lower boundary|Midpoint|Frequency|Mode",
    // MEDIUM
    "y varies directly as x. y = 10 when x = 2. Find k.|5|20|8|12",
    "y varies inversely as x. y = 4 when x = 3. Find k.|12|0.75|7|1.33",
    "y = 2x squared. When x = 3, y = ?|18|12|36|6",
    "A is 2 x 3 and B is 3 x 4. Order of AB?|2 x 4|3 x 3|4 x 2|2 x 3",
    "Can a 2 x 3 matrix multiply a 2 x 3 matrix?|No|Yes|Only if square|Always",
    "Determinant of matrix (2 1; 4 3)?|2|10|-2|6",
    "A matrix has an inverse only if its determinant is?|Not zero|Zero|Negative|One",
    "Deductible RM500, covered loss RM2000. Insurer pays?|RM1500|RM2000|RM500|RM2500",
    "Motor insurance is classified as?|General insurance|Life insurance|Medical only|Social security",
    "Co-insurance 80/20. Covered loss RM1000. You pay?|RM200|RM800|RM1000|RM0",
    "Chargeable income = annual income minus?|Exemption + relief|Tax rebate|Income tax|Zakat paid",
    "A tax rebate is deducted from the?|Income tax|Annual income|Tax relief|Salary",
    "Sales and Service Tax is charged on?|Goods and services|Salaries|Houses|Savings",
    "Scale factor 3. The image area is?|9 times|3 times|6 times|27 times",
    "Enlargement with k = -1 is like a rotation of?|180 deg|90 deg|270 deg|360 deg",
    "Combined transformation AB: which is done first?|B|A|Both together|Either",
    "The period of y = sin x is?|360 deg|180 deg|90 deg|720 deg",
    "Maximum value of y = 3 sin x?|3|1|-3|0",
    "Data: 2, 4, 6, 8. The mean is?|5|4|6|20",
    "Interquartile range = ?|Q3 - Q1|Q3 + Q1|Q2 - Q1|Max - min",
    "y varies directly as x. y = 12 when x = 4. y when x = 6?|18|24|8|16",
    "y varies inversely as x. y = 6 when x = 2. y when x = 3?|4|9|6|1",
    "y varies directly as the square root of x. Formula?|y = k root x|y = kx squared|y = k/x|y = x + k",
    "(2 3) times the column (1; 2) gives?|(8)|(2 6)|(3 5)|(5)",
    "Determinant of matrix (4 2; 1 3)?|10|14|12|2",
    "The identity matrix I times matrix A gives?|A|I|0|2A",
    "A is 3 x 2. For AB to exist, B must have how many rows?|2|3|1|6",
    "Premium RM2.50 per RM1000 cover. Cover RM100 000?|RM250|RM2 500|RM25|RM100",
    "A deductible is paid by the?|Policyholder|Insurer|Government|Agent",
    "Third party motor insurance covers?|Damage to others|Your own car|Your medical bills|Your house",
    "Annual income RM60 000, reliefs RM15 000. Chargeable?|RM45 000|RM75 000|RM60 000|RM15 000",
    "Tax relief is deducted from the?|Annual income|Income tax|Tax rebate|Road tax",
    "Sales tax 10% on a RM200 item?|RM20|RM2|RM200|RM10",
    "Scale factor 1/2: image lengths are?|Half the object|Twice the object|The same|4 times",
    "Area of image = ?|k squared x object area|k x object area|k + object area|Object area / k",
    "Reflect twice in the same line. The result is?|The original|A rotation 90 deg|An enlargement|A translation",
    "Amplitude of y = 2 sin x?|2|1|4|360",
    "Minimum value of y = cos x?|-1|0|1|-2",
    "y = tan x is undefined at x = ?|90 deg|0 deg|45 deg|180 deg",
    "Midpoint of the class 10 - 19?|14.5|15|10|9",
    // HARD
    "y varies as x squared. y = 8 when x = 2. y when x = 3?|18|12|27|9",
    "y varies inversely as x squared. y = 9 at x = 2. y at x = 3?|4|6|3|2",
    "p varies jointly as q and r. Both q and r double. p?|4 times|Doubles|Same|Halves",
    "Determinant of matrix (3 2; 6 4)?|0|24|12|-24",
    "x + y = 5 and x - y = 1. Find x.|3|2|4|1",
    "Inverse of (2 0; 0 4) has top-left element?|0.5|2|4|0.25",
    "80% co-insurance. House RM200k. Required cover?|RM160 000|RM200 000|RM40 000|RM180 000",
    "80% co-insurance. Worth RM100k, insured RM60k, loss RM20k. Payout?|RM15 000|RM20 000|RM12 000|RM16 000",
    "Tax RM1800 before rebate. Rebate RM400. Tax payable?|RM1 400|RM2 200|RM1 800|RM400",
    "Which directly reduces the income tax payable?|Tax rebate|Tax relief|Exemption|Chargeable income",
    "k = 2. Image area 36 cm2. Object area?|9 cm2|18 cm2|72 cm2|144 cm2",
    "k = 1/2. Object area 40 cm2. Image area?|10 cm2|20 cm2|80 cm2|160 cm2",
    "A negative scale factor makes the image?|Inverted|Upright|Same size|Disappear",
    "Period of y = 2 cos 3x?|120 deg|360 deg|60 deg|1080 deg",
    "Maximum value of y = sin 2x + 1?|2|1|3|0",
    "Amplitude of y = -4 sin x?|4|-4|1|8",
    "Variance is the square of the?|Standard deviation|Mean|Range|Median",
    "Data: 2, 4, 6, 8. The variance is?|5|2.24|4|20",
    "Every value increases by 3. Standard deviation?|Unchanged|Increases by 3|Triples|Decreases by 3",
    "Every value is doubled. The variance becomes?|4 times|2 times|Unchanged|Half",
    "y varies directly as x cubed. If x doubles, y?|8 times|2 times|4 times|6 times",
    "p varies as q and inversely as r. q and r both double. p?|Unchanged|Doubles|4 times|Halves",
    "Determinant of matrix (5 3; 4 2)?|-2|22|2|-22",
    "2x + y = 7 and x - y = 2. Find y.|1|3|2|5",
    "Inverse of (2 1; 1 1)?|(1 -1; -1 2)|(1 1; 1 2)|(2 -1; -1 1)|(-1 1; 1 -2)",
    "For matrices, AB = BA is?|Not always true|Always true|Never true|Only for zero",
    "Insured RM50k, need RM80k, loss RM16k, deductible RM1k. Pays?|RM9 000|RM10 000|RM15 000|RM16 000",
    "Co-insurance 90/10. Covered medical bill RM5 000. Insurer pays?|RM4 500|RM500|RM5 000|RM4 000",
    "Zakat paid is deducted from the?|Income tax|Annual income|Tax relief|Salary",
    "Tax due RM2 500. Monthly deductions paid RM2 000. Still owed?|RM500|RM4 500|RM2 000|RM0",
    "k = 3. Object perimeter 10 cm. Image perimeter?|30 cm|90 cm|10 cm|13 cm",
    "Image area 50 cm2, object area 2 cm2. Scale factor?|5|25|10|2.5",
    "Rotate 90 deg clockwise, then 90 deg clockwise again. Same as?|Rotation 180 deg|A reflection|A translation|No change",
    "Enlarge by k = 2, then k = 3, same centre. Single k?|6|5|1.5|9",
    "Period of y = tan 2x?|90 deg|180 deg|360 deg|45 deg",
    "Minimum value of y = 3 cos x - 1?|-4|-1|-3|2",
    "How many solutions of sin x = 0.5 for 0 to 360 deg?|2|1|3|4",
    "The mean of grouped data uses each class's?|Midpoint|Upper limit|Lower limit|Width",
    "Data: 1, 2, 3, 4, 5. Standard deviation?|1.41|2|1|2.5",
    "A box plot's box spans from?|Q1 to Q3|Min to max|Mean to max|Mode to Q3",
]

// Physics: Force and Motion II, Pressure, Electricity, Electromagnetism, Electronics, Nuclear, Quantum
const PHYSICS = [
    // EASY
    "What is the SI unit of force?|Newton|Joule|Pascal|Watt",
    "Resultant force on an object at rest is?|0 N|1 N|Its weight|Infinite",
    "Pressure equals force divided by?|Area|Mass|Volume|Time",
    "What is the SI unit of pressure?|Pascal|Newton|Joule|Watt",
    "Pressure in a liquid increases with?|Depth|Container area|Container shape|Colour",
    "Which instrument measures air pressure?|Barometer|Ammeter|Voltmeter|Thermometer",
    "What is the unit of electric current?|Ampere|Volt|Ohm|Watt",
    "An ammeter is connected in?|Series|Parallel|Either way|Across a lamp",
    "A voltmeter is connected in?|Parallel|Series|Either way|Only to a cell",
    "What is the unit of resistance?|Ohm|Ampere|Volt|Coulomb",
    "Which device changes a.c. voltage?|Transformer|Diode|Resistor|Capacitor",
    "A diode lets current flow in?|One direction|Both directions|No direction|Pulses only",
    "Which of these is a semiconductor?|Silicon|Copper|Rubber|Glass",
    "Which radioactive emission has no charge?|Gamma ray|Alpha particle|Beta particle|Proton",
    "An alpha particle is the same as a?|Helium nucleus|Electron|Neutron|Photon",
    "Hooke's law relates a spring's extension to?|Force|Time|Temperature|Volume",
    "Light energy comes in packets called?|Photons|Electrons|Protons|Neutrons",
    "Archimedes' principle is about the?|Buoyant force|Friction force|Magnetic force|Heat flow",
    "Bernoulli: faster moving fluid has?|Lower pressure|Higher pressure|Same pressure|Zero pressure",
    "Pascal's principle is used in a?|Hydraulic jack|Thermometer|Compass|Torch",
    "A vector quantity has magnitude and?|Direction|Mass|Colour|Time",
    "Weight is the force due to?|Gravity|Friction|Magnetism|Air",
    "Returning to the original shape after stretching is?|Elasticity|Plasticity|Pressure|Inertia",
    "A manometer is used to measure?|Gas pressure|Current|Temperature|Mass",
    "Atmospheric pressure at sea level is about?|100 000 Pa|1 000 Pa|10 Pa|1 Pa",
    "Going up a mountain, air pressure?|Decreases|Increases|Stays the same|Doubles",
    "Aeroplane wings get lift from?|Bernoulli's principle|Pascal's principle|Hooke's law|Ohm's law",
    "A ship floats because of?|Buoyant force|Friction|Magnetism|Electricity",
    "What is the unit of potential difference?|Volt|Ampere|Ohm|Watt",
    "Ohm's law: V = ?|IR|I/R|R/I|I + R",
    "What is the unit of electrical power?|Watt|Volt|Joule|Ohm",
    "A fuse protects a circuit by?|Melting|Glowing|Storing charge|Cooling",
    "A wire carrying current produces a?|Magnetic field|Sound|Light only|Pressure",
    "An electric motor changes electrical energy into?|Kinetic energy|Heat only|Light|Chemical energy",
    "A generator works by electromagnetic?|Induction|Diffusion|Evaporation|Friction",
    "An LED is a type of?|Diode|Resistor|Transformer|Fuse",
    "Beta particles are fast-moving?|Electrons|Protons|Neutrons|Photons",
    "Which emission is stopped by a sheet of paper?|Alpha|Beta|Gamma|X-ray",
    "Nuclear power stations use nuclear?|Fission|Fusion|Combustion|Friction",
    "The Sun's energy comes from nuclear?|Fusion|Fission|Combustion|Decay",
    // MEDIUM
    "5 N and 3 N act in opposite directions. Resultant?|2 N|8 N|15 N|0 N",
    "3 N and 4 N act at right angles. Resultant?|5 N|7 N|1 N|12 N",
    "Spring constant 20 N/m, extension 0.1 m. Force?|2 N|200 N|0.5 N|20 N",
    "Pressure in a liquid, P = ?|h x density x g|m x g|F x A|V / I",
    "A 1000 N force acts on 2 m2. Pressure?|500 Pa|2000 Pa|1000 Pa|0.002 Pa",
    "Boyle's law: at fixed temperature, P x V is?|Constant|Zero|Always rising|Always falling",
    "V = 12 V and R = 4 ohm. The current is?|3 A|48 A|0.33 A|16 A",
    "Two 6 ohm resistors in parallel. Total?|3 ohm|12 ohm|6 ohm|36 ohm",
    "Power of a 240 V, 2 A appliance?|480 W|120 W|242 W|0.008 W",
    "e.m.f. is the energy given per unit?|Charge|Time|Current|Resistance",
    "Fleming's left-hand rule gives the direction of?|Force|Induced current|Voltage|Resistance",
    "Direction of induced current is found using?|Right-hand rule|Left-hand rule|Ohm's law|Hooke's law",
    "A step-up transformer has more turns on the?|Secondary coil|Primary coil|Iron core|Both equally",
    "Thermionic emission releases?|Electrons|Protons|Neutrons|Photons",
    "A transistor can be used as an?|Amplifier|Transformer|Battery|Fuse",
    "Half-life is the time for activity to?|Halve|Double|Become zero|Stay the same",
    "Nuclear fission splits a?|Heavy nucleus|Light nucleus|Electron|Molecule",
    "The energy of one photon, E = ?|hf|mc2|mgh|IV",
    "The photoelectric effect shows light acts as?|Particles|Waves only|Sound|Heat",
    "Brighter light in the photoelectric effect gives more?|Electrons|Electron energy|Threshold|Work function",
    "Mass 2 kg, resultant force 10 N. Acceleration?|5 m/s2|20 m/s2|0.2 m/s2|12 m/s2",
    "A spring stretches 2 cm with 4 N. With 8 N?|4 cm|2 cm|8 cm|16 cm",
    "A lift moves up at constant speed. Resultant force?|0 N|Its weight|Upwards|Downwards",
    "Pressure at 5 m deep compared with 10 m deep?|Half|Double|The same|4 times",
    "A gas is heated in a fixed volume. Its pressure?|Increases|Decreases|Stays same|Becomes zero",
    "A drinking straw works because of?|Air pressure|Gravity only|Magnetism|Friction",
    "Buoyant force equals the weight of the?|Fluid displaced|Object|Container|Air above it",
    "A 2 ohm and a 3 ohm resistor in series. Total?|5 ohm|1.2 ohm|6 ohm|1 ohm",
    "A current of 2 A flows for 10 s. Charge?|20 C|5 C|0.2 C|12 C",
    "A thicker wire of the same metal has resistance?|Lower|Higher|The same|Zero",
    "A 100 W lamp is on for 10 s. Energy used?|1000 J|10 J|110 J|0.1 J",
    "A motor spins faster with a?|Larger current|Smaller current|Weaker magnet|Smaller coil",
    "Pushing a magnet faster into a coil makes current?|Larger|Smaller|Zero|Reverse only",
    "Lenz's law: induced current opposes the?|Change causing it|Battery|Resistance|Light",
    "Np = 100, Ns = 500, Vp = 12 V. Vs = ?|60 V|2.4 V|12 V|600 V",
    "Cathode rays are streams of?|Electrons|Protons|Light|Neutrons",
    "Rectification changes?|a.c. to d.c.|d.c. to a.c.|High to low V|Heat to light",
    "Which emission is the most penetrating?|Gamma|Alpha|Beta|Proton",
    "Energy from fission comes from a loss of?|Mass|Charge|Electrons|Volume",
    "The work function is the minimum energy to?|Free an electron|Heat a metal|Make a photon|Split a nucleus",
    // HARD
    "10 N at 30 deg above horizontal. Horizontal part?|8.66 N|5 N|10 N|17.3 N",
    "20 N weight on a 30 deg slope. Force along slope?|10 N|17.3 N|20 N|40 N",
    "Two identical springs (k each) in series. Total k?|k/2|2k|k|k squared",
    "Pressure at 10 m in water? (density 1000, g = 10)|100 000 Pa|10 000 Pa|1 000 Pa|1 000 000 Pa",
    "Hydraulic jack, piston areas 1 : 50. 10 N input gives?|500 N|50 N|10 N|0.2 N",
    "An object floats. The buoyant force equals its?|Weight|Volume|Density|Surface area",
    "e.m.f. 3 V, r = 1 ohm, R = 2 ohm. The current is?|1 A|1.5 A|3 A|0.5 A",
    "e.m.f. 3 V, I = 1 A, r = 1 ohm. Terminal voltage?|2 V|3 V|4 V|1 V",
    "A wire's length doubles. Its resistance?|Doubles|Halves|Stays same|Quadruples",
    "A 1 kW heater is used for 3 h. Energy used?|3 kWh|0.33 kWh|3000 kWh|1 kWh",
    "240 V to 12 V. Primary has 1000 turns. Secondary?|50 turns|20 000 turns|500 turns|12 turns",
    "Why is a transformer core laminated?|Cut eddy currents|Add resistance|Add weight|Store charge",
    "Power is sent at high voltage to reduce?|Power loss|Frequency|Magnetic field|Cable length",
    "Full-wave bridge rectifier uses how many diodes?|4|1|2|3",
    "IC = 100 mA and IB = 1 mA. Current gain?|100|101|99|0.01",
    "Half-life 2 days. Fraction left after 6 days?|1/8|1/6|1/4|1/3",
    "Alpha decay lowers the nucleon number by?|4|2|1|0",
    "In beta decay a neutron changes into a?|Proton|Alpha particle|Photon|Neutrino",
    "Einstein: hf = W + ?|Max kinetic energy|mc2|Work done|Potential energy",
    "Electrons are emitted only above the?|Threshold frequency|Wavelength limit|Intensity limit|Speed of light",
    "6 N east and 8 N north act together. Resultant?|10 N|14 N|2 N|48 N",
    "Elastic energy: k = 200 N/m, x = 0.1 m?|1 J|2 J|20 J|10 J",
    "Two identical springs (k each) in parallel. Total k?|2k|k/2|k|k squared",
    "Gas at 100 kPa, 2 L is squeezed to 1 L. New pressure?|200 kPa|50 kPa|100 kPa|400 kPa",
    "Gas at 300 K, 100 kPa, fixed volume, heated to 600 K?|200 kPa|50 kPa|100 kPa|300 kPa",
    "0.5 m3 block fully under water. Buoyant force? (g = 10)|5000 N|500 N|50 N|50 000 N",
    "20 N on a 0.01 m2 piston. Pressure?|2000 Pa|0.2 Pa|200 Pa|20 Pa",
    "Three 3 ohm resistors in parallel. Total?|1 ohm|9 ohm|3 ohm|0.33 ohm",
    "Resistance of a 60 W, 240 V lamp?|960 ohm|4 ohm|14 400 ohm|0.25 ohm",
    "Short circuit: e.m.f. 1.5 V, r = 0.5 ohm. Current?|3 A|0.75 A|1.5 A|0.33 A",
    "At 50 sen per kWh, a 2 kW heater for 5 h costs?|RM5.00|RM10.00|RM2.50|RM1.00",
    "Transformer: 100 W in, 80 W out. Efficiency?|80%|125%|20%|8%",
    "Ideal transformer: Vp 240 V, Ip 0.5 A, Vs 12 V. Is?|10 A|0.025 A|0.5 A|20 A",
    "Force on a wire: B = 0.5 T, I = 2 A, L = 0.1 m?|0.1 N|1 N|10 N|0.01 N",
    "A silicon transistor switch turns on with base voltage?|Above about 0.7 V|0 V|Negative|Above 240 V",
    "A capacitor in a rectifier circuit is used to?|Smooth the output|Raise voltage|Block d.c.|Make a.c.",
    "U-238 gives off an alpha particle. New nucleon number?|234|238|236|242",
    "Energy from 0.001 kg mass loss? (c = 3 x 10^8 m/s)|9 x 10^13 J|3 x 10^5 J|9 x 10^16 J|3 x 10^11 J",
    "Higher frequency light gives photons with?|More energy|Less energy|Same energy|No energy",
    "de Broglie wavelength = ?|h / p|p / h|hf|mc2",
]

// Chemistry: Redox, Carbon Compounds, Thermochemistry, Polymers, Consumer and Industrial Chemistry
const CHEMISTRY = [
    // EASY
    "Oxidation is the loss of?|Electrons|Protons|Neutrons|Mass",
    "Reduction is the gain of?|Electrons|Oxygen|Protons|Neutrons",
    "Rusting of iron needs water and?|Oxygen|Nitrogen|Hydrogen|Neon",
    "Which cell turns chemical energy into electricity?|Voltaic cell|Electrolytic cell|Solar cell|Fuel tank",
    "Organic compounds always contain?|Carbon|Iron|Sodium|Chlorine",
    "General formula of alkanes?|CnH2n+2|CnH2n|CnH2n-2|CnH2n+1OH",
    "The first member of the alkanes is?|Methane|Ethane|Ethene|Propane",
    "The functional group of alcohols is?|Hydroxyl -OH|Carboxyl -COOH|C=C bond|Ester group",
    "Ethanol is made from glucose by?|Fermentation|Combustion|Electrolysis|Neutral~isation",
    "A reaction that releases heat is?|Exothermic|Endothermic|Neutral|Reversible",
    "Ammonium nitrate dissolving in water feels?|Cold|Hot|No change|Sticky",
    "Polymers are made of small units called?|Monomers|Isomers|Ions|Isotopes",
    "The monomer of natural rubber is?|Isoprene|Ethene|Glucose|Styrene",
    "Polythene is made from?|Ethene|Propene|Chloroethene|Styrene",
    "Soap is made by heating fat with?|Sodium hydroxide|Hydrochloric acid|Sugar|Ethanol",
    "Which is a common food preservative?|Salt|Soap|Rubber|Petrol",
    "A medicine that relieves pain is an?|Analgesic|Antibiotic|Antacid|Antiseptic",
    "Antibiotics are used to kill?|Bacteria|Viruses|Dust|Allergens",
    "Using particles of 1 to 100 nm is?|Nano~technology|Bio~technology|Electrolysis|Fermentation",
    "Green technology aims to reduce?|Pollution|Profit|Recycling|Plants",
    "An oxidising agent causes another substance to be?|Oxidised|Reduced|Melted|Neutralised",
    "A reducing agent will?|Lose electrons|Gain electrons|Gain protons|Lose neutrons",
    "Electrolysis uses electricity to?|Break down compounds|Make light|Freeze water|Make sound",
    "The positive electrode in electrolysis is the?|Anode|Cathode|Electrolyte|Salt bridge",
    "Silver plating a spoon: the spoon is the?|Cathode|Anode|Electrolyte|Salt bridge",
    "Alkenes contain a carbon-carbon?|Double bond|Single bond only|Triple bond only|Ionic bond",
    "The general formula of alkenes is?|CnH2n|CnH2n+2|CnH2n-2|CnH2n+1OH",
    "Complete combustion of a hydrocarbon gives CO2 and?|Water|Hydrogen|Carbon|Oxygen",
    "The functional group of carboxylic acids is?|-COOH|-OH|C=C|-COO-",
    "Vinegar contains?|Ethanoic acid|Ethanol|Methane|Ester",
    "The heat change of a reaction is called the?|Enthalpy change|Rate|Yield|Equilibrium",
    "Burning fuel is an example of an?|Exothermic reaction|Endothermic reaction|Electrolysis|Neutral~isation",
    "Photosynthesis is?|Endothermic|Exothermic|Neutral|Electrolysis",
    "Nylon and polyester are?|Synthetic polymers|Natural polymers|Metals|Ceramics",
    "Starch, protein and cellulose are?|Natural polymers|Synthetic polymers|Alloys|Monomers",
    "Plastics that microbes cannot break down are?|Non-bio~degradable|Bio~degradable|Natural|Soluble",
    "Detergents are made mainly from?|Petroleum|Animal fat only|Sugar|Salt",
    "Antacids are used to treat?|Excess stomach acid|Headache|Bacteria|Allergies",
    "Antioxidants in food prevent?|Oxidation of fats|Bacteria growth|Melting|Colour change",
    "Nanoparticles are measured in?|Nanometres|Metres|Centimetres|Kilometres",
    // MEDIUM
    "Zn + Cu2+ gives Zn2+ + Cu. Zinc is?|Oxidised|Reduced|Unchanged|A catalyst",
    "An oxidising agent will?|Gain electrons|Lose electrons|Lose protons|Gain neutrons",
    "Oxidation number of oxygen in H2O?|-2|+2|0|-1",
    "Oxidation number of Mn in KMnO4?|+7|+4|+2|+6",
    "In electrolysis, oxidation happens at the?|Anode|Cathode|Electrolyte|Wire",
    "A more negative E0 value means a stronger?|Reducing agent|Oxidising agent|Acid|Alkali",
    "Ethene decolourises bromine water by?|Addition|Substitution|Combustion|Fermentation",
    "Alkanes react with chlorine in light by?|Substitution|Addition|Hydration|Polymer~isation",
    "Alcohol + carboxylic acid forms an?|Ester|Alkene|Alkane|Ether",
    "Esters usually have a?|Sweet fruity smell|Sour taste|Rotten smell|Blue colour",
    "Isomers have the same molecular formula but different?|Structure|Number of atoms|Molar mass|Elements",
    "Heat of neutralisation, strong acid + strong alkali?|-57 kJ/mol|+57 kJ/mol|-100 kJ/mol|0 kJ/mol",
    "For an endothermic reaction, delta H is?|Positive|Negative|Zero|Always -57",
    "Heat of combustion of alcohols rises with more?|Carbon atoms|Oxygen gas|Water|Heat loss",
    "Nylon is made by which polymerisation?|Condensation|Addition|Vulcan~isation|Cracking",
    "Vulcanised rubber is stronger because of?|Sulphur cross-links|Water|More monomers|Air bubbles",
    "PVC is made from the monomer?|Chloroethene|Ethene|Propene|Styrene",
    "Which cleaning agent forms scum in hard water?|Soap|Detergent|Bleach|Enzyme",
    "Monosodium glutamate (MSG) is a?|Flavouring|Preservative|Antioxidant|Thickener",
    "Paracetamol is an example of an?|Analgesic|Antibiotic|Antacid|Antiseptic",
    "Oxidation number of Cu in CuO?|+2|+1|0|-2",
    "Oxidation number of an uncombined element is?|0|+1|-1|+2",
    "In a voltaic cell, electrons flow out of the?|Negative terminal|Positive terminal|Salt bridge|Electrolyte",
    "A salt bridge in a cell is used to?|Complete the circuit|Store electrons|Make heat|Add metal",
    "Electrolysis of molten NaCl. Product at the cathode?|Sodium|Chlorine|Hydrogen|Oxygen",
    "Which metal displaces copper from CuSO4 solution?|Zinc|Silver|Gold|Platinum",
    "Rusting happens faster in?|Salt water|Oil|Paint|Dry air",
    "Ethene + steam (with a catalyst) gives?|Ethanol|Ethane|Ethanoic acid|Methanol",
    "Ethene + hydrogen (nickel catalyst) gives?|Ethane|Ethanol|Methane|Ethyne",
    "The name of C3H7OH is?|Propanol|Propane|Propene|Butanol",
    "Carboxylic acid + magnesium gives a salt and?|Hydrogen|Oxygen|Water only|CO2",
    "Alkenes burn with a sootier flame because they have more?|Carbon by mass|Hydrogen|Oxygen|Water",
    "Zinc added to CuSO4 solution. The temperature?|Rises|Falls|Stays the same|Freezes",
    "Heat of precipitation is for forming a?|Precipitate|Gas|Polymer|Metal",
    "Energy profile: products lower than reactants means?|Exothermic|Endothermic|Neutral|Reversible",
    "Vulcanisation adds which element to rubber?|Sulphur|Nitrogen|Chlorine|Carbon",
    "Polythene is made by which polymerisation?|Addition|Condensation|Fermentation|Electrolysis",
    "The tail of a soap particle dissolves in?|Grease|Water|Salt|Acid",
    "Pesticides that kill weeds are called?|Herbicides|Fungicides|Insecticides|Antibiotics",
    "Lecithin, which stops oil and water separating, is an?|Emulsifier|Preservative|Dye|Antioxidant",
    // HARD
    "Oxidation number of Cr in K2Cr2O7?|+6|+3|+7|+12",
    "Fe2+ changing to Fe3+ is?|Oxidation|Reduction|Neutral~isation|Decom~position",
    "Electrolysis of dilute H2SO4 (carbon). Gas at anode?|Oxygen|Hydrogen|Sulphur dioxide|Chlorine",
    "Purifying copper: the impure copper is the?|Anode|Cathode|Electrolyte|Salt bridge",
    "In the blast furnace, iron oxide is reduced by?|Carbon monoxide|Hydrogen|Chlorine|Nitrogen",
    "Sacrificial protection of iron uses?|Magnesium|Copper|Lead|Silver",
    "Mg and Cu voltaic cell. The negative terminal is?|Magnesium|Copper|Both|Neither",
    "The name of CH3CH2COOH is?|Propanoic acid|Ethanoic acid|Propanol|Butanoic acid",
    "Ethanol + acidified KMnO4 gives?|Ethanoic acid|Ethene|Ethane|Ethyl ethanoate",
    "Dehydration of ethanol gives?|Ethene|Ethane|Ethanoic acid|Methanol",
    "Ethanol + ethanoic acid gives?|Ethyl ethanoate|Methyl ethanoate|Ethyl methanoate|Propanol",
    "How many structural isomers does butane have?|2|1|3|4",
    "50 g water warms by 5 C (c = 4.2 J/g C). Heat?|1050 J|210 J|250 J|21 J",
    "Ethanoic acid + NaOH. Heat of neutralisation is?|Below 57 kJ/mol|Above 57 kJ/mol|Exactly 57|Zero",
    "Fuel value is the energy released per?|Gram of fuel|Mole of oxygen|Litre of water|Second",
    "Latex coagulates when it is mixed with?|Acid|Ammonia|Water|Sugar",
    "Ammonia is added to latex to?|Stop coagulation|Make it harder|Change colour|Speed it up",
    "Which of these is a thermoset plastic?|Bakelite|Polythene|PVC|Nylon",
    "Hydrogenation of vegetable oil uses the catalyst?|Nickel|Iron|Copper|Zinc",
    "Detergents work in hard water because their salts are?|Soluble|Insoluble|Acidic|Coloured",
    "Oxidation number of S in H2SO4?|+6|+4|-2|+2",
    "Cu2+ + 2e- -> Cu is an example of?|Reduction|Oxidation|Neutral~isation|Displacement",
    "E0: Zn -0.76 V, Cu +0.34 V. Cell voltage?|1.10 V|0.42 V|-1.10 V|0.34 V",
    "Electrolysis of CuSO4 with copper electrodes. Anode mass?|Decreases|Increases|Stays the same|Doubles",
    "Electrolysis of concentrated NaCl. Gas at the anode?|Chlorine|Oxygen|Hydrogen|Nitrogen",
    "Aluminium is extracted from its oxide by?|Electrolysis|Carbon reduction|Heating alone|Fermentation",
    "Acidified dichromate turns orange to green when it is?|Reduced|Oxidised|Diluted|Cooled",
    "The functional group of esters is?|-COO-|-COOH|-OH|C=C",
    "The name of CH3COOC2H5 is?|Ethyl ethanoate|Methyl propanoate|Ethyl methanoate|Propyl ethanoate",
    "How many structural isomers does C5H12 have?|3|2|4|5",
    "Which alcohol oxidises to propanoic acid?|Propan-1-ol|Propane|Propene|Ethanol",
    "0.02 mol methanol burnt gives 14.5 kJ. Heat of combustion?|-725 kJ/mol|-290 kJ/mol|-14.5 kJ/mol|+725 kJ/mol",
    "2730 J released forming 0.05 mol water. Delta H?|-54.6 kJ/mol|-136 kJ/mol|-2.73 kJ/mol|+54.6 kJ/mol",
    "Breaking chemical bonds is?|Endothermic|Exothermic|Neutral|Instant",
    "Thermoplastics can be?|Remoulded by heating|Never melted|Only used once|Vulcanised",
    "Elastomers such as rubber are polymers that?|Stretch and recover|Never bend|Conduct electricity|Dissolve in water",
    "Condensation polymerisation releases small molecules like?|Water|Oxygen|Carbon|Helium",
    "Soap is the sodium salt of a?|Fatty acid|Mineral acid|Alcohol|Ester",
    "Graphene is a nanomaterial made of?|Carbon|Silicon|Gold|Copper",
    "Electrocoagulation of wastewater uses electrodes of?|Carbon or copper|Gold|Plastic|Glass",
]

// Biology: Plant tissues to Genetic Technology (chapters 1-13)
const BIOLOGY = [
    // EASY
    "Plant tissue that divides to make new cells?|Meristem|Xylem|Phloem|Epidermis",
    "Which tissue carries water in plants?|Xylem|Phloem|Cortex|Pith",
    "Which tissue carries sugar in plants?|Phloem|Xylem|Cuticle|Stoma",
    "Pores on leaves for gas exchange are?|Stomata|Roots|Petals|Veins",
    "The green pigment that absorbs light is?|Chlorophyll|Haemoglobin|Melanin|Keratin",
    "Photosynthesis produces glucose and?|Oxygen|Carbon dioxide|Nitrogen|Methane",
    "Loss of water vapour from leaves is?|Trans~piration|Respiration|Digestion|Excretion",
    "Plant growth towards light is?|Photo~tropism|Geotropism|Hydrotropism|Thigmo~tropism",
    "Part of a flower that makes pollen?|Anther|Stigma|Ovary|Petal",
    "Transfer of pollen to the stigma is?|Pollination|Fertil~isation|Germination|Dispersal",
    "Plants adapted to dry habitats are?|Xerophytes|Hydrophytes|Mesophytes|Halophytes",
    "The variety of living things in an area is?|Biodiversity|An ecosystem|A habitat|A niche",
    "Organisms that make their own food are?|Producers|Consumers|Decomposers|Parasites",
    "Organisms that break down dead matter are?|Decomposers|Producers|Herbivores|Predators",
    "The main greenhouse gas from burning fuel?|Carbon dioxide|Oxygen|Nitrogen|Argon",
    "Units of inheritance on chromosomes are?|Genes|Cells|Tissues|Organs",
    "How many chromosomes in a human body cell?|46|23|44|48",
    "Differences between members of a species?|Variation|Evolution|Pollution|Adaptation",
    "Using living things to make products is?|Bio~technology|Geology|Astronomy|Metallurgy",
    "A sudden change in DNA is a?|Mutation|Variation|Adaptation|Hybrid",
    "The waxy layer that cuts water loss from a leaf?|Cuticle|Stoma|Xylem|Vein",
    "Photosynthesis takes place in the?|Chloroplast|Nucleus|Mito~chondrion|Vacuole",
    "Which gas do leaves take in for photosynthesis?|Carbon dioxide|Oxygen|Nitrogen|Helium",
    "Plants absorb water mainly through their?|Root hairs|Leaves|Flowers|Stems",
    "Organisms that make food from sunlight are?|Autotrophs|Heterotrophs|Parasites|Saprophytes",
    "Part of a flower that receives pollen?|Stigma|Anther|Filament|Petal",
    "After fertilisation, the ovary becomes the?|Fruit|Seed|Flower|Leaf",
    "After fertilisation, the ovule becomes the?|Seed|Fruit|Petal|Root",
    "Plants that live in water are called?|Hydrophytes|Xerophytes|Halophytes|Mesophytes",
    "A cactus stores water mainly in its?|Stem|Flower|Spines|Leaves",
    "The place where an organism lives is its?|Habitat|Niche|Population|Community",
    "All organisms of one species in an area form a?|Population|Community|Ecosystem|Habitat",
    "Animals that eat only plants are?|Herbivores|Carnivores|Omnivores|Decomposers",
    "Clearing forests on a large scale is?|Defor~estation|Affor~estation|Recycling|Conservation",
    "Reduce, reuse and recycle helps to?|Cut waste|Raise pollution|Burn more fuel|Cut more trees",
    "Different forms of the same gene are called?|Alleles|Chromosomes|Cells|Nuclei",
    "A trait shown when just one allele is present is?|Dominant|Recessive|Mutant|Hybrid",
    "The sex chromosomes of a human male are?|XY|XX|YY|X only",
    "Blood group shows which type of variation?|Dis~continuous|Continuous|Mutation|Hybrid",
    "GMO stands for genetically modified?|Organism|Oxygen|Orange|Ovary",
    // MEDIUM
    "Primary growth increases a plant's?|Length|Girth|Leaf colour|Bark",
    "Secondary growth comes from the?|Vascular cambium|Apical meristem|Stomata|Root hairs",
    "Palisade mesophyll cells contain many?|Chloroplasts|Nuclei|Vacuoles|Cell walls",
    "The light reaction of photosynthesis is in the?|Grana|Stroma|Nucleus|Cytoplasm",
    "Guard cells open stomata when they?|Take in water|Lose water|Die|Divide",
    "Macronutrient needed to make chlorophyll?|Magnesium|Iron|Copper|Zinc",
    "Water is pulled up the xylem mainly by?|Trans~piration|Gravity|Phloem pressure|Photo~synthesis",
    "Transport of sugar in phloem is called?|Trans~location|Trans~piration|Osmosis|Guttation",
    "Plant hormone that causes cell elongation?|Auxin|Ethylene|Insulin|Adrenaline",
    "The hormone ethylene helps fruits to?|Ripen|Grow roots|Photo~synthesise|Close stomata",
    "Fertilisation in flowering plants is?|Double|Single|External|Asexual",
    "Mangrove roots that grow upwards for air?|Pneumato~phores|Tap roots|Root hairs|Tubers",
    "Naming species with two names is?|Binomial|Trinomial|Kingdom|Phylum",
    "Energy in a food chain comes first from the?|Sun|Herbivore|Decomposer|Top carnivore",
    "Relationship where both organisms benefit?|Mutualism|Parasitism|Commensalism|Predation",
    "Nitrogen-fixing bacteria live in root nodules of?|Legumes|Grasses|Ferns|Mosses",
    "Eutrophication is caused by too many?|Nutrients|Fish|Rocks|Clouds",
    "Cross Tt x Tt. Ratio of tall to short?|3 : 1|1 : 1|1 : 2 : 1|All tall",
    "Blood group with no antigens on red cells?|O|A|B|AB",
    "Variation like height, with a range of values?|Continuous|Dis~continuous|Mutation|Hybrid",
    "Spongy mesophyll has air spaces for?|Gas exchange|Storing water|Support|Making pollen",
    "Which can limit the rate of photosynthesis?|Light intensity|Soil colour|Wind direction|Leaf shape",
    "Starch in a leaf is tested with?|Iodine solution|Benedict's solution|Biuret reagent|Water",
    "Pitcher plants trap insects to get extra?|Nitrogen|Oxygen|Water|Sunlight",
    "Transpiration is faster when it is?|Hot|Humid|Dark|Still and cold",
    "A potometer measures the rate of?|Water uptake|Photo~synthesis|Respiration|Growth",
    "Roots growing towards water show?|Hydrotropism|Photo~tropism|Thigmo~tropism|Pollination",
    "The pollen tube grows down to the?|Ovule|Anther|Petal|Sepal",
    "Thick cuticle and sunken stomata help plants in?|Dry habitats|Water|Shade|Cold rivers",
    "In the five-kingdom system, mushrooms belong to?|Fungi|Plantae|Monera|Protista",
    "A dichotomous key is used to?|Identify organisms|Measure growth|Count cells|Test starch",
    "An organism that lives on a host and harms it is a?|Parasite|Mutualist|Producer|Decomposer",
    "A food web is made of many linked?|Food chains|Habitats|Kingdoms|Ecosystems",
    "Quadrats are used to estimate the?|Population of plants|Air pressure|Rainfall|Soil pH",
    "Acid rain is caused mainly by?|Sulphur dioxide|Oxygen|Nitrogen gas|Water vapour",
    "An example of green technology in transport?|Electric vehicles|Diesel buses|Petrol cars|Coal trains",
    "Genotype tt means the plant is?|Homozygous recessive|Heterozygous|Homozygous dominant|Mutant",
    "Cross Tt x tt. Ratio of tall to short?|1 : 1|3 : 1|1 : 2 : 1|All tall",
    "The sex of a baby is decided by the?|Sperm|Egg|Mother|Placenta",
    "Crossing over happens during?|Meiosis|Mitosis|Fertil~isation|Germination",
    // HARD
    "The cork cambium produces?|Cork cells|Xylem|Phloem|Leaves",
    "The growth curve of an annual plant is?|Sigmoid|Linear|Exponential|Stepwise",
    "Light reaction products used in the dark reaction?|ATP and NADPH|Glucose and O2|CO2 and water|Starch",
    "At the compensation point, photosynthesis equals?|Respiration|Zero|Trans~piration|Maximum rate",
    "Stomata close on very hot days to reduce?|Water loss|CO2 uptake|Light|Growth",
    "Root pressure can be seen as?|Guttation|Wilting|Plasmolysis|Trans~location",
    "Which phloem cells have no nucleus when mature?|Sieve tubes|Companion cells|Guard cells|Root hairs",
    "Roots growing downwards is controlled by uneven?|Auxin|Light|Water|Ethylene",
    "The endosperm nucleus is formed from sperm and?|2 polar nuclei|Egg cell|Pollen tube|Stigma",
    "Halophytes are plants adapted to?|Salty soil|Deserts only|Snow|Deep shade",
    "Which kingdom has prokaryotic cells?|Monera|Protista|Fungi|Plantae",
    "About how much energy passes to the next level?|10%|50%|90%|1%",
    "Biochemical oxygen demand (BOD) is high when water is?|Polluted|Clean|Cold|Fast flowing",
    "The ozone layer is damaged mainly by?|CFCs|Carbon dioxide|Oxygen|Water vapour",
    "Mendel: alleles separate during?|Meiosis|Mitosis|Fertil~isation|Germination",
    "Colour blindness is linked to which chromosome?|X|Y|21|1",
    "Down syndrome: an extra copy of chromosome?|21|13|18|X",
    "Enzymes that cut DNA at set places are?|Restriction enzymes|Amylase|Lipase|Pepsin",
    "Human insulin is mass-produced using modified?|Bacteria|Viruses|Algae|Worms",
    "DNA fingerprinting is used in?|Forensics|Pollination|Irrigation|Weather forecasts",
    "Collenchyma gives support with walls thickened at the?|Corners|Centre|Nucleus|Vacuole",
    "Sclerenchyma cell walls are strengthened by?|Lignin|Starch|Water|Chlorophyll",
    "Annual rings in a woody stem are formed by?|Secondary growth|Primary growth|Pollination|Photo~synthesis",
    "The Calvin cycle fixes carbon dioxide in the?|Stroma|Grana|Nucleus|Cytoplasm",
    "Photolysis of water in the light reaction releases?|Oxygen|Carbon dioxide|Glucose|Nitrogen",
    "K+ ions move into guard cells, so water?|Enters by osmosis|Leaves the cells|Evaporates|Freezes",
    "Cohesion between water molecules helps?|Xylem transport|Phloem loading|Pollination|Seed dispersal",
    "Removing a ring of phloem from a stem causes swelling?|Above the ring|Below the ring|In the roots|Nowhere",
    "The hormone abscisic acid causes?|Stomata to close|Fruit to ripen|Cells to elongate|Roots to grow",
    "The hormone gibberellin promotes?|Seed germination|Leaf fall|Stomata closing|Fruit rotting",
    "The endosperm of flowering plants is?|Triploid|Diploid|Haploid|Tetraploid",
    "Mangrove seeds that sprout on the parent tree are?|Viviparous|Dormant|Parasitic|Aquatic",
    "A pyramid of numbers is inverted when the producer is a?|Large tree|Grass|Algae|Moss",
    "Nitrifying bacteria convert ammonium compounds to?|Nitrates|Nitrogen gas|Proteins|Urea",
    "Denitrifying bacteria release?|Nitrogen gas|Nitrates|Oxygen|Ammonia",
    "Thermal pollution of rivers lowers dissolved?|Oxygen|Salt|Nitrogen|Sugar",
    "A test cross uses a parent that is?|Homozygous recessive|Heterozygous|Homozygous dominant|Mutant",
    "Carrier mother, normal father. Sons with haemophilia?|50%|0%|25%|100%",
    "Gene therapy aims to?|Replace faulty genes|Remove chromosomes|Clone animals|Make vaccines",
    "In genetic engineering, plasmids are used as?|Vectors|Enzymes|Antibodies|Hormones",
]

const SUBJECTS = ["Math", "Physics", "Chemistry", "Biology"]
const PER_LEVEL = 40
function bankOf(subject: number): string[] {
    if (subject == 0) return MATH
    if (subject == 1) return PHYSICS
    if (subject == 2) return CHEMISTRY
    return BIOLOGY
}

// =====================================================================
//  PLAYER (student)
// =====================================================================

const ANSWER_RESEND_MS = 250
const LINK_MS = 1500

const NAME = 0, WAIT = 1, ASK = 2, REVEAL = 3, END = 4

// ---------- nickname (remembered between power-ups) ----------
let myName = cleanName(settings.exists("q_name") ? settings.readString("q_name") : "", PLAYER)
let nameChars: number[] = []
for (let i = 0; i < NAME_LEN; i++) nameChars.push(NAME_CHARS.indexOf(myName.charAt(i)))
let cursor = 0

let state = NAME
let paused = false
let curQ = 0
let total = 0
let subject = -1
let qId = -1
let labels = ["", "", "", ""]
let haveQuestion = false
let haveOptions = false
let timeLeft = 0
let lastTick = -1
let selected = 0
let myChoice = -1
let confirmed = false
let correctIdx = -1
let resultSound = false
let lastHeard = -100000
let rosterMask = 0, activeMask = 0, teamMode = 0, lockMask = 0
let scores: number[] = []
let streaks: number[] = []
let names: string[] = []
for (let p = 0; p <= MAX_PLAYERS; p++) { scores.push(0); streaks.push(0); names.push(cleanName("", p)) }
let scoreBefore = 0
let streakBefore = 0

function inQuiz() { return (rosterMask & (1 << (PLAYER - 1))) != 0 }
function linked() { return game.runtime() - lastHeard < LINK_MS }

function newQuestion(n: number) {
    curQ = n
    haveQuestion = false; haveOptions = false
    labels = ["", "", "", ""]
    selected = 0; myChoice = -1; confirmed = false; correctIdx = -1
    resultSound = false; lastTick = -1
    scoreBefore = scores[PLAYER]; streakBefore = streaks[PLAYER]
    state = ASK
}

function loadQuestion(perm: number[]) {
    const f = bankOf(subject)[qId].split("|")
    for (let i = 0; i < 4; i++) labels[i] = f[1 + perm[i]]
    prepare(f[0], labels)
    haveOptions = true
}

// ---------- buttons ----------
function canMove() { return state == ASK && myChoice < 0 && !paused && haveOptions }
controller.up.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == NAME) nameChars[cursor] = (nameChars[cursor] + 1) % NAME_CHARS.length
    else if (canMove() && selected >= 2) selected -= 2
})
controller.down.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == NAME) nameChars[cursor] = (nameChars[cursor] + NAME_CHARS.length - 1) % NAME_CHARS.length
    else if (canMove() && selected < 2) selected += 2
})
controller.up.onEvent(ControllerButtonEvent.Repeated, () => { if (state == NAME) nameChars[cursor] = (nameChars[cursor] + 1) % NAME_CHARS.length })
controller.down.onEvent(ControllerButtonEvent.Repeated, () => { if (state == NAME) nameChars[cursor] = (nameChars[cursor] + NAME_CHARS.length - 1) % NAME_CHARS.length })
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == NAME) cursor = Math.max(0, cursor - 1)
    else if (canMove() && selected % 2 == 1) selected -= 1
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == NAME) cursor = Math.min(NAME_LEN - 1, cursor + 1)
    else if (canMove() && selected % 2 == 0) selected += 1
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == NAME) {
        let typed = ""
        for (let i = 0; i < NAME_LEN; i++) typed += NAME_CHARS.charAt(nameChars[i])
        myName = cleanName(typed, PLAYER)
        settings.writeString("q_name", myName)
        state = WAIT
        sendHeartbeat()
    } else if (canMove()) {
        myChoice = selected
        music.thump.play()
        radio.sendValue("ans", PLAYER * 1000 + curQ * 10 + myChoice)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == WAIT) { cursor = 0; state = NAME }          // change nickname while waiting
})

// ---------- radio: send ----------
function sendHeartbeat() { radio.sendString("H" + PLAYER + ":" + myName) }
let nextBeat = 0
game.onUpdate(() => {
    const now = game.runtime()
    // heartbeat every 0.8 - 1.2 s; the random gap stops all players sending at the same moment
    if (now >= nextBeat) { if (state != NAME) sendHeartbeat(); nextBeat = now + randint(800, 1200) }
})
game.onUpdateInterval(ANSWER_RESEND_MS, () => {
    // keep sending until the master confirms it has our answer
    if (state == ASK && myChoice >= 0 && !confirmed) radio.sendValue("ans", PLAYER * 1000 + curQ * 10 + myChoice)
})

// ---------- radio: receive ----------
radio.onReceivedString((s: string) => {
    if (s.charAt(0) == "H") return                       // another player's heartbeat, not the teacher
    lastHeard = game.runtime()
    if (state == NAME) return
    const kind = s.charAt(0)
    const colon = s.indexOf(":")
    if (colon < 0) return
    const head = s.substr(1, colon - 1)
    const body = s.substr(colon + 1, s.length - colon - 1)
    if (kind == "P") { paused = true; return }
    if (kind == "N") {                                   // names of 2 players, e.g. players 3 and 4
        const first = parseInt(head)
        for (let i = 0; i < 2; i++) if (first + i <= MAX_PLAYERS) names[first + i] = cleanName(body.substr(i * NAME_LEN, NAME_LEN), first + i)
        return
    }
    paused = false
    if (kind == "W") {
        state = WAIT; curQ = 0; rosterMask = 0
        for (let p = 0; p <= MAX_PLAYERS; p++) { scores[p] = 0; streaks[p] = 0 }
    } else if (kind == "Q") {
        const hp = head.split("/")
        const n = parseInt(hp[0])
        total = parseInt(hp[1])
        if (n != curQ) newQuestion(n)
        if (state == ASK && !haveQuestion) {
            const b = body.split(",")
            subject = parseInt(b[0]); qId = parseInt(b[1])
            haveQuestion = true
        }
    } else if (kind == "O") {
        if (parseInt(head) == curQ && state == ASK && haveQuestion && !haveOptions) {
            const parts = body.split(",")
            loadQuestion([parseInt(parts[0]), parseInt(parts[1]), parseInt(parts[2]), parseInt(parts[3])])
        }
    } else if (kind == "R") {
        const n = parseInt(head)
        if (n != curQ) newQuestion(n)
        correctIdx = parseInt(body)
        state = REVEAL
        if (!resultSound && inQuiz()) {
            resultSound = true
            if (myChoice == correctIdx) music.baDing.play(); else music.powerDown.play()
        }
    } else if (kind == "E") {
        total = parseInt(body)
        if (state != END) music.magicWand.play()
        state = END
    }
})

radio.onReceivedValue((name: string, value: number) => {
    lastHeard = game.runtime()
    if (name == "t") {
        if (Math.idiv(value, 100) == curQ) {
            timeLeft = value % 100
            if (state == ASK && timeLeft <= 3 && timeLeft >= 1 && timeLeft != lastTick) { lastTick = timeLeft; music.knock.play() }
        }
    } else if (name == "lock") {
        if (Math.idiv(value, 1000) == curQ) {
            lockMask = value % 1000
            if ((lockMask & (1 << (PLAYER - 1))) != 0) confirmed = true
        }
    } else if (name == "pl") {
        rosterMask = value % 256
        activeMask = Math.idiv(value, 256) % 256
        teamMode = Math.idiv(value, 65536)
    } else if (name.charAt(0) == "s") {
        const p = parseInt(name.substr(1, 1))
        if (p >= 1 && p <= MAX_PLAYERS) { scores[p] = Math.idiv(value, 10); streaks[p] = value % 10 }
    }
})

// ---------- screens ----------
function rosterIds(): number[] {
    const ids: number[] = []
    for (let p = 1; p <= MAX_PLAYERS; p++) if ((rosterMask & (1 << (p - 1))) != 0) ids.push(p)
    return ids
}
function myRank(): number[] {
    const all: number[] = []
    for (const p of rosterIds()) all.push(scores[p])
    return [rankOf(scores[PLAYER], all), all.length]
}
function teamAvg(team: number): number {
    let sum = 0, n = 0
    for (const p of rosterIds()) if (teamOf(p) == team) { sum += scores[p]; n++ }
    return n == 0 ? 0 : Math.round(sum / n)
}

function drawName(t: Image) {
    t.fillRect(0, 0, 160, 120, ACCENT)
    centre(t, "Your name", 12, BG, image.font8)
    for (let i = 0; i < NAME_LEN; i++) {
        const x = 15 + i * 27
        t.fillRect(x, 32, 22, 34, i == cursor ? BG : ACCENT_LIGHT)
        centreIn(t, NAME_CHARS.charAt(nameChars[i]) == " " ? "_" : NAME_CHARS.charAt(nameChars[i]), x, 22, 41, i == cursor ? ACCENT : TEXT, BIG)
    }
    centre(t, "UP/DOWN change letter", 76, ACCENT_LIGHT, image.font5)
    centre(t, "LEFT/RIGHT move", 85, ACCENT_LIGHT, image.font5)
    footer(t, "A  Done", BG, ACCENT)
}

function drawWait(t: Image) {
    const team = teamOf(PLAYER)
    t.fillRect(0, 0, 160, 120, teamMode == 1 ? TEAM_COLOUR[team] : ACCENT)
    centre(t, shown(myName), 26, BG, BIG)
    if (teamMode == 1) centre(t, TEAM_NAME[team], 46, ACCENT_LIGHT, image.font8)
    centre(t, linked() ? "You're in!" : "Connecting...", 62, BG, image.font8)
    if (linked()) centre(t, "Wait for the teacher", 76, ACCENT_LIGHT, image.font5)
    centre(t, "B change name", 108, ACCENT_LIGHT, image.font5)
}

function drawAsk(t: Image) {
    header(t, shown(myName) + "  " + curQ + "/" + total, timeLeft)
    if (!haveOptions) { centre(t, "Get ready...", 50, MUTED, image.font8); return }
    drawQuestion(t)
    for (let i = 0; i < 4; i++) {
        if (myChoice < 0) tile(t, i, TILE[i], BG, i == selected)
        else tile(t, i, i == myChoice ? TILE[i] : LINE, i == myChoice ? BG : MUTED, i == myChoice)
    }
    if (paused) footer(t, "Paused", LINE, MUTED)
    else if (myChoice < 0) footer(t, "Press A to lock in", ACCENT, BG)
    else if (!confirmed) footer(t, "Sending...", ACCENT_LIGHT, ACCENT)
    else {
        const waiting = countBits(activeMask & ~lockMask)
        footer(t, waiting > 0 ? "Locked in - waiting for " + waiting : "Locked in", ACCENT_LIGHT, ACCENT)
    }
}

function drawReveal(t: Image) {
    const rk = myRank()
    const right = myChoice >= 0 && myChoice == correctIdx
    const fill = myChoice < 0 ? LINE : right ? OK : BAD
    const ink = myChoice < 0 ? TEXT : BG
    t.fillRect(0, 0, 160, 120, fill)
    centre(t, myChoice < 0 ? "Time's up" : right ? "Correct" : "Wrong", 14, ink, BIG)
    if (right) {
        const gain = scores[PLAYER] - scoreBefore
        if (gain > 0) centre(t, "+" + gain, 36, ink, BIG)
        if (streaks[PLAYER] >= 3) centre(t, streaks[PLAYER] + " in a row!  Streak bonus", 58, ink, image.font5)
    } else {
        if (correctIdx >= 0 && haveOptions) {
            const lines = wrap("Answer: " + labels[correctIdx], 25)
            for (let k = 0; k < Math.min(2, lines.length); k++) centre(t, lines[k], 38 + k * 10, ink, image.font8)
        }
        if (streakBefore >= 3) centre(t, "Streak lost", 62, ink, image.font5)
    }
    centre(t, "Score " + scores[PLAYER], 76, ink, image.font8)
    if (rk[1] > 0) centre(t, ordinal(rk[0]) + " of " + rk[1], 90, ink, image.font8)
}

function drawResults(t: Image) {
    const rk = myRank()
    const ids = rosterIds()
    ids.sort((a, b) => scores[b] != scores[a] ? scores[b] - scores[a] : a - b)
    const all: number[] = []
    for (const p of ids) all.push(scores[p])
    if (teamMode == 1) {
        const a = teamAvg(0), b = teamAvg(1), mine = teamOf(PLAYER)
        const won = (mine == 0 ? a > b : b > a)
        t.fillRect(0, 0, 160, 120, a == b ? ACCENT : won ? OK : TEAM_COLOUR[mine])
        centre(t, a == b ? "Teams draw!" : won ? TEAM_NAME[mine] + " wins!" : TEAM_NAME[mine == 0 ? 1 : 0] + " wins", 8, BG, image.font8)
        centre(t, "A " + a + "  -  B " + b, 20, BG, image.font8)
    } else {
        t.fillRect(0, 0, 160, 120, rk[0] == 1 ? OK : ACCENT)
        centre(t, rk[0] == 1 ? "Winner!" : "Final place", 12, BG, image.font8)
    }
    centre(t, ordinal(rk[0]), 32, BG, BIG)
    centre(t, "of " + rk[1] + "   " + scores[PLAYER] + " points", 52, BG, image.font8)
    for (let i = 0; i < Math.min(3, ids.length); i++) {
        const p = ids[i]
        const y = 70 + i * 12
        if (p == PLAYER) t.fillRect(24, y - 2, 112, 12, BG)
        const c = p == PLAYER ? ACCENT : BG
        t.print("" + rankOf(scores[p], all), 30, y, c, image.font8)
        t.print(p == PLAYER ? shown(myName) : shown(names[p]), 48, y, c, image.font8)
        const sc = "" + scores[p]
        t.print(sc, 130 - sc.length * 6, y, c, image.font8)
    }
}

scene.createRenderable(0, (t: Image, camera: scene.Camera) => {
    if (state == NAME) drawName(t)
    else if (state == WAIT) drawWait(t)
    else if (state == END) drawResults(t)
    else if (!inQuiz() && rosterMask != 0) {
        header(t, shown(myName), -1)
        centre(t, "Quiz in progress", 50, TEXT, image.font8)
        centre(t, "Join the next round", 64, MUTED, image.font8)
    }
    else if (state == ASK) drawAsk(t)
    else drawReveal(t)
    if (paused && state != NAME && state != WAIT && state != END) pausedBox(t, "Wait for the teacher")
})
