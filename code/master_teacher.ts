// =====================================================================
//  CLASS QUIZ - MASTER (teacher)   micro:bit V2 + Cytron ARCADE:BIT
//  Editor : https://arcade.makecode.com -> New Project -> JavaScript tab
//  Needs  : Extensions -> add "radio"
//  Players: player1_student.ts, player2_student.ts ... (up to 8), radio group 50
//
//  Setup    : UP/DOWN pick a tile, LEFT/RIGHT change it, A start, B saved results
//  Quiz     : A = next (ends the question / skips the wait)   B = pause / resume
//  Results  : A = new quiz   B = review each question (arrows to scroll, A explain, B back)
// =====================================================================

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
//  Format: "question|correct answer|wrong|wrong|wrong|explanation"
//  "~" marks where a long answer word may break across two lines in a tile.
//  Each subject: 40 EASY, then 40 MEDIUM, then 40 HARD (in this order).
//  The questions and answers must be the same in the master and every player file.
// ---------------------------------------------------------------------

// Mathematics: Variation, Matrices, Insurance, Taxation, Transformations, Trig graphs, Dispersion, Modelling
const MATH = [
    // EASY
    "If y varies directly as x, then y = ?|kx|k/x|k + x|x - k|Direct variation: y = kx, where k is a constant.",
    "If y varies inversely as x, then y = ?|k/x|kx|k - x|k + x|Inverse variation: y = k/x, so y falls as x rises.",
    "y = 3x. When x = 4, y = ?|12|7|1|34|y = 3 x 4 = 12.",
    "A matrix with 2 rows and 3 columns has order?|2 x 3|3 x 2|5|6|Order is rows x columns: 2 x 3.",
    "How many elements are in a 3 x 3 matrix?|9|6|3|12|3 rows x 3 columns = 9 elements.",
    "The identity matrix has 1s along its?|Main diagonal|Top row|Last column|Corners|I has 1s on the main diagonal and 0s elsewhere.",
    "An insurance premium is paid to the?|Insurer|Government|Hospital|Bank|The policyholder pays the premium to the insurer.",
    "Insurance protects people against?|Financial loss|Inflation|Tax|Interest|Insurance pays out to cover financial loss from risks.",
    "Which tax is charged on yearly earnings?|Income tax|Road tax|Sales tax|Quit rent|Income tax is charged on annual income.",
    "Road tax is paid for owning a?|Vehicle|House|Land|Shop|Road tax is charged on motor vehicles.",
    "Congruent shapes have the same?|Shape and size|Colour only|Position|Area only|Congruent means identical shape and size.",
    "Scale factor 2 makes every length?|Twice as long|Half as long|4 times longer|The same|Image length = k x object length = 2 x object.",
    "Which transformation turns a shape about a point?|Rotation|Reflection|Translation|Enlargement|A rotation turns a shape about a fixed centre.",
    "sin 90 deg = ?|1|0|-1|0.5|The sine graph peaks at 1 when x = 90 deg.",
    "cos 0 deg = ?|1|0|-1|0.5|The cosine graph starts at 1 when x = 0 deg.",
    "tan 45 deg = ?|1|0|0.5|Undefined|At 45 deg, opposite = adjacent, so tan = 1.",
    "The range of 3, 7, 9, 15 is?|12|15|3|34|Range = largest - smallest = 15 - 3 = 12.",
    "Which of these measures the spread of data?|Standard deviation|Mean|Mode|Median|Mean, mode and median are averages; SD shows spread.",
    "The class with the highest frequency is the?|Modal class|Median class|Range|Class width|The modal class has the highest frequency.",
    "Mathematical modelling begins by?|Identifying problem|Writing the answer|Drawing a graph|Checking units|First step: identify and define the problem.",
    "If y varies directly as x and x doubles, y?|Doubles|Halves|Stays same|Squares|y = kx, so y doubles when x doubles.",
    "If y varies inversely as x and x doubles, y?|Halves|Doubles|Stays same|Squares|y = k/x, so doubling x halves y.",
    "A matrix with only one row is called a?|Row matrix|Column matrix|Square matrix|Zero matrix|A row matrix has exactly one row.",
    "A 2 x 2 matrix is an example of a?|Square matrix|Row matrix|Column matrix|Zero matrix|Equal numbers of rows and columns: square.",
    "Two matrices can be added if they have the same?|Order|Determinant|First element|Size of numbers|Only matrices of the same order can be added.",
    "(1 2) + (3 4) = ?|(4 6)|(3 8)|(4 2)|(2 6)|Add matching elements: 1 + 3 = 4, 2 + 4 = 6.",
    "2 x (3 5) = ?|(6 10)|(5 7)|(6 5)|(3 10)|Multiply every element by 2.",
    "Life insurance pays out when the insured person?|Dies|Buys a car|Pays tax|Changes job|Life insurance covers the risk of death.",
    "The person who buys an insurance policy is the?|Policyholder|Insurer|Agent|Doctor|The policyholder owns the policy and pays the premium.",
    "Insurance that pays hospital bills is called?|Medical insurance|Motor insurance|Fire insurance|Travel tax|Medical insurance covers hospital costs.",
    "Who collects income tax in Malaysia?|LHDN|Bank Negara|JPJ|The police|LHDN (Inland Revenue Board) collects income tax.",
    "Assessment tax on property is paid to the?|Local council|LHDN|Bank|School|Assessment tax (cukai pintu) goes to the local council.",
    "A reflection flips a shape over a?|Line|Point only|Circle|Corner|A reflection is across a mirror line.",
    "A translation moves a shape without?|Turning it|Sliding it|Moving it|Shifting it|A translation slides a shape: no turning, same size.",
    "Enlargement with scale factor 1 gives an image that is?|The same size|Twice as big|Half the size|Upside down|k = 1 keeps every length the same.",
    "sin 0 deg = ?|0|1|-1|0.5|The sine graph starts at 0 when x = 0 deg.",
    "cos 90 deg = ?|0|1|-1|0.5|The cosine graph crosses 0 at x = 90 deg.",
    "The graph of y = sin x repeats every?|360 deg|90 deg|45 deg|30 deg|sin x has a period of 360 deg.",
    "The middle value of ordered data is the?|Median|Mode|Mean|Range|The median is the middle value of ordered data.",
    "Class width = upper boundary minus?|Lower boundary|Midpoint|Frequency|Mode|Class width = upper boundary - lower boundary.",
    // MEDIUM
    "y varies directly as x. y = 10 when x = 2. Find k.|5|20|8|12|y = kx: 10 = 2k, so k = 5.",
    "y varies inversely as x. y = 4 when x = 3. Find k.|12|0.75|7|1.33|y = k/x: 4 = k/3, so k = 12.",
    "y = 2x squared. When x = 3, y = ?|18|12|36|6|y = 2 x 3 x 3 = 18.",
    "A is 2 x 3 and B is 3 x 4. Order of AB?|2 x 4|3 x 3|4 x 2|2 x 3|AB takes the rows of A (2) and columns of B (4).",
    "Can a 2 x 3 matrix multiply a 2 x 3 matrix?|No|Yes|Only if square|Always|Columns of the first (3) must equal rows of the second (2).",
    "Determinant of matrix (2 1; 4 3)?|2|10|-2|6|ad - bc = 2(3) - 1(4) = 2.",
    "A matrix has an inverse only if its determinant is?|Not zero|Zero|Negative|One|The inverse uses 1/determinant, so it must not be 0.",
    "Deductible RM500, covered loss RM2000. Insurer pays?|RM1500|RM2000|RM500|RM2500|Insurer pays loss minus deductible: 2000 - 500 = 1500.",
    "Motor insurance is classified as?|General insurance|Life insurance|Medical only|Social security|General insurance covers property and vehicles.",
    "Co-insurance 80/20. Covered loss RM1000. You pay?|RM200|RM800|RM1000|RM0|You pay 20%: 20% of RM1000 = RM200.",
    "Chargeable income = annual income minus?|Exemption + relief|Tax rebate|Income tax|Zakat paid|Chargeable income = income - exemptions - reliefs.",
    "A tax rebate is deducted from the?|Income tax|Annual income|Tax relief|Salary|A rebate is taken off the tax amount itself.",
    "Sales and Service Tax is charged on?|Goods and services|Salaries|Houses|Savings|SST is a tax on goods and services bought.",
    "Scale factor 3. The image area is?|9 times|3 times|6 times|27 times|Area scales by k squared: 3 x 3 = 9 times.",
    "Enlargement with k = -1 is like a rotation of?|180 deg|90 deg|270 deg|360 deg|k = -1 turns the shape 180 deg about the centre.",
    "Combined transformation AB: which is done first?|B|A|Both together|Either|In AB, transformation B is done first, then A.",
    "The period of y = sin x is?|360 deg|180 deg|90 deg|720 deg|sin x repeats every 360 deg.",
    "Maximum value of y = 3 sin x?|3|1|-3|0|sin x is at most 1, so 3 sin x is at most 3.",
    "Data: 2, 4, 6, 8. The mean is?|5|4|6|20|(2 + 4 + 6 + 8) / 4 = 20 / 4 = 5.",
    "Interquartile range = ?|Q3 - Q1|Q3 + Q1|Q2 - Q1|Max - min|Interquartile range = Q3 - Q1.",
    "y varies directly as x. y = 12 when x = 4. y when x = 6?|18|24|8|16|k = 12/4 = 3, so y = 3 x 6 = 18.",
    "y varies inversely as x. y = 6 when x = 2. y when x = 3?|4|9|6|1|k = 6 x 2 = 12, so y = 12/3 = 4.",
    "y varies directly as the square root of x. Formula?|y = k root x|y = kx squared|y = k/x|y = x + k|y = k times the square root of x.",
    "(2 3) times the column (1; 2) gives?|(8)|(2 6)|(3 5)|(5)|2(1) + 3(2) = 2 + 6 = 8.",
    "Determinant of matrix (4 2; 1 3)?|10|14|12|2|ad - bc = 4(3) - 2(1) = 12 - 2 = 10.",
    "The identity matrix I times matrix A gives?|A|I|0|2A|AI = IA = A, like multiplying by 1.",
    "A is 3 x 2. For AB to exist, B must have how many rows?|2|3|1|6|Columns of A (2) must equal rows of B.",
    "Premium RM2.50 per RM1000 cover. Cover RM100 000?|RM250|RM2 500|RM25|RM100|100 000 / 1000 x 2.50 = RM250.",
    "A deductible is paid by the?|Policyholder|Insurer|Government|Agent|The policyholder pays the deductible part of a claim.",
    "Third party motor insurance covers?|Damage to others|Your own car|Your medical bills|Your house|Third party cover pays for damage to other people.",
    "Annual income RM60 000, reliefs RM15 000. Chargeable?|RM45 000|RM75 000|RM60 000|RM15 000|60 000 - 15 000 = RM45 000.",
    "Tax relief is deducted from the?|Annual income|Income tax|Tax rebate|Road tax|Reliefs reduce income before the tax is worked out.",
    "Sales tax 10% on a RM200 item?|RM20|RM2|RM200|RM10|10% of RM200 = RM20.",
    "Scale factor 1/2: image lengths are?|Half the object|Twice the object|The same|4 times|k = 1/2 halves every length.",
    "Area of image = ?|k squared x object area|k x object area|k + object area|Object area / k|Areas scale by k squared.",
    "Reflect twice in the same line. The result is?|The original|A rotation 90 deg|An enlargement|A translation|Reflecting twice in one line brings the shape back.",
    "Amplitude of y = 2 sin x?|2|1|4|360|The number in front of sin is the amplitude.",
    "Minimum value of y = cos x?|-1|0|1|-2|cos x goes from -1 to 1.",
    "y = tan x is undefined at x = ?|90 deg|0 deg|45 deg|180 deg|tan 90 deg = sin / cos = 1/0, which is undefined.",
    "Midpoint of the class 10 - 19?|14.5|15|10|9|(10 + 19) / 2 = 14.5.",
    // HARD
    "y varies as x squared. y = 8 when x = 2. y when x = 3?|18|12|27|9|k = 8/4 = 2, so y = 2 x 9 = 18.",
    "y varies inversely as x squared. y = 9 at x = 2. y at x = 3?|4|6|3|2|k = 9 x 4 = 36, so y = 36/9 = 4.",
    "p varies jointly as q and r. Both q and r double. p?|4 times|Doubles|Same|Halves|p = kqr, so p changes by 2 x 2 = 4 times.",
    "Determinant of matrix (3 2; 6 4)?|0|24|12|-24|3(4) - 2(6) = 12 - 12 = 0, so it has no inverse.",
    "x + y = 5 and x - y = 1. Find x.|3|2|4|1|Add the equations: 2x = 6, so x = 3.",
    "Inverse of (2 0; 0 4) has top-left element?|0.5|2|4|0.25|The inverse of a diagonal matrix has 1/2 and 1/4.",
    "80% co-insurance. House RM200k. Required cover?|RM160 000|RM200 000|RM40 000|RM180 000|80% of RM200 000 = RM160 000.",
    "80% co-insurance. Worth RM100k, insured RM60k, loss RM20k. Payout?|RM15 000|RM20 000|RM12 000|RM16 000|Payout = 60k / 80k x 20k = RM15 000.",
    "Tax RM1800 before rebate. Rebate RM400. Tax payable?|RM1 400|RM2 200|RM1 800|RM400|1800 - 400 = RM1 400.",
    "Which directly reduces the income tax payable?|Tax rebate|Tax relief|Exemption|Chargeable income|A rebate is subtracted from the tax itself.",
    "k = 2. Image area 36 cm2. Object area?|9 cm2|18 cm2|72 cm2|144 cm2|Object area = 36 / (2 x 2) = 9 cm2.",
    "k = 1/2. Object area 40 cm2. Image area?|10 cm2|20 cm2|80 cm2|160 cm2|Image area = (1/2) squared x 40 = 10 cm2.",
    "A negative scale factor makes the image?|Inverted|Upright|Same size|Disappear|A negative k puts the image on the other side, upside down.",
    "Period of y = 2 cos 3x?|120 deg|360 deg|60 deg|1080 deg|Period = 360 / 3 = 120 deg.",
    "Maximum value of y = sin 2x + 1?|2|1|3|0|sin 2x is at most 1, so 1 + 1 = 2.",
    "Amplitude of y = -4 sin x?|4|-4|1|8|Amplitude is the size of the number in front: 4.",
    "Variance is the square of the?|Standard deviation|Mean|Range|Median|Variance = (standard deviation) squared.",
    "Data: 2, 4, 6, 8. The variance is?|5|2.24|4|20|Mean 5; squared deviations 9, 1, 1, 9 add to 20; 20/4 = 5.",
    "Every value increases by 3. Standard deviation?|Unchanged|Increases by 3|Triples|Decreases by 3|Adding a constant shifts the data; the spread is the same.",
    "Every value is doubled. The variance becomes?|4 times|2 times|Unchanged|Half|SD doubles, so variance (SD squared) is 4 times.",
    "y varies directly as x cubed. If x doubles, y?|8 times|2 times|4 times|6 times|y = kx cubed: 2 x 2 x 2 = 8 times.",
    "p varies as q and inversely as r. q and r both double. p?|Unchanged|Doubles|4 times|Halves|p = kq/r: the 2 on top and bottom cancel.",
    "Determinant of matrix (5 3; 4 2)?|-2|22|2|-22|5(2) - 3(4) = 10 - 12 = -2.",
    "2x + y = 7 and x - y = 2. Find y.|1|3|2|5|Add: 3x = 9, so x = 3, then y = 7 - 6 = 1.",
    "Inverse of (2 1; 1 1)?|(1 -1; -1 2)|(1 1; 1 2)|(2 -1; -1 1)|(-1 1; 1 -2)|det = 1; swap a and d, change signs of b and c.",
    "For matrices, AB = BA is?|Not always true|Always true|Never true|Only for zero|Matrix multiplication is usually not commutative.",
    "Insured RM50k, need RM80k, loss RM16k, deductible RM1k. Pays?|RM9 000|RM10 000|RM15 000|RM16 000|50/80 x 16 000 = 10 000, minus RM1 000 deductible.",
    "Co-insurance 90/10. Covered medical bill RM5 000. Insurer pays?|RM4 500|RM500|RM5 000|RM4 000|The insurer pays 90% of RM5 000 = RM4 500.",
    "Zakat paid is deducted from the?|Income tax|Annual income|Tax relief|Salary|Zakat is a rebate: it reduces the tax itself.",
    "Tax due RM2 500. Monthly deductions paid RM2 000. Still owed?|RM500|RM4 500|RM2 000|RM0|Owed = 2 500 - 2 000 already paid = RM500.",
    "k = 3. Object perimeter 10 cm. Image perimeter?|30 cm|90 cm|10 cm|13 cm|Lengths scale by k: 3 x 10 = 30 cm.",
    "Image area 50 cm2, object area 2 cm2. Scale factor?|5|25|10|2.5|k squared = 50/2 = 25, so k = 5.",
    "Rotate 90 deg clockwise, then 90 deg clockwise again. Same as?|Rotation 180 deg|A reflection|A translation|No change|90 + 90 = a 180 deg rotation.",
    "Enlarge by k = 2, then k = 3, same centre. Single k?|6|5|1.5|9|Scale factors multiply: 2 x 3 = 6.",
    "Period of y = tan 2x?|90 deg|180 deg|360 deg|45 deg|tan x has period 180 deg; 180 / 2 = 90 deg.",
    "Minimum value of y = 3 cos x - 1?|-4|-1|-3|2|cos x is at least -1: 3(-1) - 1 = -4.",
    "How many solutions of sin x = 0.5 for 0 to 360 deg?|2|1|3|4|x = 30 deg and x = 150 deg.",
    "The mean of grouped data uses each class's?|Midpoint|Upper limit|Lower limit|Width|Mean = sum of (f x midpoint) / sum of f.",
    "Data: 1, 2, 3, 4, 5. Standard deviation?|1.41|2|1|2.5|Mean 3; variance (4+1+0+1+4)/5 = 2; root 2 = 1.41.",
    "A box plot's box spans from?|Q1 to Q3|Min to max|Mean to max|Mode to Q3|The box runs from Q1 to Q3: the interquartile range.",
]

