/**
 * 천지인 조합 엔진(삼성 천지인 표준) — DOM 없이 돈다.
 *
 * 입력은 "단위" 줄로 들고 있다: 자음 단위(연타로 바뀐 마지막 자음) · 모음 획(ㅣ ㆍ ㅡ) · 띄어쓰기 · 조합하지 않는 글자.
 * 글자는 단위 줄을 처음부터 다시 조합해 만든다 — 지우기는 마지막 단위 하나(자음 하나 · 모음 획 하나 · 글자 하나)를 지운다.
 *  - 자음 키 연타: ㄱ→ㅋ→ㄲ, ㄴ→ㄹ, ㄷ→ㅌ→ㄸ, ㅂ→ㅍ→ㅃ, ㅅ→ㅎ→ㅆ, ㅈ→ㅊ→ㅉ, ㅇ→ㅁ (끝이면 처음으로).
 *    같은 키를 cycleMs(기본 1초) 안에 다시 누르면 바꾸고, 그보다 늦거나 띄어쓰기로 끊었으면 새 자음.
 *  - 띄어쓰기: 연타가 열려 있으면 끊기만 하고(삼성과 같다), 아니면 빈칸.
 *  - 모음 획 줄은 ㅣㆍ=ㅏ · ㆍㅣ=ㅓ · ㆍㅡ=ㅗ · ㅡㆍ=ㅜ · ㅣㆍㆍ=ㅑ … 처럼 가장 길게 맞는 것부터 바꾼다.
 */
export const CYCLE_MS = 1000;

export const CJ_KEYS = ["ㄱㅋ", "ㄴㄹ", "ㄷㅌ", "ㅂㅍ", "ㅅㅎ", "ㅈㅊ", "ㅇㅁ"];
const CYCLE = {
    ㄱㅋ: ["ㄱ", "ㅋ", "ㄲ"],
    ㄴㄹ: ["ㄴ", "ㄹ"],
    ㄷㅌ: ["ㄷ", "ㅌ", "ㄸ"],
    ㅂㅍ: ["ㅂ", "ㅍ", "ㅃ"],
    ㅅㅎ: ["ㅅ", "ㅎ", "ㅆ"],
    ㅈㅊ: ["ㅈ", "ㅊ", "ㅉ"],
    ㅇㅁ: ["ㅇ", "ㅁ"],
};

/** 빈 상태 */
export const cjEmpty = () => ({ units: [], open: false, last: 0 });

/** 자음 키(CJ_KEYS 가운데 하나) */
export function cjConsonant(s, key, now, cycleMs = CYCLE_MS) {
    if (!CYCLE[key]) throw new Error("알 수 없는 자음 키: " + key);
    const u = s.units[s.units.length - 1];
    if (s.open && u && u.t === "c" && u.key === key && now - s.last <= cycleMs) {
        return { units: [...s.units.slice(0, -1), { t: "c", key, i: (u.i + 1) % CYCLE[key].length }], open: true, last: now };
    }
    return { units: [...s.units, { t: "c", key, i: 0 }], open: true, last: now };
}
/** 모음 획 ㅣ · ㆍ · ㅡ */
export const cjVowel = (s, v, now) => ({ units: [...s.units, { t: "v", s: v }], open: false, last: now });
/** 띄어쓰기 — 연타 중이면 끊기만 */
export const cjSpace = (s, now) => (s.open ? { ...s, open: false, last: now } : { units: [...s.units, { t: "sp" }], open: false, last: now });
/** 조합하지 않는 글자 하나(숫자 · 영문 · 기호 · 길게 눌러 넣은 글자) — 자음 연타도 끊는다 */
export const cjRaw = (s, ch, now) => ({ units: [...s.units, { t: "r", ch }], open: false, last: now });
/** 연타로 도는 글자 키(예: ".,?!" — . → , → ? → !) */
export function cjCycle(s, cyc, now, cycleMs = CYCLE_MS) {
    const u = s.units[s.units.length - 1];
    if (s.open && u && u.t === "r" && u.cyc === cyc && now - s.last <= cycleMs) {
        const i = ((u.i || 0) + 1) % cyc.length;
        return { units: [...s.units.slice(0, -1), { t: "r", ch: cyc[i], cyc, i }], open: true, last: now };
    }
    return { units: [...s.units, { t: "r", ch: cyc[0], cyc, i: 0 }], open: true, last: now };
}
/** 마지막 단위 하나를 지운다. 지울 단위가 없으면 null(입력 칸 글자를 한 자 지우라는 뜻) */
export const cjBack = (s) => (s.units.length ? { units: s.units.slice(0, -1), open: false, last: 0 } : null);

