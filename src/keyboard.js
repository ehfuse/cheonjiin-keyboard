import { CYCLE_MS, cjBack, cjConsonant, cjCycle, cjEmpty, cjRaw, cjSpace, cjText, cjVowel } from "./engine.js";

/**
 * 화면 키보드 — 삼성 키보드 모양(천지인 한글 · 영문 QWERTY · 기호), 프레임워크 없음.
 *
 * 대상 input 에 붙인다. 시스템 키보드가 올라오지 않게 inputmode="none" 을 주고(readonly 아님 — 커서 · 블루투스 키보드는 그대로),
 * 떼어 낼 때(destroy) 원래 값으로 되돌린다.
 * 칸 글자 = base(키보드 밖에서 생긴 글자) + 조합 중 글자. 칸이 그것과 달라졌으면(블루투스로 쳤거나 바깥에서 비움) 새로 시작한다.
 * 키 오른쪽 위 작은 글자는 길게(longPressMs) 누르면 들어간다. 판 폭은 모든 판이 같고 키 폭만 바뀐다.
 */
export const LONG_PRESS_MS = 400;

const EN_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const SYM_ROWS = ["+×÷=/_<>[]", "!@#$%^&*()", "-'\":;,?"];
// 영문 쪽 기호 판 2/2(삼성 캡처)
const SYM2_ROWS = ["`~\\|{}€£¥₩", "°•○●□■♤♡◇♧", "☆▪¤《》¡¿"];
// 천지인 쪽 기호 판 세 쪽(7열 × 4줄 — 기호 여섯 + 오른쪽 기능 열, 삼성 캡처)
const KSYM_PAGES = [
    ["!?.,()", "@:;/-♡", "*_%~^#"],
    ["+×÷=\"'", "&♤☆♧\\₩", "<>{}[]"],
    ["`|$€£¥", "°○●□■◇", "※《》¤¡¿"],
];
const NUMS = "1234567890";
const KO_SUB = { ㅣ: "1", ㆍ: "2", ㅡ: "3", ㄱㅋ: "4", ㄴㄹ: "5", ㄷㅌ: "6", ㅂㅍ: "7", ㅅㅎ: "8", ㅈㅊ: "9", ㅇㅁ: "0" };