// Physics: Force and Motion II, Pressure, Electricity, Electromagnetism, Electronics, Nuclear, Quantum
const PHYSICS = [
    // EASY
    "What is the SI unit of force?|Newton|Joule|Pascal|Watt|Force is measured in newtons (N).",
    "Resultant force on an object at rest is?|0 N|1 N|Its weight|Infinite|An object at rest has balanced forces: resultant 0 N.",
    "Pressure equals force divided by?|Area|Mass|Volume|Time|P = F / A.",
    "What is the SI unit of pressure?|Pascal|Newton|Joule|Watt|1 Pa = 1 N per square metre.",
    "Pressure in a liquid increases with?|Depth|Container area|Container shape|Colour|P = h x density x g: deeper means more pressure.",
    "Which instrument measures air pressure?|Barometer|Ammeter|Voltmeter|Thermometer|A barometer measures atmospheric pressure.",
    "What is the unit of electric current?|Ampere|Volt|Ohm|Watt|Current is measured in amperes (A).",
    "An ammeter is connected in?|Series|Parallel|Either way|Across a lamp|An ammeter must carry the same current: in series.",
    "A voltmeter is connected in?|Parallel|Series|Either way|Only to a cell|A voltmeter measures p.d. across a part: in parallel.",
    "What is the unit of resistance?|Ohm|Ampere|Volt|Coulomb|Resistance is measured in ohms.",
    "Which device changes a.c. voltage?|Transformer|Diode|Resistor|Capacitor|A transformer steps a.c. voltage up or down.",
    "A diode lets current flow in?|One direction|Both directions|No direction|Pulses only|A diode only conducts in forward bias.",
    "Which of these is a semiconductor?|Silicon|Copper|Rubber|Glass|Silicon and germanium are semiconductors.",
    "Which radioactive emission has no charge?|Gamma ray|Alpha particle|Beta particle|Proton|Gamma rays are electromagnetic waves: no charge.",
    "An alpha particle is the same as a?|Helium nucleus|Electron|Neutron|Photon|Alpha = 2 protons + 2 neutrons = a helium nucleus.",
    "Hooke's law relates a spring's extension to?|Force|Time|Temperature|Volume|Hooke's law: F = kx, extension is proportional to force.",
    "Light energy comes in packets called?|Photons|Electrons|Protons|Neutrons|Light energy is quantised into photons.",
    "Archimedes' principle is about the?|Buoyant force|Friction force|Magnetic force|Heat flow|Buoyant force = weight of fluid displaced.",
    "Bernoulli: faster moving fluid has?|Lower pressure|Higher pressure|Same pressure|Zero pressure|Faster fluid flow gives lower pressure.",
    "Pascal's principle is used in a?|Hydraulic jack|Thermometer|Compass|Torch|Pressure is passed on equally through the liquid.",
    "A vector quantity has magnitude and?|Direction|Mass|Colour|Time|Vectors such as force have size and direction.",
    "Weight is the force due to?|Gravity|Friction|Magnetism|Air|Weight = mass x gravitational field strength.",
    "Returning to the original shape after stretching is?|Elasticity|Plasticity|Pressure|Inertia|Elastic materials return to shape when the force goes.",
    "A manometer is used to measure?|Gas pressure|Current|Temperature|Mass|A manometer compares gas pressure with air pressure.",
    "Atmospheric pressure at sea level is about?|100 000 Pa|1 000 Pa|10 Pa|1 Pa|About 101 000 Pa at sea level.",
    "Going up a mountain, air pressure?|Decreases|Increases|Stays the same|Doubles|Less air above you means lower pressure.",
    "Aeroplane wings get lift from?|Bernoulli's principle|Pascal's principle|Hooke's law|Ohm's law|Faster air over the wing has lower pressure.",
    "A ship floats because of?|Buoyant force|Friction|Magnetism|Electricity|The buoyant force balances the ship's weight.",
    "What is the unit of potential difference?|Volt|Ampere|Ohm|Watt|Potential difference is measured in volts (V).",
    "Ohm's law: V = ?|IR|I/R|R/I|I + R|V = IR at constant temperature.",
    "What is the unit of electrical power?|Watt|Volt|Joule|Ohm|Power is measured in watts (W).",
    "A fuse protects a circuit by?|Melting|Glowing|Storing charge|Cooling|Too much current melts the fuse wire and breaks the circuit.",
    "A wire carrying current produces a?|Magnetic field|Sound|Light only|Pressure|Current in a wire creates a magnetic field around it.",
    "An electric motor changes electrical energy into?|Kinetic energy|Heat only|Light|Chemical energy|A motor turns electrical energy into motion.",
    "A generator works by electromagnetic?|Induction|Diffusion|Evaporation|Friction|Moving a coil in a magnetic field induces a current.",
    "An LED is a type of?|Diode|Resistor|Transformer|Fuse|LED = light-emitting diode.",
    "Beta particles are fast-moving?|Electrons|Protons|Neutrons|Photons|Beta particles are high-speed electrons.",
    "Which emission is stopped by a sheet of paper?|Alpha|Beta|Gamma|X-ray|Alpha particles are stopped by paper.",
    "Nuclear power stations use nuclear?|Fission|Fusion|Combustion|Friction|Reactors split uranium nuclei: fission.",
    "The Sun's energy comes from nuclear?|Fusion|Fission|Combustion|Decay|Hydrogen nuclei fuse into helium in the Sun.",
    // MEDIUM
    "5 N and 3 N act in opposite directions. Resultant?|2 N|8 N|15 N|0 N|Opposite directions: subtract, 5 - 3 = 2 N.",
    "3 N and 4 N act at right angles. Resultant?|5 N|7 N|1 N|12 N|root(3 x 3 + 4 x 4) = root 25 = 5 N.",
    "Spring constant 20 N/m, extension 0.1 m. Force?|2 N|200 N|0.5 N|20 N|F = kx = 20 x 0.1 = 2 N.",
    "Pressure in a liquid, P = ?|h x density x g|m x g|F x A|V / I|P = h x density x g.",
    "A 1000 N force acts on 2 m2. Pressure?|500 Pa|2000 Pa|1000 Pa|0.002 Pa|P = F / A = 1000 / 2 = 500 Pa.",
    "Boyle's law: at fixed temperature, P x V is?|Constant|Zero|Always rising|Always falling|Boyle's law: PV = constant at fixed temperature.",
    "V = 12 V and R = 4 ohm. The current is?|3 A|48 A|0.33 A|16 A|I = V / R = 12 / 4 = 3 A.",
    "Two 6 ohm resistors in parallel. Total?|3 ohm|12 ohm|6 ohm|36 ohm|1/R = 1/6 + 1/6 = 1/3, so R = 3 ohm.",
    "Power of a 240 V, 2 A appliance?|480 W|120 W|242 W|0.008 W|P = VI = 240 x 2 = 480 W.",
    "e.m.f. is the energy given per unit?|Charge|Time|Current|Resistance|e.m.f. = energy given to each coulomb of charge.",
    "Fleming's left-hand rule gives the direction of?|Force|Induced current|Voltage|Resistance|Left-hand rule: the thumb gives the force (motion).",
    "Direction of induced current is found using?|Right-hand rule|Left-hand rule|Ohm's law|Hooke's law|Fleming's right-hand rule is used for induction.",
    "A step-up transformer has more turns on the?|Secondary coil|Primary coil|Iron core|Both equally|Vs/Vp = Ns/Np: more secondary turns steps up.",
    "Thermionic emission releases?|Electrons|Protons|Neutrons|Photons|A heated metal gives off electrons.",
    "A transistor can be used as an?|Amplifier|Transformer|Battery|Fuse|A small base current controls a large collector current.",
    "Half-life is the time for activity to?|Halve|Double|Become zero|Stay the same|Half-life: time for half the nuclei to decay.",
    "Nuclear fission splits a?|Heavy nucleus|Light nucleus|Electron|Molecule|Fission splits heavy nuclei such as uranium-235.",
    "The energy of one photon, E = ?|hf|mc2|mgh|IV|E = hf: h is Planck's constant, f is the frequency.",
    "The photoelectric effect shows light acts as?|Particles|Waves only|Sound|Heat|Photons (particles) knock electrons out of the metal.",
    "Brighter light in the photoelectric effect gives more?|Electrons|Electron energy|Threshold|Work function|More photons per second free more electrons.",
    "Mass 2 kg, resultant force 10 N. Acceleration?|5 m/s2|20 m/s2|0.2 m/s2|12 m/s2|a = F / m = 10 / 2 = 5 m/s2.",
    "A spring stretches 2 cm with 4 N. With 8 N?|4 cm|2 cm|8 cm|16 cm|Hooke's law: double the force, double the extension.",
    "A lift moves up at constant speed. Resultant force?|0 N|Its weight|Upwards|Downwards|Constant velocity means the forces are balanced.",
    "Pressure at 5 m deep compared with 10 m deep?|Half|Double|The same|4 times|P is proportional to depth: 5 m gives half.",
    "A gas is heated in a fixed volume. Its pressure?|Increases|Decreases|Stays same|Becomes zero|Pressure law: P rises with temperature.",
    "A drinking straw works because of?|Air pressure|Gravity only|Magnetism|Friction|Air pressure pushes the drink up the straw.",
    "Buoyant force equals the weight of the?|Fluid displaced|Object|Container|Air above it|Archimedes: buoyant force = weight of fluid displaced.",
    "A 2 ohm and a 3 ohm resistor in series. Total?|5 ohm|1.2 ohm|6 ohm|1 ohm|In series, add: 2 + 3 = 5 ohm.",
    "A current of 2 A flows for 10 s. Charge?|20 C|5 C|0.2 C|12 C|Q = It = 2 x 10 = 20 C.",
    "A thicker wire of the same metal has resistance?|Lower|Higher|The same|Zero|Larger cross-sectional area: lower resistance.",
    "A 100 W lamp is on for 10 s. Energy used?|1000 J|10 J|110 J|0.1 J|E = Pt = 100 x 10 = 1000 J.",
    "A motor spins faster with a?|Larger current|Smaller current|Weaker magnet|Smaller coil|More current gives a bigger force on the coil.",
    "Pushing a magnet faster into a coil makes current?|Larger|Smaller|Zero|Reverse only|Faster change of magnetic flux: larger induced e.m.f.",
    "Lenz's law: induced current opposes the?|Change causing it|Battery|Resistance|Light|Induced current opposes the change in magnetic flux.",
    "Np = 100, Ns = 500, Vp = 12 V. Vs = ?|60 V|2.4 V|12 V|600 V|Vs = Vp x Ns / Np = 12 x 5 = 60 V.",
    "Cathode rays are streams of?|Electrons|Protons|Light|Neutrons|Cathode rays are beams of electrons.",
    "Rectification changes?|a.c. to d.c.|d.c. to a.c.|High to low V|Heat to light|A diode rectifier turns a.c. into d.c.",
    "Which emission is the most penetrating?|Gamma|Alpha|Beta|Proton|Gamma needs thick lead or concrete to stop it.",
    "Energy from fission comes from a loss of?|Mass|Charge|Electrons|Volume|E = mc2: a small loss of mass gives huge energy.",
    "The work function is the minimum energy to?|Free an electron|Heat a metal|Make a photon|Split a nucleus|Below the work function, no electrons escape.",
    // HARD
    "10 N at 30 deg above horizontal. Horizontal part?|8.66 N|5 N|10 N|17.3 N|Horizontal = 10 cos 30 = 8.66 N.",
    "20 N weight on a 30 deg slope. Force along slope?|10 N|17.3 N|20 N|40 N|Along the slope = 20 sin 30 = 10 N.",
    "Two identical springs (k each) in series. Total k?|k/2|2k|k|k squared|In series each spring stretches: k total = k/2.",
    "Pressure at 10 m in water? (density 1000, g = 10)|100 000 Pa|10 000 Pa|1 000 Pa|1 000 000 Pa|P = h x density x g = 10 x 1000 x 10 = 100 000 Pa.",
    "Hydraulic jack, piston areas 1 : 50. 10 N input gives?|500 N|50 N|10 N|0.2 N|Output force = 10 x 50 = 500 N.",
    "An object floats. The buoyant force equals its?|Weight|Volume|Density|Surface area|Floating: buoyant force = weight of the object.",
    "e.m.f. 3 V, r = 1 ohm, R = 2 ohm. The current is?|1 A|1.5 A|3 A|0.5 A|I = E / (R + r) = 3 / (2 + 1) = 1 A.",
    "e.m.f. 3 V, I = 1 A, r = 1 ohm. Terminal voltage?|2 V|3 V|4 V|1 V|V = E - Ir = 3 - 1 x 1 = 2 V.",
    "A wire's length doubles. Its resistance?|Doubles|Halves|Stays same|Quadruples|Resistance is proportional to length.",
    "A 1 kW heater is used for 3 h. Energy used?|3 kWh|0.33 kWh|3000 kWh|1 kWh|E = Pt = 1 kW x 3 h = 3 kWh.",
    "240 V to 12 V. Primary has 1000 turns. Secondary?|50 turns|20 000 turns|500 turns|12 turns|Ns = 1000 x 12 / 240 = 50 turns.",
    "Why is a transformer core laminated?|Cut eddy currents|Add resistance|Add weight|Store charge|Laminations cut eddy currents and heat loss.",
    "Power is sent at high voltage to reduce?|Power loss|Frequency|Magnetic field|Cable length|High V means low I, and loss = I squared R is smaller.",
    "Full-wave bridge rectifier uses how many diodes?|4|1|2|3|A bridge rectifier uses 4 diodes.",
    "IC = 100 mA and IB = 1 mA. Current gain?|100|101|99|0.01|Gain = IC / IB = 100 / 1 = 100.",
    "Half-life 2 days. Fraction left after 6 days?|1/8|1/6|1/4|1/3|6 days = 3 half-lives: 1/2 x 1/2 x 1/2 = 1/8.",
    "Alpha decay lowers the nucleon number by?|4|2|1|0|An alpha particle (2p + 2n) carries 4 nucleons away.",
    "In beta decay a neutron changes into a?|Proton|Alpha particle|Photon|Neutrino|In beta decay: neutron -> proton + electron.",
    "Einstein: hf = W + ?|Max kinetic energy|mc2|Work done|Potential energy|hf = work function + max kinetic energy of the electron.",
    "Electrons are emitted only above the?|Threshold frequency|Wavelength limit|Intensity limit|Speed of light|Below the threshold frequency no electrons are emitted.",
    "6 N east and 8 N north act together. Resultant?|10 N|14 N|2 N|48 N|root(36 + 64) = root 100 = 10 N.",
    "Elastic energy: k = 200 N/m, x = 0.1 m?|1 J|2 J|20 J|10 J|E = 1/2 kx squared = 0.5 x 200 x 0.01 = 1 J.",
    "Two identical springs (k each) in parallel. Total k?|2k|k/2|k|k squared|Parallel springs share the load: k + k = 2k.",
    "Gas at 100 kPa, 2 L is squeezed to 1 L. New pressure?|200 kPa|50 kPa|100 kPa|400 kPa|Boyle: P1V1 = P2V2, so 100 x 2 = P2 x 1.",
    "Gas at 300 K, 100 kPa, fixed volume, heated to 600 K?|200 kPa|50 kPa|100 kPa|300 kPa|Pressure law: P/T is constant, so P doubles.",
    "0.5 m3 block fully under water. Buoyant force? (g = 10)|5000 N|500 N|50 N|50 000 N|F = V x density x g = 0.5 x 1000 x 10 = 5000 N.",
    "20 N on a 0.01 m2 piston. Pressure?|2000 Pa|0.2 Pa|200 Pa|20 Pa|P = F / A = 20 / 0.01 = 2000 Pa.",
    "Three 3 ohm resistors in parallel. Total?|1 ohm|9 ohm|3 ohm|0.33 ohm|1/R = 1/3 + 1/3 + 1/3 = 1, so R = 1 ohm.",
    "Resistance of a 60 W, 240 V lamp?|960 ohm|4 ohm|14 400 ohm|0.25 ohm|R = V squared / P = 57 600 / 60 = 960 ohm.",
    "Short circuit: e.m.f. 1.5 V, r = 0.5 ohm. Current?|3 A|0.75 A|1.5 A|0.33 A|With no outside resistance, I = E / r = 3 A.",
    "At 50 sen per kWh, a 2 kW heater for 5 h costs?|RM5.00|RM10.00|RM2.50|RM1.00|2 kW x 5 h = 10 kWh; 10 x RM0.50 = RM5.",
    "Transformer: 100 W in, 80 W out. Efficiency?|80%|125%|20%|8%|Efficiency = output / input x 100% = 80%.",
    "Ideal transformer: Vp 240 V, Ip 0.5 A, Vs 12 V. Is?|10 A|0.025 A|0.5 A|20 A|VpIp = VsIs: 240 x 0.5 = 12 x Is, so Is = 10 A.",
    "Force on a wire: B = 0.5 T, I = 2 A, L = 0.1 m?|0.1 N|1 N|10 N|0.01 N|F = BIL = 0.5 x 2 x 0.1 = 0.1 N.",
    "A silicon transistor switch turns on with base voltage?|Above about 0.7 V|0 V|Negative|Above 240 V|A silicon transistor needs about 0.7 V across base-emitter.",
    "A capacitor in a rectifier circuit is used to?|Smooth the output|Raise voltage|Block d.c.|Make a.c.|It charges and discharges to smooth the d.c. output.",
    "U-238 gives off an alpha particle. New nucleon number?|234|238|236|242|238 - 4 = 234.",
    "Energy from 0.001 kg mass loss? (c = 3 x 10^8 m/s)|9 x 10^13 J|3 x 10^5 J|9 x 10^16 J|3 x 10^11 J|E = mc2 = 0.001 x 9 x 10^16 = 9 x 10^13 J.",
    "Higher frequency light gives photons with?|More energy|Less energy|Same energy|No energy|E = hf: photon energy is proportional to frequency.",
    "de Broglie wavelength = ?|h / p|p / h|hf|mc2|wavelength = h / p: particles with momentum act as waves.",
]