// 모음 획 줄 → 모음. 가장 긴 것부터 맞춘다
const VOWELS = {
    ㅣ: "ㅣ", ㆍ: "ㆍ", ㅡ: "ㅡ", ㆍㆍ: "ᆢ",
    ㅣㆍ: "ㅏ", ㅣㆍㆍ: "ㅑ", ㆍㅣ: "ㅓ", ㆍㆍㅣ: "ㅕ", ㆍㅡ: "ㅗ", ㆍㆍㅡ: "ㅛ", ㅡㆍ: "ㅜ", ㅡㆍㆍ: "ㅠ", ㅡㅣ: "ㅢ",
    ㅣㆍㅣ: "ㅐ", ㅣㆍㆍㅣ: "ㅒ", ㆍㅣㅣ: "ㅔ", ㆍㆍㅣㅣ: "ㅖ",
    ㆍㅡㅣ: "ㅚ", ㆍㅡㅣㆍ: "ㅘ", ㆍㅡㅣㆍㅣ: "ㅙ",
    ㅡㆍㅣ: "ㅟ", ㅡㆍㆍㅣ: "ㅝ", ㅡㆍㆍㅣㅣ: "ㅞ",
};
function strokesToVowels(run) {
    const out = [];
    let i = 0;
    while (i < run.length) {
        let n = Math.min(5, run.length - i);
        while (n > 1 && !VOWELS[run.slice(i, i + n)]) n--;
        out.push(VOWELS[run.slice(i, i + n)]);
        i += n;
    }
    return out;
}

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const JONG2 = { ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ", ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ" };

/** 자모 줄(자음 · 모음 · ㆍ · ᆢ · 그 밖의 글자)을 음절로 묶는다 */
export function composeJamo(jamo) {
    let out = "";
    let cho = "", jung = "", jong = [];
    const flush = () => {
        if (cho && jung) {
            const j = jong.length ? (jong.length === 2 ? JONG2[jong.join("")] : jong[0]) : "";
            out += String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(j));
        } else out += cho + jung;
        cho = "";
        jung = "";
        jong = [];
    };
    for (const x of jamo) {
        if (x.length === 1 && CHO.includes(x)) {
            if (cho && jung) {
                if (!jong.length && JONG.includes(x)) jong = [x];
                else if (jong.length === 1 && JONG2[jong[0] + x]) jong = [jong[0], x];
                else {
                    flush();
                    cho = x;
                }
            } else {
                flush();
                cho = x;
            }
        } else if (x.length === 1 && JUNG.includes(x)) {
            if (cho && jung && jong.length) {
                const move = jong.pop();
                flush();
                cho = move;
                jung = x;
            } else if (cho && !jung) jung = x;
            else {
                flush();
                out += x;
            }
        } else {
            flush();
            out += x;
        }
    }
    flush();
    return out;
}

/** 단위 줄 → 화면 글자 */
export function cjText(s) {
    const jamo = [];
    let run = "";
    const endRun = () => {
        if (run) jamo.push(...strokesToVowels(run));
        run = "";
    };
    for (const u of s.units) {
        if (u.t === "v") run += u.s;
        else {
            endRun();
            jamo.push(u.t === "c" ? CYCLE[u.key][u.i] : u.t === "r" ? u.ch : " ");
        }
    }
    endRun();
    return composeJamo(jamo);
}