const SVG = (body) =>
    `<svg class="cjk-key__icon" viewBox="0 0 28 20" width="28" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
// ⌫ — 왼쪽이 뾰족한 오각형 + 사각 부분 가운데 작은 X(사각 높이의 약 37%). ↵ · ␣ 도 같은 28×20 · 같은 선
const ICON_BACK = SVG('<path d="M9 3h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7z"/><path d="M14.9 7.4l5.2 5.2M20.1 7.4l-5.2 5.2"/>');
const ICON_ENTER = SVG('<path d="M23 4v5a3 3 0 0 1-3 3H6"/><path d="M10 8l-4 4 4 4"/>');
const ICON_SPACE = SVG('<path d="M4 9v5h20V9"/>');
// ⇧ — 꺼짐 · 한 번은 테두리 화살표, 고정은 안을 채운 화살표(삼성처럼). 색은 키 글자 색 / 켜지면 --cjk-accent
const ICON_SHIFT = SVG('<path d="M14 3l-8 8h4.5v6h7v-6H22z"/>');
const ICON_SHIFT_LOCK = SVG('<path d="M14 3l-8 8h4.5v6h7v-6H22z" fill="currentColor"/>');
/** ⇧ 두 번 연달아 누르면 고정이 되는 시간(ms) */
export const SHIFT_LOCK_MS = 500;
/** 크기 옵션 → CSS 변수(숫자는 px) */
const SIZE_VARS = { keyFontSize: "--cjk-key-font-size", koFontSize: "--cjk-ko-font-size", fnFontSize: "--cjk-fn-font-size", iconSize: "--cjk-icon-size", hintFontSize: "--cjk-hint-font-size" };
export function applySizeVars(el, opts) {
    for (const [k, v] of Object.entries(SIZE_VARS)) {
        const x = opts[k];
        if (x === undefined || x === null || x === "") el.style.removeProperty(v);
        else el.style.setProperty(v, typeof x === "number" ? x + "px" : String(x));
    }
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * @param {import("../index").KeyboardOptions} opts
 */
export function createCheonjiinKeyboard(opts) {
    const { input, container, onEnter, onChange, maxLength, longPressMs = LONG_PRESS_MS, cycleMs = CYCLE_MS, shiftLockMs = SHIFT_LOCK_MS, setInputMode = true, enterLabel = "입력", className = "" } = opts;
    if (!input) throw new Error("input 이 필요합니다");
    const el = document.createElement("div");
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", opts.ariaLabel || "화면 키보드");
    applySizeVars(el, opts);
    const prevMode = input.getAttribute("inputmode");
    if (setInputMode) input.setAttribute("inputmode", "none");

    let st = cjEmpty();
    let base = "";
    // 판: ko 천지인 · en 영문 · sym 영문 쪽 기호(두 쪽) · ksym 천지인 쪽 기호(세 쪽) · num 천지인 숫자
    let mode = opts.mode || "ko";
    // 숫자 · 기호 판에서 [가]/[ABC] 로 돌아갈 글자 판(마지막에 쓴 한글 · 영문)
    let textMode = mode === "en" || mode === "sym" ? "en" : "ko";
    let page = 0;
    let shift = 0; // 0 꺼짐 · 1 한 번(다음 한 글자) · 2 고정
    let shiftAt = 0;
    const limit = () => (maxLength ?? (input.maxLength > 0 ? input.maxLength : Infinity));

    const setValue = (v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, v);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        try {
            input.setSelectionRange(v.length, v.length);
        } catch {
            /* 커서를 못 두는 칸 */
        }
    };
    const apply = (f) => {
        if (input.value !== base + cjText(st)) {
            base = input.value;
            st = cjEmpty();
        }
        const next = f(st, Date.now());
        if (next === null) {
            base = Array.from(base).slice(0, -1).join("");
            st = cjEmpty();
        } else {
            if ((base + cjText(next)).length > limit()) return;
            st = next;
        }
        const v = base + cjText(st);
        setValue(v);
        if (document.activeElement !== input) input.focus();
        onChange?.(v);
    };
    const raw = (ch) => apply((s, now) => cjRaw(s, ch, now));
    const enter = () => {
        st = cjEmpty();
        base = "";
        onEnter?.(input.value);
    };
    const go = (m) => {
        if (m !== "en") shift = 0;
        if (m === "ko" || m === "en") textMode = m;
        mode = m;
        page = 0;
        render();
    };
    const turn = (n) => {
        page = (page + 1) % n;
        render();
    };

    /** 키 정의 → { label(html), aria, sub, w, fn, on, press }.
     *  맨 아랫줄(세 판 같은 규칙): 판 바꾸기([!#1] · [한글] · [ABC])와 [한/영]은 같은 폭, 띄어쓰기가 남는 폭을 가진다.
     *  한글 판만 삼성처럼 [!#1][한/영]이 한 칸을 반씩 나눈다 */
    const fnKey = (label, aria, press, w) => ({ label, aria, press, fn: true, w });
    const keys = () => {
        const back = fnKey(ICON_BACK, "지우기", () => apply((s) => cjBack(s)));
        const ent = fnKey(ICON_ENTER, enterLabel, enter);
        const space = fnKey(ICON_SPACE, "띄어쓰기", () => apply((s, now) => cjSpace(s, now)));
        const at = fnKey("@", "@", () => raw("@"));
        const dot = fnKey(".", ".", () => raw("."));
        const hanEn = fnKey("한/영", mode === "ko" ? "영문으로" : "한글로", () => go(mode === "ko" ? "en" : "ko"));
        const punct = fnKey(".,?!", "문장 부호", () => apply((s, now) => cjCycle(s, ".,?!", now, cycleMs)));
        // 숫자 · 천지인 기호 판의 돌아가기 — 들어오기 전 글자 판(한글이면 [가], 영문이면 [ABC])
        const toKo = (w) => (textMode === "en" ? fnKey("ABC", "영문으로", () => go("en"), w) : fnKey("가", "한글로", () => go("ko"), w));
        const numRow = NUMS.split("").map((n) => ({ label: n, press: () => raw(n) }));
        const S = (ch) => ({ label: esc(ch), aria: ch, press: () => raw(ch) });
        if (mode === "ko") {
            const v = (s, aria) => ({ label: s, aria, sub: KO_SUB[s], press: () => apply((st0, now) => cjVowel(st0, s, now)) });
            const c = (k) => ({ label: k, aria: k.split("").join(" "), sub: KO_SUB[k], press: () => apply((st0, now) => cjConsonant(st0, k, now, cycleMs)) });
            return [
                [v("ㅣ", "ㅣ"), v("ㆍ", "아래아 점"), v("ㅡ", "ㅡ"), back],
                [c("ㄱㅋ"), c("ㄴㄹ"), c("ㄷㅌ"), ent],
                [c("ㅂㅍ"), c("ㅅㅎ"), c("ㅈㅊ"), punct],
                // [!#1] = 숫자 판(휴대폰 키보드와 같은 흐름 — 숫자 판의 [#+=] 에서 기호 판, 기호 판의 [123] 에서 숫자 판)
                [fnKey("!#1", "숫자", () => go("num"), 0.5), { ...hanEn, w: 0.5 }, c("ㅇㅁ"), space, at],
            ];
        }
        if (mode === "num") {
            // 천지인 숫자 판 — 1~9 세 줄 + 0, 오른쪽 기능 열(⌫ ↵ .,?! @), 맨 아랫줄 [#+=][가] 가 한 칸을 반씩([#+=] 는 기호 판)
            return [
                [S("1"), S("2"), S("3"), back],
                [S("4"), S("5"), S("6"), ent],
                [S("7"), S("8"), S("9"), punct],
                [fnKey("#+=", "기호", () => go("ksym"), 0.5), toKo(0.5), S("0"), space, at],
            ];
        }
        if (mode === "ksym") {
            // 천지인 쪽 기호 판 — 7열 × 4줄, 세 쪽. 맨 아랫줄 [123][가] 회색 한 칸씩 · [N/3] 흰 두 칸(다음 쪽) · [␣] 흰 두 칸 · [@] 회색
            const rows = KSYM_PAGES[page];
            return [
                [...rows[0].split("").map(S), back],
                [...rows[1].split("").map(S), ent],
                [...rows[2].split("").map(S), punct],
                [fnKey("123", "숫자", () => go("num")), toKo(1), { label: `${page + 1}/3`, aria: `다음 쪽 (${page + 1}/3)`, w: 2, press: () => turn(3) }, { ...space, fn: false, w: 2 }, at],
            ];
        }
        if (mode === "en") {
            const L = (ch, sub) => ({
                label: shift ? ch.toUpperCase() : ch,
                sub,
                press: () => {
                    raw(shift ? ch.toUpperCase() : ch);
                    if (shift === 1) {
                        shift = 0;
                        render();
                    }
                },
            });
            // ⇧ 세 상태: 꺼짐 → 한 번(누름) → 고정(shiftLockMs 안에 한 번 더) / 한 번에서 늦게 다시 누르면 꺼짐 / 고정에서 누르면 꺼짐
            const pressShift = () => {
                const now = Date.now();
                shift = shift === 0 ? 1 : shift === 1 && now - shiftAt <= shiftLockMs ? 2 : 0;
                shiftAt = now;
                render();
            };
            // ⇧ 는 손이 닿는 순간(pointerdown) 바꾼다 — click 을 기다리면 빠른 두 번 누름에서 click 하나가 빠지거나(손가락이 조금 움직임 · 다시 그린 키) 간격이 늘어 고정이 안 됐다
            const sh = { ...fnKey(shift === 2 ? ICON_SHIFT_LOCK : ICON_SHIFT, shift === 2 ? "대문자 고정" : shift === 1 ? "대문자 한 글자" : "대문자", pressShift, 1.5), on: shift > 0, down: true };
            return [
                numRow,
                EN_ROWS[0].split("").map((ch, i) => L(ch, SYM_ROWS[0][i])),
                EN_ROWS[1].split("").map((ch, i) => L(ch, SYM_ROWS[1][i])),
                [sh, ...EN_ROWS[2].split("").map((ch, i) => L(ch, SYM_ROWS[2][i])), { ...back, w: 1.5 }],
                [fnKey("!#1", "기호", () => go("sym"), 1.5), { ...hanEn, w: 1.5 }, at, { ...space, w: 3.5 }, dot, { ...ent, w: 1.5 }],
            ];
        }
        // 영문 쪽 기호 판 — 두 쪽([1/2] ↔ [2/2]), [ABC] 는 영문 판으로
        const rows = page === 0 ? SYM_ROWS : SYM2_ROWS;
        return [
            numRow,
            rows[0].split("").map(S),
            rows[1].split("").map(S),
            [fnKey(`${page + 1}/2`, `다음 쪽 (${page + 1}/2)`, () => turn(2), 1.5), ...rows[2].split("").map(S), { ...back, w: 1.5 }],
            [fnKey("ABC", "영문으로", () => go("en"), 1.5), { ...hanEn, w: 1.5 }, at, { ...space, w: 3.5 }, dot, { ...ent, w: 1.5 }],
        ];
    };

    let list = [];
    const render = () => {
        el.className = `cjk-keyboard cjk-keyboard--${mode}${className ? " " + className : ""}`;
        const rows = keys();
        list = rows.flat();
        let n = 0;
        el.innerHTML = rows
            .map(
                (r) =>
                    `<div class="cjk-row">${r
                        .map((k) => {
                            const i = n++;
                            const style = k.w && k.w !== 1 ? ` style="flex-grow:${k.w}"` : "";
                            const aria = k.aria ? ` aria-label="${esc(k.aria)}"` : "";
                            const sub = k.sub ? `<span class="cjk-key__sub" aria-hidden="true">${esc(k.sub)}</span>` : "";
                            return `<button type="button" class="cjk-key${k.fn ? " cjk-key--fn" : ""}${k.w && k.w < 1 ? " cjk-key--half" : ""}${k.on ? " is-on" : ""}" data-i="${i}"${style}${aria}><span class="cjk-key__main">${k.label}</span>${sub}</button>`;
                        })
                        .join("")}</div>`,
            )
            .join("");
    };

    // 누르기 — 포커스(커서)를 빼앗지 않게 pointerdown 기본 동작을 막는다. 길게 누르면 작은 글자, 손을 뗄 때의 보통 누름은 건너뛴다
    let timer = 0;
    let longDone = false;
    const keyOf = (e) => {
        const b = e.target instanceof Element ? e.target.closest(".cjk-key") : null;
        return b && el.contains(b) ? { b, k: list[Number(b.dataset.i)] } : null;
    };
    const onDown = (e) => {
        // 판 어디를 눌러도(키 사이 빈틈 포함) 칸 포커스를 빼앗지 않고, 누름은 판이 받는다(바깥 백드롭으로 새지 않게)
        e.preventDefault();
        e.stopPropagation();
        const hit = keyOf(e);
        if (!hit) return;
        longDone = false;
        clearTimeout(timer);
        if (hit.k.down) {
            if (e.button > 0) return;
            hit.k.press();
            return;
        }
        if (hit.k.sub) {
            const sub = hit.k.sub;
            timer = window.setTimeout(() => {
                longDone = true;
                raw(sub);
            }, longPressMs);
        }
    };
    const stop = () => clearTimeout(timer);
    const onClick = (e) => {
        e.stopPropagation();
        const hit = keyOf(e);
        if (!hit) return;
        if (longDone) {
            longDone = false;
            return;
        }
        // 누를 때 바뀌는 키(⇧)는 pointerdown 에서 이미 눌렀다 — 키보드(Enter · Space)로 누른 click(detail 0)만 받는다
        if (hit.k.down && e.detail !== 0) return;
        hit.k.press();
    };
    const noMenu = (e) => keyOf(e) && e.preventDefault();
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("mousedown", (e) => e.preventDefault());
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
    el.addEventListener("pointerleave", stop, true);
    el.addEventListener("click", onClick);
    el.addEventListener("contextmenu", noMenu);

    render();
    if (container) container.appendChild(el);

    return {
        element: el,
        get mode() {
            return mode;
        },
        setMode: go,
        /** 조합 중인 상태를 버린다(칸 글자는 그대로) */
        reset() {
            st = cjEmpty();
            base = "";
        },
        destroy() {
            clearTimeout(timer);
            el.remove();
            if (setInputMode) {
                if (prevMode === null) input.removeAttribute("inputmode");
                else input.setAttribute("inputmode", prevMode);
            }
        },
    };
}