// Chemistry: Redox, Carbon Compounds, Thermochemistry, Polymers, Consumer and Industrial Chemistry
const CHEMISTRY = [
    // EASY
    "Oxidation is the loss of?|Electrons|Protons|Neutrons|Mass|OIL RIG: Oxidation Is Loss of electrons.",
    "Reduction is the gain of?|Electrons|Oxygen|Protons|Neutrons|OIL RIG: Reduction Is Gain of electrons.",
    "Rusting of iron needs water and?|Oxygen|Nitrogen|Hydrogen|Neon|Rusting needs both oxygen and water.",
    "Which cell turns chemical energy into electricity?|Voltaic cell|Electrolytic cell|Solar cell|Fuel tank|A voltaic (chemical) cell produces electricity.",
    "Organic compounds always contain?|Carbon|Iron|Sodium|Chlorine|Organic compounds are carbon compounds.",
    "General formula of alkanes?|CnH2n+2|CnH2n|CnH2n-2|CnH2n+1OH|Alkanes: CnH2n+2, e.g. methane CH4.",
    "The first member of the alkanes is?|Methane|Ethane|Ethene|Propane|Methane, CH4, has 1 carbon atom.",
    "The functional group of alcohols is?|Hydroxyl -OH|Carboxyl -COOH|C=C bond|Ester group|Alcohols have the -OH functional group.",
    "Ethanol is made from glucose by?|Fermentation|Combustion|Electrolysis|Neutral~isation|Yeast ferments glucose into ethanol and CO2.",
    "A reaction that releases heat is?|Exothermic|Endothermic|Neutral|Reversible|Exothermic reactions release heat: delta H negative.",
    "Ammonium nitrate dissolving in water feels?|Cold|Hot|No change|Sticky|It absorbs heat (endothermic), so it feels cold.",
    "Polymers are made of small units called?|Monomers|Isomers|Ions|Isotopes|Polymers are long chains of monomers.",
    "The monomer of natural rubber is?|Isoprene|Ethene|Glucose|Styrene|Natural rubber is poly(isoprene).",
    "Polythene is made from?|Ethene|Propene|Chloroethene|Styrene|Polythene forms by addition polymerisation of ethene.",
    "Soap is made by heating fat with?|Sodium hydroxide|Hydrochloric acid|Sugar|Ethanol|Saponification: fat + NaOH makes soap.",
    "Which is a common food preservative?|Salt|Soap|Rubber|Petrol|Salt draws water out of microbes, preserving food.",
    "A medicine that relieves pain is an?|Analgesic|Antibiotic|Antacid|Antiseptic|Analgesics such as paracetamol relieve pain.",
    "Antibiotics are used to kill?|Bacteria|Viruses|Dust|Allergens|Antibiotics kill bacteria, not viruses.",
    "Using particles of 1 to 100 nm is?|Nano~technology|Bio~technology|Electrolysis|Fermentation|Nanotechnology works at 1 to 100 nm.",
    "Green technology aims to reduce?|Pollution|Profit|Recycling|Plants|Green technology reduces harm to the environment.",
    "An oxidising agent causes another substance to be?|Oxidised|Reduced|Melted|Neutralised|It takes electrons, so the other substance is oxidised.",
    "A reducing agent will?|Lose electrons|Gain electrons|Gain protons|Lose neutrons|Reducing agents give electrons away.",
    "Electrolysis uses electricity to?|Break down compounds|Make light|Freeze water|Make sound|Electrolysis breaks down a compound using a current.",
    "The positive electrode in electrolysis is the?|Anode|Cathode|Electrolyte|Salt bridge|Anode is positive; cathode is negative.",
    "Silver plating a spoon: the spoon is the?|Cathode|Anode|Electrolyte|Salt bridge|Silver ions gain electrons onto the cathode (spoon).",
    "Alkenes contain a carbon-carbon?|Double bond|Single bond only|Triple bond only|Ionic bond|Alkenes have at least one C=C double bond.",
    "The general formula of alkenes is?|CnH2n|CnH2n+2|CnH2n-2|CnH2n+1OH|Alkenes: CnH2n, e.g. ethene C2H4.",
    "Complete combustion of a hydrocarbon gives CO2 and?|Water|Hydrogen|Carbon|Oxygen|Hydrocarbon + oxygen -> carbon dioxide + water.",
    "The functional group of carboxylic acids is?|-COOH|-OH|C=C|-COO-|Carboxylic acids have the carboxyl group -COOH.",
    "Vinegar contains?|Ethanoic acid|Ethanol|Methane|Ester|Vinegar is dilute ethanoic acid.",
    "The heat change of a reaction is called the?|Enthalpy change|Rate|Yield|Equilibrium|Delta H is the heat (enthalpy) change.",
    "Burning fuel is an example of an?|Exothermic reaction|Endothermic reaction|Electrolysis|Neutral~isation|Combustion releases heat.",
    "Photosynthesis is?|Endothermic|Exothermic|Neutral|Electrolysis|Plants absorb light energy: endothermic.",
    "Nylon and polyester are?|Synthetic polymers|Natural polymers|Metals|Ceramics|They are man-made (synthetic) polymers.",
    "Starch, protein and cellulose are?|Natural polymers|Synthetic polymers|Alloys|Monomers|They are polymers made by living things.",
    "Plastics that microbes cannot break down are?|Non-bio~degradable|Bio~degradable|Natural|Soluble|Most plastics are not broken down by microbes.",
    "Detergents are made mainly from?|Petroleum|Animal fat only|Sugar|Salt|Detergents are synthetic, made from petroleum.",
    "Antacids are used to treat?|Excess stomach acid|Headache|Bacteria|Allergies|Antacids neutralise excess stomach acid.",
    "Antioxidants in food prevent?|Oxidation of fats|Bacteria growth|Melting|Colour change|They stop fats going rancid by oxidation.",
    "Nanoparticles are measured in?|Nanometres|Metres|Centimetres|Kilometres|1 nanometre = 0.000000001 m.",
    // MEDIUM
    "Zn + Cu2+ gives Zn2+ + Cu. Zinc is?|Oxidised|Reduced|Unchanged|A catalyst|Zn loses electrons to become Zn2+: oxidised.",
    "An oxidising agent will?|Gain electrons|Lose electrons|Lose protons|Gain neutrons|Oxidising agents take electrons from others.",
    "Oxidation number of oxygen in H2O?|-2|+2|0|-1|Oxygen is usually -2 in compounds.",
    "Oxidation number of Mn in KMnO4?|+7|+4|+2|+6|K is +1, 4 O = -8, so Mn = +7.",
    "In electrolysis, oxidation happens at the?|Anode|Cathode|Electrolyte|Wire|Oxidation at the anode, reduction at the cathode.",
    "A more negative E0 value means a stronger?|Reducing agent|Oxidising agent|Acid|Alkali|More negative E0: loses electrons more easily.",
    "Ethene decolourises bromine water by?|Addition|Substitution|Combustion|Fermentation|Br2 adds across the C=C double bond.",
    "Alkanes react with chlorine in light by?|Substitution|Addition|Hydration|Polymer~isation|H atoms are replaced by Cl atoms in sunlight.",
    "Alcohol + carboxylic acid forms an?|Ester|Alkene|Alkane|Ether|Esterification: alcohol + acid -> ester + water.",
    "Esters usually have a?|Sweet fruity smell|Sour taste|Rotten smell|Blue colour|Esters give many fruits their sweet smell.",
    "Isomers have the same molecular formula but different?|Structure|Number of atoms|Molar mass|Elements|Isomers: same formula, different structural formula.",
    "Heat of neutralisation, strong acid + strong alkali?|-57 kJ/mol|+57 kJ/mol|-100 kJ/mol|0 kJ/mol|H+ + OH- -> H2O releases 57 kJ per mole of water.",
    "For an endothermic reaction, delta H is?|Positive|Negative|Zero|Always -57|Endothermic: heat is absorbed, so delta H > 0.",
    "Heat of combustion of alcohols rises with more?|Carbon atoms|Oxygen gas|Water|Heat loss|More C and H atoms burn to release more heat.",
    "Nylon is made by which polymerisation?|Condensation|Addition|Vulcan~isation|Cracking|Monomers join and lose small molecules like water.",
    "Vulcanised rubber is stronger because of?|Sulphur cross-links|Water|More monomers|Air bubbles|Sulphur links the chains, making rubber stronger.",
    "PVC is made from the monomer?|Chloroethene|Ethene|Propene|Styrene|PVC = poly(chloroethene).",
    "Which cleaning agent forms scum in hard water?|Soap|Detergent|Bleach|Enzyme|Soap forms scum with Ca2+ and Mg2+ ions.",
    "Monosodium glutamate (MSG) is a?|Flavouring|Preservative|Antioxidant|Thickener|MSG enhances the flavour of food.",
    "Paracetamol is an example of an?|Analgesic|Antibiotic|Antacid|Antiseptic|Paracetamol relieves pain and fever.",
    "Oxidation number of Cu in CuO?|+2|+1|0|-2|O is -2, so Cu is +2.",
    "Oxidation number of an uncombined element is?|0|+1|-1|+2|Free elements have oxidation number 0.",
    "In a voltaic cell, electrons flow out of the?|Negative terminal|Positive terminal|Salt bridge|Electrolyte|Electrons leave the more reactive (negative) metal.",
    "A salt bridge in a cell is used to?|Complete the circuit|Store electrons|Make heat|Add metal|It lets ions move to balance the charge.",
    "Electrolysis of molten NaCl. Product at the cathode?|Sodium|Chlorine|Hydrogen|Oxygen|Na+ ions gain electrons to form sodium metal.",
    "Which metal displaces copper from CuSO4 solution?|Zinc|Silver|Gold|Platinum|More reactive zinc pushes copper out of solution.",
    "Rusting happens faster in?|Salt water|Oil|Paint|Dry air|Salt water is a better electrolyte, so iron rusts faster.",
    "Ethene + steam (with a catalyst) gives?|Ethanol|Ethane|Ethanoic acid|Methanol|Hydration: C2H4 + H2O -> C2H5OH.",
    "Ethene + hydrogen (nickel catalyst) gives?|Ethane|Ethanol|Methane|Ethyne|Hydrogenation: C2H4 + H2 -> C2H6.",
    "The name of C3H7OH is?|Propanol|Propane|Propene|Butanol|3 carbons with -OH: propanol.",
    "Carboxylic acid + magnesium gives a salt and?|Hydrogen|Oxygen|Water only|CO2|Acid + reactive metal -> salt + hydrogen gas.",
    "Alkenes burn with a sootier flame because they have more?|Carbon by mass|Hydrogen|Oxygen|Water|A higher % of carbon gives a sootier flame.",
    "Zinc added to CuSO4 solution. The temperature?|Rises|Falls|Stays the same|Freezes|Displacement reactions are exothermic.",
    "Heat of precipitation is for forming a?|Precipitate|Gas|Polymer|Metal|Two solutions react to form an insoluble salt.",
    "Energy profile: products lower than reactants means?|Exothermic|Endothermic|Neutral|Reversible|Products have less energy: heat is given out.",
    "Vulcanisation adds which element to rubber?|Sulphur|Nitrogen|Chlorine|Carbon|Sulphur atoms form cross-links between chains.",
    "Polythene is made by which polymerisation?|Addition|Condensation|Fermentation|Electrolysis|The C=C bond of ethene opens up and joins.",
    "The tail of a soap particle dissolves in?|Grease|Water|Salt|Acid|Tail in grease, head in water: grease is lifted off.",
    "Pesticides that kill weeds are called?|Herbicides|Fungicides|Insecticides|Antibiotics|Herbicides kill unwanted plants.",
    "Lecithin, which stops oil and water separating, is an?|Emulsifier|Preservative|Dye|Antioxidant|Emulsifiers keep oil and water mixed.",
    // HARD
    "Oxidation number of Cr in K2Cr2O7?|+6|+3|+7|+12|K2 = +2, O7 = -14, so 2 Cr = +12 and Cr = +6.",
    "Fe2+ changing to Fe3+ is?|Oxidation|Reduction|Neutral~isation|Decom~position|Fe2+ loses an electron to become Fe3+.",
    "Electrolysis of dilute H2SO4 (carbon). Gas at anode?|Oxygen|Hydrogen|Sulphur dioxide|Chlorine|OH- ions are discharged at the anode: oxygen gas.",
    "Purifying copper: the impure copper is the?|Anode|Cathode|Electrolyte|Salt bridge|Copper dissolves from the impure anode.",
    "In the blast furnace, iron oxide is reduced by?|Carbon monoxide|Hydrogen|Chlorine|Nitrogen|CO removes oxygen from iron(III) oxide.",
    "Sacrificial protection of iron uses?|Magnesium|Copper|Lead|Silver|More reactive Mg corrodes instead of the iron.",
    "Mg and Cu voltaic cell. The negative terminal is?|Magnesium|Copper|Both|Neither|Mg is more electropositive: it is the negative terminal.",
    "The name of CH3CH2COOH is?|Propanoic acid|Ethanoic acid|Propanol|Butanoic acid|3 carbons with -COOH: propanoic acid.",
    "Ethanol + acidified KMnO4 gives?|Ethanoic acid|Ethene|Ethane|Ethyl ethanoate|Oxidation turns -CH2OH into -COOH.",
    "Dehydration of ethanol gives?|Ethene|Ethane|Ethanoic acid|Methanol|Removing water: C2H5OH -> C2H4 + H2O.",
    "Ethanol + ethanoic acid gives?|Ethyl ethanoate|Methyl ethanoate|Ethyl methanoate|Propanol|Esterification gives ethyl ethanoate and water.",
    "How many structural isomers does butane have?|2|1|3|4|Butane and 2-methylpropane.",
    "50 g water warms by 5 C (c = 4.2 J/g C). Heat?|1050 J|210 J|250 J|21 J|Q = mc(theta) = 50 x 4.2 x 5 = 1050 J.",
    "Ethanoic acid + NaOH. Heat of neutralisation is?|Below 57 kJ/mol|Above 57 kJ/mol|Exactly 57|Zero|A weak acid uses some heat to ionise fully.",
    "Fuel value is the energy released per?|Gram of fuel|Mole of oxygen|Litre of water|Second|Fuel value is measured in kJ per gram.",
    "Latex coagulates when it is mixed with?|Acid|Ammonia|Water|Sugar|Acid neutralises the charge on the rubber particles.",
    "Ammonia is added to latex to?|Stop coagulation|Make it harder|Change colour|Speed it up|The alkali keeps the latex liquid.",
    "Which of these is a thermoset plastic?|Bakelite|Polythene|PVC|Nylon|Thermosets set hard and cannot be melted again.",
    "Hydrogenation of vegetable oil uses the catalyst?|Nickel|Iron|Copper|Zinc|Nickel helps hydrogen add across C=C bonds.",
    "Detergents work in hard water because their salts are?|Soluble|Insoluble|Acidic|Coloured|Calcium and magnesium detergent salts dissolve: no scum.",
    "Oxidation number of S in H2SO4?|+6|+4|-2|+2|H2 = +2, O4 = -8, so S = +6.",
    "Cu2+ + 2e- -> Cu is an example of?|Reduction|Oxidation|Neutral~isation|Displacement|Gaining electrons is reduction.",
    "E0: Zn -0.76 V, Cu +0.34 V. Cell voltage?|1.10 V|0.42 V|-1.10 V|0.34 V|E cell = 0.34 - (-0.76) = 1.10 V.",
    "Electrolysis of CuSO4 with copper electrodes. Anode mass?|Decreases|Increases|Stays the same|Doubles|Copper atoms at the anode lose electrons and dissolve.",
    "Electrolysis of concentrated NaCl. Gas at the anode?|Chlorine|Oxygen|Hydrogen|Nitrogen|At high concentration, Cl- is discharged instead of OH-.",
    "Aluminium is extracted from its oxide by?|Electrolysis|Carbon reduction|Heating alone|Fermentation|Aluminium is too reactive for carbon to reduce it.",
    "Acidified dichromate turns orange to green when it is?|Reduced|Oxidised|Diluted|Cooled|Orange Cr2O7 2- is reduced to green Cr3+.",
    "The functional group of esters is?|-COO-|-COOH|-OH|C=C|Esters contain the -COO- (ester) linkage.",
    "The name of CH3COOC2H5 is?|Ethyl ethanoate|Methyl propanoate|Ethyl methanoate|Propyl ethanoate|Ethanoate part CH3COO- plus the ethyl group C2H5.",
    "How many structural isomers does C5H12 have?|3|2|4|5|Pentane, 2-methylbutane and 2,2-dimethylpropane.",
    "Which alcohol oxidises to propanoic acid?|Propan-1-ol|Propane|Propene|Ethanol|Oxidising propan-1-ol gives propanoic acid.",
    "0.02 mol methanol burnt gives 14.5 kJ. Heat of combustion?|-725 kJ/mol|-290 kJ/mol|-14.5 kJ/mol|+725 kJ/mol|14.5 / 0.02 = 725 kJ/mol, negative as heat is released.",
    "2730 J released forming 0.05 mol water. Delta H?|-54.6 kJ/mol|-136 kJ/mol|-2.73 kJ/mol|+54.6 kJ/mol|2730 / 0.05 = 54 600 J = 54.6 kJ per mole.",
    "Breaking chemical bonds is?|Endothermic|Exothermic|Neutral|Instant|Energy must be absorbed to break bonds.",
    "Thermoplastics can be?|Remoulded by heating|Never melted|Only used once|Vulcanised|Thermoplastic chains soften and can be reshaped.",
    "Elastomers such as rubber are polymers that?|Stretch and recover|Never bend|Conduct electricity|Dissolve in water|Elastomers return to shape after stretching.",
    "Condensation polymerisation releases small molecules like?|Water|Oxygen|Carbon|Helium|e.g. nylon and polyester form with loss of water.",
    "Soap is the sodium salt of a?|Fatty acid|Mineral acid|Alcohol|Ester|Soap = sodium salt of a long-chain fatty acid.",
    "Graphene is a nanomaterial made of?|Carbon|Silicon|Gold|Copper|Graphene is a one-atom-thick sheet of carbon atoms.",
    "Electrocoagulation of wastewater uses electrodes of?|Carbon or copper|Gold|Plastic|Glass|Pollutants clump together at carbon or copper electrodes.",
]

// Biology: Plant tissues to Genetic Technology (chapters 1-13)
const BIOLOGY = [
    // EASY
    "Plant tissue that divides to make new cells?|Meristem|Xylem|Phloem|Epidermis|Meristem cells divide by mitosis for growth.",
    "Which tissue carries water in plants?|Xylem|Phloem|Cortex|Pith|Xylem vessels carry water and minerals upwards.",
    "Which tissue carries sugar in plants?|Phloem|Xylem|Cuticle|Stoma|Phloem carries sugars made in the leaves.",
    "Pores on leaves for gas exchange are?|Stomata|Roots|Petals|Veins|Stomata let CO2 in and O2 and water vapour out.",
    "The green pigment that absorbs light is?|Chlorophyll|Haemoglobin|Melanin|Keratin|Chlorophyll in chloroplasts absorbs light energy.",
    "Photosynthesis produces glucose and?|Oxygen|Carbon dioxide|Nitrogen|Methane|CO2 + water -> glucose + oxygen.",
    "Loss of water vapour from leaves is?|Trans~piration|Respiration|Digestion|Excretion|Water evaporates from leaves through the stomata.",
    "Plant growth towards light is?|Photo~tropism|Geotropism|Hydrotropism|Thigmo~tropism|Shoots bend towards light: positive phototropism.",
    "Part of a flower that makes pollen?|Anther|Stigma|Ovary|Petal|The anther, part of the stamen, makes pollen.",
    "Transfer of pollen to the stigma is?|Pollination|Fertil~isation|Germination|Dispersal|Pollination: pollen lands on the stigma.",
    "Plants adapted to dry habitats are?|Xerophytes|Hydrophytes|Mesophytes|Halophytes|Xerophytes such as cactus live in dry places.",
    "The variety of living things in an area is?|Biodiversity|An ecosystem|A habitat|A niche|Biodiversity: the variety of species and habitats.",
    "Organisms that make their own food are?|Producers|Consumers|Decomposers|Parasites|Green plants are producers.",
    "Organisms that break down dead matter are?|Decomposers|Producers|Herbivores|Predators|Bacteria and fungi decompose dead matter.",
    "The main greenhouse gas from burning fuel?|Carbon dioxide|Oxygen|Nitrogen|Argon|Burning fossil fuels releases CO2.",
    "Units of inheritance on chromosomes are?|Genes|Cells|Tissues|Organs|Genes are sections of DNA on chromosomes.",
    "How many chromosomes in a human body cell?|46|23|44|48|Humans have 23 pairs = 46 chromosomes.",
    "Differences between members of a species?|Variation|Evolution|Pollution|Adaptation|Variation: differences within one species.",
    "Using living things to make products is?|Bio~technology|Geology|Astronomy|Metallurgy|e.g. yeast for bread, bacteria for insulin.",
    "A sudden change in DNA is a?|Mutation|Variation|Adaptation|Hybrid|A mutation is a sudden change in DNA.",
    "The waxy layer that cuts water loss from a leaf?|Cuticle|Stoma|Xylem|Vein|The waxy cuticle reduces water loss.",
    "Photosynthesis takes place in the?|Chloroplast|Nucleus|Mito~chondrion|Vacuole|Chloroplasts contain the chlorophyll.",
    "Which gas do leaves take in for photosynthesis?|Carbon dioxide|Oxygen|Nitrogen|Helium|CO2 enters through the stomata.",
    "Plants absorb water mainly through their?|Root hairs|Leaves|Flowers|Stems|Root hairs give a large surface area for uptake.",
    "Organisms that make food from sunlight are?|Autotrophs|Heterotrophs|Parasites|Saprophytes|Autotrophs make their own food.",
    "Part of a flower that receives pollen?|Stigma|Anther|Filament|Petal|Pollen sticks to the stigma.",
    "After fertilisation, the ovary becomes the?|Fruit|Seed|Flower|Leaf|The ovary develops into the fruit.",
    "After fertilisation, the ovule becomes the?|Seed|Fruit|Petal|Root|The ovule develops into the seed.",
    "Plants that live in water are called?|Hydrophytes|Xerophytes|Halophytes|Mesophytes|Hydro means water, e.g. the water lily.",
    "A cactus stores water mainly in its?|Stem|Flower|Spines|Leaves|Its thick fleshy stem stores water.",
    "The place where an organism lives is its?|Habitat|Niche|Population|Community|A habitat is the home of an organism.",
    "All organisms of one species in an area form a?|Population|Community|Ecosystem|Habitat|Population: one species in one area.",
    "Animals that eat only plants are?|Herbivores|Carnivores|Omnivores|Decomposers|Herbivores eat only plants.",
    "Clearing forests on a large scale is?|Defor~estation|Affor~estation|Recycling|Conservation|Deforestation removes large areas of forest.",
    "Reduce, reuse and recycle helps to?|Cut waste|Raise pollution|Burn more fuel|Cut more trees|The 3R save resources and reduce waste.",
    "Different forms of the same gene are called?|Alleles|Chromosomes|Cells|Nuclei|e.g. T (tall) and t (short) are alleles.",
    "A trait shown when just one allele is present is?|Dominant|Recessive|Mutant|Hybrid|A dominant allele masks the recessive one.",
    "The sex chromosomes of a human male are?|XY|XX|YY|X only|Males are XY; females are XX.",
    "Blood group shows which type of variation?|Dis~continuous|Continuous|Mutation|Hybrid|Groups A, B, AB and O are separate categories.",
    "GMO stands for genetically modified?|Organism|Oxygen|Orange|Ovary|GMO = genetically modified organism.",
    // MEDIUM
    "Primary growth increases a plant's?|Length|Girth|Leaf colour|Bark|The apical meristem makes shoots and roots longer.",
    "Secondary growth comes from the?|Vascular cambium|Apical meristem|Stomata|Root hairs|The vascular cambium makes the stem thicker.",
    "Palisade mesophyll cells contain many?|Chloroplasts|Nuclei|Vacuoles|Cell walls|Palisade cells are packed with chloroplasts.",
    "The light reaction of photosynthesis is in the?|Grana|Stroma|Nucleus|Cytoplasm|The light reaction happens in the grana (thylakoids).",
    "Guard cells open stomata when they?|Take in water|Lose water|Die|Divide|Turgid guard cells bend apart and open the stoma.",
    "Macronutrient needed to make chlorophyll?|Magnesium|Iron|Copper|Zinc|Magnesium is at the centre of chlorophyll.",
    "Water is pulled up the xylem mainly by?|Trans~piration|Gravity|Phloem pressure|Photo~synthesis|Transpiration pull draws water up the xylem.",
    "Transport of sugar in phloem is called?|Trans~location|Trans~piration|Osmosis|Guttation|Translocation moves sugars through the phloem.",
    "Plant hormone that causes cell elongation?|Auxin|Ethylene|Insulin|Adrenaline|Auxin makes plant cells elongate.",
    "The hormone ethylene helps fruits to?|Ripen|Grow roots|Photo~synthesise|Close stomata|Ethylene gas speeds up fruit ripening.",
    "Fertilisation in flowering plants is?|Double|Single|External|Asexual|One sperm fuses with the egg, the other with polar nuclei.",
    "Mangrove roots that grow upwards for air?|Pneumato~phores|Tap roots|Root hairs|Tubers|Pneumatophores take in air from waterlogged mud.",
    "Naming species with two names is?|Binomial|Trinomial|Kingdom|Phylum|Genus + species, e.g. Homo sapiens.",
    "Energy in a food chain comes first from the?|Sun|Herbivore|Decomposer|Top carnivore|Producers capture the Sun's light energy.",
    "Relationship where both organisms benefit?|Mutualism|Parasitism|Commensalism|Predation|Both benefit, e.g. legumes and nitrogen-fixing bacteria.",
    "Nitrogen-fixing bacteria live in root nodules of?|Legumes|Grasses|Ferns|Mosses|Rhizobium in legume root nodules fixes nitrogen.",
    "Eutrophication is caused by too many?|Nutrients|Fish|Rocks|Clouds|Fertiliser runoff causes an algal bloom.",
    "Cross Tt x Tt. Ratio of tall to short?|3 : 1|1 : 1|1 : 2 : 1|All tall|TT, Tt, Tt, tt gives 3 tall to 1 short.",
    "Blood group with no antigens on red cells?|O|A|B|AB|Group O red cells have no A or B antigens.",
    "Variation like height, with a range of values?|Continuous|Dis~continuous|Mutation|Hybrid|Height varies over a range: continuous variation.",
    "Spongy mesophyll has air spaces for?|Gas exchange|Storing water|Support|Making pollen|Air spaces let gases diffuse easily.",
    "Which can limit the rate of photosynthesis?|Light intensity|Soil colour|Wind direction|Leaf shape|Light, CO2 and temperature limit the rate.",
    "Starch in a leaf is tested with?|Iodine solution|Benedict's solution|Biuret reagent|Water|Iodine turns blue-black with starch.",
    "Pitcher plants trap insects to get extra?|Nitrogen|Oxygen|Water|Sunlight|They grow in nitrogen-poor soil and digest insects.",
    "Transpiration is faster when it is?|Hot|Humid|Dark|Still and cold|Heat speeds up evaporation from the leaves.",
    "A potometer measures the rate of?|Water uptake|Photo~synthesis|Respiration|Growth|It measures water uptake by a cut shoot.",
    "Roots growing towards water show?|Hydrotropism|Photo~tropism|Thigmo~tropism|Pollination|Hydro means water.",
    "The pollen tube grows down to the?|Ovule|Anther|Petal|Sepal|It carries the male gametes to the ovule.",
    "Thick cuticle and sunken stomata help plants in?|Dry habitats|Water|Shade|Cold rivers|They reduce water loss in xerophytes.",
    "In the five-kingdom system, mushrooms belong to?|Fungi|Plantae|Monera|Protista|Mushrooms are fungi.",
    "A dichotomous key is used to?|Identify organisms|Measure growth|Count cells|Test starch|It sorts organisms by pairs of features.",
    "An organism that lives on a host and harms it is a?|Parasite|Mutualist|Producer|Decomposer|A parasite benefits at the host's expense.",
    "A food web is made of many linked?|Food chains|Habitats|Kingdoms|Ecosystems|Linked food chains form a food web.",
    "Quadrats are used to estimate the?|Population of plants|Air pressure|Rainfall|Soil pH|Quadrats count plants in sample areas.",
    "Acid rain is caused mainly by?|Sulphur dioxide|Oxygen|Nitrogen gas|Water vapour|SO2 and nitrogen oxides dissolve to form acids.",
    "An example of green technology in transport?|Electric vehicles|Diesel buses|Petrol cars|Coal trains|Electric vehicles give out no exhaust gases.",
    "Genotype tt means the plant is?|Homozygous recessive|Heterozygous|Homozygous dominant|Mutant|Two recessive alleles: homozygous recessive.",
    "Cross Tt x tt. Ratio of tall to short?|1 : 1|3 : 1|1 : 2 : 1|All tall|Tt, Tt, tt, tt: half tall, half short.",
    "The sex of a baby is decided by the?|Sperm|Egg|Mother|Placenta|Sperm carries X or Y; the egg always carries X.",
    "Crossing over happens during?|Meiosis|Mitosis|Fertil~isation|Germination|Crossing over in meiosis creates variation.",
    // HARD
    "The cork cambium produces?|Cork cells|Xylem|Phloem|Leaves|The cork cambium makes protective cork cells.",
    "The growth curve of an annual plant is?|Sigmoid|Linear|Exponential|Stepwise|Annual plants grow slow, fast, then slow: S-shaped.",
    "Light reaction products used in the dark reaction?|ATP and NADPH|Glucose and O2|CO2 and water|Starch|ATP and NADPH power the Calvin cycle.",
    "At the compensation point, photosynthesis equals?|Respiration|Zero|Trans~piration|Maximum rate|Oxygen made equals oxygen used.",
    "Stomata close on very hot days to reduce?|Water loss|CO2 uptake|Light|Growth|Closing stomata reduces transpiration.",
    "Root pressure can be seen as?|Guttation|Wilting|Plasmolysis|Trans~location|Root pressure pushes water drops out of leaf edges.",
    "Which phloem cells have no nucleus when mature?|Sieve tubes|Companion cells|Guard cells|Root hairs|Mature sieve tube elements have no nucleus.",
    "Roots growing downwards is controlled by uneven?|Auxin|Light|Water|Ethylene|Auxin collects on the lower side of the root.",
    "The endosperm nucleus is formed from sperm and?|2 polar nuclei|Egg cell|Pollen tube|Stigma|Sperm + 2 polar nuclei -> triploid endosperm.",
    "Halophytes are plants adapted to?|Salty soil|Deserts only|Snow|Deep shade|Halophytes such as mangroves tolerate salt.",
    "Which kingdom has prokaryotic cells?|Monera|Protista|Fungi|Plantae|Bacteria (Monera) have no true nucleus.",
    "About how much energy passes to the next level?|10%|50%|90%|1%|Only about 10% of energy passes up each level.",
    "Biochemical oxygen demand (BOD) is high when water is?|Polluted|Clean|Cold|Fast flowing|Microbes use more oxygen in polluted water.",
    "The ozone layer is damaged mainly by?|CFCs|Carbon dioxide|Oxygen|Water vapour|CFCs release chlorine that breaks down ozone.",
    "Mendel: alleles separate during?|Meiosis|Mitosis|Fertil~isation|Germination|Allele pairs separate into gametes in meiosis.",
    "Colour blindness is linked to which chromosome?|X|Y|21|1|The colour blindness gene is on the X chromosome.",
    "Down syndrome: an extra copy of chromosome?|21|13|18|X|Down syndrome is trisomy 21 (47 chromosomes).",
    "Enzymes that cut DNA at set places are?|Restriction enzymes|Amylase|Lipase|Pepsin|Restriction enzymes cut at specific DNA sequences.",
    "Human insulin is mass-produced using modified?|Bacteria|Viruses|Algae|Worms|The human insulin gene is put into bacteria.",
    "DNA fingerprinting is used in?|Forensics|Pollination|Irrigation|Weather forecasts|DNA profiles identify people from crime scene samples.",
    "Collenchyma gives support with walls thickened at the?|Corners|Centre|Nucleus|Vacuole|Collenchyma cell walls are thickened at the corners.",
    "Sclerenchyma cell walls are strengthened by?|Lignin|Starch|Water|Chlorophyll|Lignin makes sclerenchyma walls hard and strong.",
    "Annual rings in a woody stem are formed by?|Secondary growth|Primary growth|Pollination|Photo~synthesis|Each year the cambium adds a ring of xylem.",
    "The Calvin cycle fixes carbon dioxide in the?|Stroma|Grana|Nucleus|Cytoplasm|The light-independent reaction is in the stroma.",
    "Photolysis of water in the light reaction releases?|Oxygen|Carbon dioxide|Glucose|Nitrogen|Light splits water into H+, electrons and oxygen.",
    "K+ ions move into guard cells, so water?|Enters by osmosis|Leaves the cells|Evaporates|Freezes|K+ lowers water potential, water enters, the stoma opens.",
    "Cohesion between water molecules helps?|Xylem transport|Phloem loading|Pollination|Seed dispersal|Cohesion keeps the water column in the xylem unbroken.",
    "Removing a ring of phloem from a stem causes swelling?|Above the ring|Below the ring|In the roots|Nowhere|Sugar builds up above the cut phloem.",
    "The hormone abscisic acid causes?|Stomata to close|Fruit to ripen|Cells to elongate|Roots to grow|ABA closes the stomata during drought.",
    "The hormone gibberellin promotes?|Seed germination|Leaf fall|Stomata closing|Fruit rotting|Gibberellins break seed dormancy and promote growth.",
    "The endosperm of flowering plants is?|Triploid|Diploid|Haploid|Tetraploid|Sperm (n) + 2 polar nuclei (2n) = 3n.",
    "Mangrove seeds that sprout on the parent tree are?|Viviparous|Dormant|Parasitic|Aquatic|Vivipary: seedlings grow while still attached.",
    "A pyramid of numbers is inverted when the producer is a?|Large tree|Grass|Algae|Moss|One large tree can feed many insects.",
    "Nitrifying bacteria convert ammonium compounds to?|Nitrates|Nitrogen gas|Proteins|Urea|Nitrifying bacteria make nitrates for plants.",
    "Denitrifying bacteria release?|Nitrogen gas|Nitrates|Oxygen|Ammonia|They turn nitrates back into nitrogen gas.",
    "Thermal pollution of rivers lowers dissolved?|Oxygen|Salt|Nitrogen|Sugar|Warm water holds less oxygen.",
    "A test cross uses a parent that is?|Homozygous recessive|Heterozygous|Homozygous dominant|Mutant|Crossing with tt reveals the unknown genotype.",
    "Carrier mother, normal father. Sons with haemophilia?|50%|0%|25%|100%|Sons get their X from the mother: half get the faulty X.",
    "Gene therapy aims to?|Replace faulty genes|Remove chromosomes|Clone animals|Make vaccines|A working gene is put in to treat a disease.",
    "In genetic engineering, plasmids are used as?|Vectors|Enzymes|Antibodies|Hormones|Plasmids carry new genes into bacteria.",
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
//  MASTER (teacher)
// =====================================================================

const BROADCAST_MS = 300                     // how often the master repeats its state
const REVEAL_MS = 5000                       // answer reveal + explanation
const BOARD_MS = 3000                        // leaderboard between questions
const OFFLINE_MS = 4000                      // no heartbeat for this long = board switched off

const SETUP = 0, ASK = 1, REVEAL = 2, BOARD = 3, END = 4, REVIEW = 5, HISTORY = 6
const HISTORY_SLOTS = 5                      // how many past quizzes are kept
const LEVELS = ["Easy", "Medium", "Hard"]
const COUNTS = [5, 10, 15, 20]
const TIMES = [10, 20, 30]
const MODES = ["Solo", "Teams"]

// ---------- settings (remembered between power-ups) ----------
function loadSetting(key: string, max: number, dflt: number): number {
    if (!settings.exists(key)) return dflt
    const v = settings.readNumber(key)
    return v >= 0 && v <= max ? v : dflt
}
let subject = loadSetting("q_subject", 3, 0)
let level = loadSetting("q_level", 2, 0)
let countIdx = loadSetting("q_count", 3, 1)
let timeIdx = loadSetting("q_time", 2, 2)
let mode = loadSetting("q_mode", 1, 0)
let row = 0                                   // focused setup tile (0-4)
function saveSettings() {
    settings.writeNumber("q_subject", subject)
    settings.writeNumber("q_level", level)
    settings.writeNumber("q_count", countIdx)
    settings.writeNumber("q_time", timeIdx)
    settings.writeNumber("q_mode", mode)
}

// ---------- quiz state ----------
let state = SETUP
let paused = false
let pausedLeft = 0
let phaseEnd = 0                              // when the current question / reveal / board ends
let total = 10
let qNum = 0
let order: number[] = []                      // bank ids for this quiz
let correctIdx = 0
let labels = ["", "", "", ""]
let wireQ = "", wireO = ""
let expLines: string[] = []                   // explanation for the current question, ready to draw
let showExplain = false                       // review: question or explanation
let saved = false                             // this quiz has been saved
let lastTick = -1                             // last countdown second that ticked

let lastSeen: number[] = []
let names: string[] = []
let scores: number[] = []
let streaks: number[] = []
let gains: number[] = []
let answers: number[] = []
let answerLeft: number[] = []                 // ms left on the clock when they answered
let rights: number[] = []                     // correct answers this quiz
let roster: number[] = []
for (let p = 0; p <= MAX_PLAYERS; p++) {
    lastSeen.push(-100000); names.push(cleanName("", p)); scores.push(0)
    streaks.push(0); gains.push(0); answers.push(-1); answerLeft.push(0); rights.push(0)
}

// per-question review
let revId: number[] = []
let revPerm: number[][] = []
let revPicks: number[][] = []
let revRight: number[] = []
let revAnswered: number[] = []
let revPage = 0

function heard(p: number) { return game.runtime() - lastSeen[p] < OFFLINE_MS }
function onlineCount() { let n = 0; for (let p = 1; p <= MAX_PLAYERS; p++) if (heard(p)) n++; return n }
function rosterMask() { let m = 0; for (const p of roster) m |= 1 << (p - 1); return m }
function activeMask() { let m = 0; for (const p of roster) if (heard(p)) m |= 1 << (p - 1); return m }
function answeredMask() { let m = 0; for (const p of roster) if (answers[p] >= 0) m |= 1 << (p - 1); return m }

function shuffle(a: number[]) {
    for (let i = a.length - 1; i > 0; i--) { const j = randint(0, i); const t = a[i]; a[i] = a[j]; a[j] = t }
}

// ---------- quiz flow ----------
function startQuiz() {
    roster = []
    for (let p = 1; p <= MAX_PLAYERS; p++) {
        scores[p] = 0; streaks[p] = 0; gains[p] = 0; rights[p] = 0
        if (heard(p)) roster.push(p)
    }
    if (roster.length == 0) return
    saveSettings()
    total = COUNTS[countIdx]
    order = []
    for (let i = 0; i < PER_LEVEL; i++) order.push(level * PER_LEVEL + i)
    shuffle(order)
    revId = []; revPerm = []; revPicks = []; revRight = []; revAnswered = []
    saved = false
    qNum = 0
    music.powerUp.play()
    nextQuestion()
}

function nextQuestion() {
    qNum += 1
    const id = order[qNum - 1]
    const f = bankOf(subject)[id].split("|")
    const perm = [0, 1, 2, 3]
    shuffle(perm)
    correctIdx = perm.indexOf(0)
    for (let i = 0; i < 4; i++) labels[i] = f[1 + perm[i]]
    prepare(f[0], labels)
    expLines = wrap(f[5], 25)
    wireQ = "Q" + qNum + "/" + total + ":" + subject + "," + id
    wireO = "O" + qNum + ":" + perm.join(",")
    revId.push(id); revPerm.push(perm)
    for (let p = 0; p <= MAX_PLAYERS; p++) answers[p] = -1
    phaseEnd = game.runtime() + TIMES[timeIdx] * 1000
    lastTick = -1
    state = ASK
}

// waiting only for players whose boards are still on
function allAnswered() {
    let active = 0
    for (const p of roster) if (heard(p)) { active++; if (answers[p] < 0) return false }
    return active > 0
}

function reveal() {
    const limit = TIMES[timeIdx] * 1000
    const picks = [0, 0, 0, 0]
    let right = 0, answered = 0
    for (const p of roster) {
        gains[p] = 0
        if (answers[p] >= 0) { picks[answers[p]]++; answered++ }
        if (answers[p] == correctIdx) {
            right++
            rights[p]++
            streaks[p]++
            const speed = Math.round(MIN_POINTS + (MAX_POINTS - MIN_POINTS) * Math.max(0, answerLeft[p]) / limit)
            const bonus = streaks[p] >= 3 ? Math.min(STREAK_MAX, STREAK_STEP * (streaks[p] - 2)) : 0
            gains[p] = speed + bonus
            scores[p] += gains[p]
        } else streaks[p] = 0
    }
    revPicks.push(picks); revRight.push(right); revAnswered.push(answered)
    phaseEnd = game.runtime() + REVEAL_MS
    state = REVEAL
}

function afterReveal() {
    if (qNum >= total) { state = END; music.magicWand.play(); saveResult() }
    else { phaseEnd = game.runtime() + BOARD_MS; state = BOARD }
}

function ranking(): number[] {
    const r = roster.slice()
    r.sort((a, b) => scores[b] != scores[a] ? scores[b] - scores[a] : a - b)
    return r
}
function allScores(): number[] { const a: number[] = []; for (const p of roster) a.push(scores[p]); return a }
function teamScore(team: number): number {          // average, so uneven teams are fair
    let sum = 0, n = 0
    for (const p of roster) if (teamOf(p) == team) { sum += scores[p]; n++ }
    return n == 0 ? 0 : Math.round(sum / n)
}

// ---------- buttons (kept to A, B and the arrows) ----------
function change(d: number) {
    if (row == 0) subject = (subject + d + 4) % 4
    else if (row == 1) level = Math.max(0, Math.min(2, level + d))
    else if (row == 2) countIdx = Math.max(0, Math.min(3, countIdx + d))
    else if (row == 3) timeIdx = Math.max(0, Math.min(2, timeIdx + d))
    else mode = 1 - mode
}
function pageReview(d: number) { revPage = Math.max(0, Math.min(revId.length - 1, revPage + d)); showExplain = false; showReviewPage() }
controller.up.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == SETUP) row = (row + 4) % 5
    else if (state == REVIEW) pageReview(-1)
})
controller.down.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == SETUP) row = (row + 1) % 5
    else if (state == REVIEW) pageReview(1)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == SETUP) change(-1)
    else if (state == REVIEW) pageReview(-1)
    else if (state == HISTORY) histPage = Math.max(0, histPage - 1)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == SETUP) change(1)
    else if (state == REVIEW) pageReview(1)
    else if (state == HISTORY) histPage = Math.min(histCount() - 1, histPage + 1)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (paused) return
    if (state == SETUP) startQuiz()
    else if (state == ASK) reveal()                       // end answering time now
    else if (state == REVEAL) afterReveal()               // skip ahead
    else if (state == BOARD) nextQuestion()
    else if (state == END) state = SETUP
    else if (state == REVIEW) showExplain = !showExplain   // question <-> explanation
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    if (state == ASK || state == REVEAL || state == BOARD) {       // pause / resume
        const now = game.runtime()
        if (!paused) { pausedLeft = phaseEnd - now; paused = true }
        else { phaseEnd = now + pausedLeft; paused = false }
    } else if (state == END && revId.length > 0) { revPage = 0; showExplain = false; showReviewPage(); state = REVIEW }
    else if (state == REVIEW) state = END
    else if (state == SETUP && histCount() > 0) { histPage = 0; state = HISTORY }   // saved results
    else if (state == HISTORY) state = SETUP
})

function showReviewPage() {
    const f = bankOf(subject)[revId[revPage]].split("|")
    const perm = revPerm[revPage]
    const l: string[] = []
    for (let i = 0; i < 4; i++) l.push(f[1 + perm[i]])
    prepare(f[0], l)
    expLines = wrap(f[5], 25)
}

// ---------- saved results (last 5 quizzes, kept after power-off) ----------
// each slot: "number;subject;level;questions;mode;NAME,score,right;NAME,score,right..."
let histPage = 0                              // 0 = most recent
function histCount() { return settings.exists("q_hn") ? Math.min(HISTORY_SLOTS, settings.readNumber("q_hn")) : 0 }
function saveResult() {
    if (saved || roster.length == 0) return
    saved = true
    const n = (settings.exists("q_hn") ? settings.readNumber("q_hn") : 0) + 1
    let rec = n + ";" + subject + ";" + level + ";" + total + ";" + mode
    for (const p of ranking()) rec += ";" + names[p] + "," + scores[p] + "," + rights[p]
    settings.writeString("q_h" + ((n - 1) % HISTORY_SLOTS), rec)
    settings.writeNumber("q_hn", n)
}
function histRecord(page: number): string[] {
    const n = settings.readNumber("q_hn") - page          // quiz number to show
    const key = "q_h" + ((n - 1) % HISTORY_SLOTS)
    return settings.exists(key) ? settings.readString(key).split(";") : []
}

// ---------- timing ----------
game.onUpdate(() => {
    if (paused) return
    const now = game.runtime()
    if (state == ASK) {
        const left = Math.ceil((phaseEnd - now) / 1000)
        if (left <= 3 && left >= 1 && left != lastTick) { lastTick = left; music.knock.play() }
        if (allAnswered() || now > phaseEnd) reveal()
    } else if (state == REVEAL && now > phaseEnd) afterReveal()
    else if (state == BOARD && now > phaseEnd) nextQuestion()
})

// ---------- radio ----------
// names go 2 players per message ("N1:" + 10 letters fits in one radio packet)
let nameTurn = 0
function sendNames() {
    for (let k = 0; k < 2; k++) {                 // 2 of the 4 messages per broadcast, taking turns
        const first = 1 + 2 * nameTurn
        radio.sendString("N" + first + ":" + names[first] + names[first + 1])
        nameTurn = (nameTurn + 1) % 4
    }
}
function sendScores() {
    for (const p of roster) radio.sendValue("s" + p, scores[p] * 10 + Math.min(9, streaks[p]))
}
// roster, boards still on, and team mode packed into one number
function sendRoster() { radio.sendValue("pl", rosterMask() + activeMask() * 256 + mode * 65536) }

game.onUpdateInterval(BROADCAST_MS, () => {
    if (paused) { radio.sendString("P:"); sendRoster(); return }
    if (state == SETUP) {
        radio.sendString("W:")
    } else if (state == ASK) {
        radio.sendString(wireQ)
        radio.sendString(wireO)
        radio.sendValue("t", qNum * 100 + Math.max(0, Math.ceil((phaseEnd - game.runtime()) / 1000)))
        radio.sendValue("lock", qNum * 1000 + answeredMask())
        sendRoster()
    } else if (state == REVEAL || state == BOARD) {
        radio.sendString("R" + qNum + ":" + correctIdx)
        sendScores()
        sendRoster()
        if (state == REVEAL) sendScores()                // twice while students are looking at their score
        sendNames()
    } else {
        radio.sendString("E:" + total)
        sendRoster(); sendScores(); sendNames()
    }
})

radio.onReceivedString((s: string) => {
    // heartbeat "H<p>:<name>"
    if (s.charAt(0) != "H") return
    const colon = s.indexOf(":")
    const p = parseInt(s.substr(1, colon - 1))
    if (p >= 1 && p <= MAX_PLAYERS) { lastSeen[p] = game.runtime(); names[p] = cleanName(s.substr(colon + 1, NAME_LEN), p) }
})

radio.onReceivedValue((name: string, value: number) => {
    if (name != "ans") return
    const p = Math.idiv(value, 1000)
    const n = Math.idiv(value % 1000, 10)
    const c = value % 10
    if (p < 1 || p > MAX_PLAYERS) return
    lastSeen[p] = game.runtime()
    if (state == ASK && !paused && n == qNum && roster.indexOf(p) >= 0 && answers[p] < 0 && c <= 3) {
        answers[p] = c
        answerLeft[p] = phaseEnd - game.runtime()
    }
})

// ---------- screens ----------
function drawSetup(t: Image) {
    centre(t, "Class Quiz", 3, TEXT, image.font8)
    const names6 = ["SUBJECT", "LEVEL", "QUESTIONS", "SECONDS", "MODE", "PLAYERS"]
    const n = onlineCount()
    const values = [SUBJECTS[subject], LEVELS[level], "" + COUNTS[countIdx], "" + TIMES[timeIdx], MODES[mode], "" + n]
    for (let i = 0; i < 6; i++) {
        const x = 2 + (i % 2) * 79, y = 14 + Math.idiv(i, 2) * 31
        const info = i == 5
        t.fillRect(x, y, 77, 28, info ? LINE : TILE[i % 4])
        if (i == row) { t.drawRect(x, y, 77, 28, TEXT); t.drawRect(x + 1, y + 1, 75, 26, TEXT) }
        centreIn(t, names6[i], x, 77, y + 5, info ? MUTED : BG, image.font5)
        centreIn(t, i == row ? "< " + values[i] + " >" : values[i], x, 77, y + 15, info ? (n > 0 ? OK : BAD) : BG, image.font8)
    }
    const hist = histCount() > 0 ? "  B Results" : ""
    if (n == 0) footer(t, "No players yet" + hist, LINE, MUTED)
    else footer(t, "A Start quiz" + hist, ACCENT, BG)
}

function drawTiles(t: Image, picks: number[], right: number, reveal: boolean) {
    for (let i = 0; i < 4; i++) {
        if (!reveal) tile(t, i, TILE[i], BG, false)
        else {
            const ok = i == right
            tile(t, i, ok ? OK : LINE, ok ? BG : MUTED, false)
            const s = "" + picks[i]
            t.print(s, tileX(i) + 72 - s.length * 6, tileY(i) + 2, ok ? BG : MUTED, image.font5)
        }
    }
}

function drawQuestionScreen(t: Image) {
    const left = Math.max(0, Math.ceil((paused ? pausedLeft : phaseEnd - game.runtime()) / 1000))
    header(t, qNum + "/" + total, state == ASK ? left : -1)
    if (state == ASK) drawQuestion(t)
    else drawExplanation(t)
    let done = 0, active = 0
    for (const p of roster) { if (heard(p)) active++; if (answers[p] >= 0) done++ }
    if (state == ASK) {
        drawTiles(t, [], 0, false)
        footer(t, done + " of " + active + " answered", ACCENT_LIGHT, ACCENT)
    } else {
        const picks = revPicks[revPicks.length - 1]
        drawTiles(t, picks, correctIdx, true)
        footer(t, revRight[revRight.length - 1] + " of " + roster.length + " correct", OK, BG)
    }
}

function drawBoard(t: Image) {
    header(t, qNum + "/" + total, -1)
    centre(t, "Leaderboard", 3, TEXT, image.font8)
    if (mode == 1) {
        for (let k = 0; k < 2; k++) {
            const sc = teamScore(k)
            const best = Math.max(1, Math.max(teamScore(0), teamScore(1)))
            const y = 26 + k * 34
            t.print(TEAM_NAME[k], 6, y, TEAM_COLOUR[k], image.font8)
            t.print("" + sc, 154 - ("" + sc).length * 6, y, TEXT, image.font8)
            t.fillRect(6, y + 11, Math.max(2, Math.idiv(148 * sc, best)), 12, TEAM_COLOUR[k])
        }
    } else {
        const r = ranking(), all = allScores()
        for (let i = 0; i < Math.min(5, r.length); i++) {
            const p = r[i], y = 20 + i * 17
            t.fillRect(4, y, 152, 15, i == 0 ? ACCENT : ACCENT_LIGHT)
            const ink = i == 0 ? BG : TEXT
            t.print("" + rankOf(scores[p], all), 9, y + 4, ink, image.font8)
            t.print(shown(names[p]), 24, y + 4, ink, image.font8)
            if (gains[p] > 0) t.print("+" + gains[p], 62, y + 5, i == 0 ? ACCENT_LIGHT : OK, image.font5)
            if (streaks[p] >= 3) t.print("x" + streaks[p], 98, y + 5, i == 0 ? ACCENT_LIGHT : ACCENT, image.font5)
            const s = "" + scores[p]
            t.print(s, 152 - s.length * 6, y + 4, ink, image.font8)
        }
    }
    footer(t, "Next question...", LINE, MUTED)
}

function drawResults(t: Image) {
    const r = ranking(), all = allScores()
    if (mode == 1) {
        const a = teamScore(0), b = teamScore(1)
        centre(t, a == b ? "It's a draw!" : (a > b ? TEAM_NAME[0] : TEAM_NAME[1]) + " wins!", 3, a == b ? TEXT : TEAM_COLOUR[a > b ? 0 : 1], image.font8)
        t.fillRect(4, 13, 74, 14, TEAM_COLOUR[0]); centreIn(t, "A  " + a, 4, 74, 16, BG, image.font8)
        t.fillRect(82, 13, 74, 14, TEAM_COLOUR[1]); centreIn(t, "B  " + b, 82, 74, 16, BG, image.font8)
    } else centre(t, "Results", 3, TEXT, image.font8)
    // podium: 2nd, 1st, 3rd
    const slots = [1, 0, 2]
    const heights = [30, 40, 24]
    const base = 86
    for (let k = 0; k < 3; k++) {
        const i = slots[k]
        if (i >= r.length) continue
        const p = r[i]
        const x = 8 + k * 50, h = heights[k]
        t.fillRect(x, base - h, 44, h, i == 0 ? ACCENT : ACCENT_LIGHT)
        centreIn(t, "" + rankOf(scores[p], all), x, 44, base - h + 3, i == 0 ? BG : ACCENT, image.font8)
        centreIn(t, shown(names[p]), x, 44, base - h - 10, TEXT, image.font8)
        centreIn(t, "" + scores[p], x, 44, base - 9, i == 0 ? BG : ACCENT, image.font5)
    }
    for (let i = 3; i < r.length; i++) {
        const p = r[i]
        const col = (i - 3) % 2, line = Math.idiv(i - 3, 2)
        t.print(rankOf(scores[p], all) + " " + shown(names[p]) + " " + scores[p], 8 + col * 78, 89 + line * 6, MUTED, image.font5)
    }
    footer(t, "A New quiz   B Review", ACCENT, BG)
}

// explanation in the question area (teacher only)
function drawExplanation(t: Image) {
    const n = Math.min(3, expLines.length)
    const y0 = 30 - n * 5
    for (let i = 0; i < n; i++) centre(t, expLines[i], y0 + i * 10, ACCENT, image.font8)
}

function drawReview(t: Image) {
    header(t, "Review " + (revPage + 1) + "/" + revId.length, -1)
    const ok = revRight[revPage] + "/" + roster.length + " correct"
    t.print(ok, 156 - ok.length * 6, 4, OK, image.font5)
    if (showExplain) drawExplanation(t); else drawQuestion(t)
    const perm = revPerm[revPage]
    drawTiles(t, revPicks[revPage], perm.indexOf(0), true)
    footer(t, (showExplain ? "A Question" : "A Explain") + "   B Back", LINE, TEXT)
}

function drawHistory(t: Image) {
    const r = histRecord(histPage)
    header(t, "Saved results", -1)
    const pg = (histPage + 1) + "/" + histCount()
    t.print(pg, 156 - pg.length * 6, 3, MUTED, image.font8)
    if (r.length < 5) { centre(t, "No data", 50, MUTED, image.font8); footer(t, "B Back", LINE, TEXT); return }
    const subj = parseInt(r[1]), lvl = parseInt(r[2]), qs = parseInt(r[3]), md = parseInt(r[4])
    t.fillRect(4, 14, 152, 20, ACCENT_LIGHT)
    t.print("Quiz #" + r[0] + "  " + SUBJECTS[subj], 8, 16, ACCENT, image.font8)
    t.print(LEVELS[lvl] + ", " + qs + " Qs, " + MODES[md], 8, 26, TEXT, image.font5)
    const rows = r.slice(5)
    const all: number[] = []
    for (const row of rows) all.push(parseInt(row.split(",")[1]))
    for (let i = 0; i < rows.length; i++) {
        const f = rows[i].split(",")
        const y = 38 + i * 8
        t.print("" + rankOf(parseInt(f[1]), all), 8, y, i == 0 ? ACCENT : MUTED, image.font8)
        t.print(shown(f[0]), 24, y, TEXT, image.font8)
        const right = f[2] + "/" + qs
        t.print(right, 76, y, MUTED, image.font8)
        t.print(f[1], 152 - f[1].length * 6, y, TEXT, image.font8)
    }
    footer(t, "LEFT/RIGHT older   B Back", LINE, TEXT)
}

scene.createRenderable(0, (t: Image, camera: scene.Camera) => {
    if (state == SETUP) drawSetup(t)
    else if (state == END) drawResults(t)
    else if (state == REVIEW) drawReview(t)
    else if (state == HISTORY) drawHistory(t)
    else if (state == BOARD) drawBoard(t)
    else drawQuestionScreen(t)
    if (paused) pausedBox(t, "B to resume")
})
