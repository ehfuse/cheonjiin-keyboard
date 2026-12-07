import { CYCLE_MS, cjBack, cjConsonant, cjCycle, cjEmpty, cjRaw, cjSpace, cjText, cjVowel } from "./engine.js";

/**
 * 화면 키보드 — 삼성 키보드 모양(천지인 한글 · 영문 QWERTY · 기호), 프레임워크 없음.
 *
 * 대상 input 에 붙인다. 시스템 키보드가 올라오지 않게 inputmode="none" 을 주고(readonly 아님 — 커서 · 블루투스 키보드는 그대로),
 * 떼어 낼 때(destroy) 원래 값으로 되돌린다.
 * 칸 글자 = base(키보드 밖에서 생긴 글자) + 조합 중 글자. 칸이 그것과 달라졌으면(블루투스로 쳤거나 바깥에서 비움) 새로 시작한다.
 * 키 오른쪽 위 작은 글자는 길게(longPressMs) 누르면 들어간다. 판 폭은 세 판 모두 같고 키 폭만 바뀐다.
 */
export const LONG_PRESS_MS = 400;

const EN_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const SYM_ROWS = ["+×÷=/_<>[]", "!@#$%^&*()", "-'\":;,?"];
const NUMS = "1234567890";
const KO_SUB = { ㅣ: "1", ㆍ: "2", ㅡ: "3", ㄱㅋ: "4", ㄴㄹ: "5", ㄷㅌ: "6", ㅂㅍ: "7", ㅅㅎ: "8", ㅈㅊ: "9", ㅇㅁ: "0" };

const SVG = (body) =>
    `<svg class="cjk-key__icon" viewBox="0 0 28 20" width="28" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
// ⌫ — 왼쪽이 뾰족한 오각형 + 사각 부분 가운데 작은 X(사각 높이의 약 37%). ↵ · ␣ 도 같은 28×20 · 같은 선
const ICON_BACK = SVG('<path d="M9 3h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7z"/><path d="M14.9 7.4l5.2 5.2M20.1 7.4l-5.2 5.2"/>');
const ICON_ENTER = SVG('<path d="M23 4v5a3 3 0 0 1-3 3H6"/><path d="M10 8l-4 4 4 4"/>');
const ICON_SPACE = SVG('<path d="M4 9v5h20V9"/>');

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * @param {import("../index").KeyboardOptions} opts
 */
export function createCheonjiinKeyboard(opts) {
    const { input, container, onEnter, onChange, maxLength, longPressMs = LONG_PRESS_MS, cycleMs = CYCLE_MS, setInputMode = true, enterLabel = "입력", className = "" } = opts;
    if (!input) throw new Error("input 이 필요합니다");
    const el = document.createElement("div");
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", opts.ariaLabel || "화면 키보드");
    const prevMode = input.getAttribute("inputmode");
    if (setInputMode) input.setAttribute("inputmode", "none");

    let st = cjEmpty();
    let base = "";
    let mode = opts.mode || "ko";
    let symFrom = mode === "en" ? "en" : "ko";
    let shift = 0; // 0 끔 · 1 다음 한 글자만 · 2 고정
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
        if (m === "sym") symFrom = mode === "en" ? "en" : "ko";
        if (m !== "en") shift = 0;
        mode = m;
        render();
    };

    /** 키 정의 → { label(html), aria, sub, w, fn, on, press } */
    const fnKey = (label, aria, press, w) => ({ label, aria, press, fn: true, w });
    const keys = () => {
        const back = fnKey(ICON_BACK, "지우기", () => apply((s) => cjBack(s)));
        const ent = fnKey(ICON_ENTER, enterLabel, enter);
        const space = fnKey(ICON_SPACE, "띄어쓰기", () => apply((s, now) => cjSpace(s, now)));
        const at = fnKey("@", "@", () => raw("@"));
        const dot = fnKey(".", ".", () => raw("."));
        const hanEn = fnKey("한/영", mode === "ko" ? "영문으로" : "한글로", () => go(mode === "ko" ? "en" : "ko"));
        const toSym = fnKey("!#1", "기호", () => go("sym"));
        const numRow = NUMS.split("").map((n) => ({ label: n, press: () => raw(n) }));
        if (mode === "ko") {
            const v = (s, aria) => ({ label: s, aria, sub: KO_SUB[s], press: () => apply((st0, now) => cjVowel(st0, s, now)) });
            const c = (k) => ({ label: k, aria: k.split("").join(" "), sub: KO_SUB[k], press: () => apply((st0, now) => cjConsonant(st0, k, now, cycleMs)) });
            return [
                [v("ㅣ", "ㅣ"), v("ㆍ", "아래아 점"), v("ㅡ", "ㅡ"), back],
                [c("ㄱㅋ"), c("ㄴㄹ"), c("ㄷㅌ"), ent],
                [c("ㅂㅍ"), c("ㅅㅎ"), c("ㅈㅊ"), fnKey(".,?!", "문장 부호", () => apply((s, now) => cjCycle(s, ".,?!", now, cycleMs)))],
                [{ ...toSym, w: 0.5 }, { ...hanEn, w: 0.5 }, c("ㅇㅁ"), space, at],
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
            const sh = { ...fnKey("⇧", shift === 2 ? "대문자 고정 풀기" : "대문자", () => ((shift = shift === 0 ? 1 : shift === 1 ? 2 : 0), render()), 1.5), on: shift > 0 };
            return [
                numRow,
                EN_ROWS[0].split("").map((ch, i) => L(ch, SYM_ROWS[0][i])),
                EN_ROWS[1].split("").map((ch, i) => L(ch, SYM_ROWS[1][i])),
                [sh, ...EN_ROWS[2].split("").map((ch, i) => L(ch, SYM_ROWS[2][i])), { ...back, w: 1.5 }],
                [{ ...toSym, w: 1.5 }, hanEn, at, { ...space, w: 4 }, dot, { ...ent, w: 1.5 }],
            ];
        }
        const S = (ch) => ({ label: esc(ch), aria: ch, press: () => raw(ch) });
        return [
            numRow,
            SYM_ROWS[0].split("").map(S),
            SYM_ROWS[1].split("").map(S),
            [...SYM_ROWS[2].split("").map(S), { ...back, w: 1.5 }],
            [fnKey(symFrom === "en" ? "ABC" : "한글", symFrom === "en" ? "영문으로" : "한글로", () => go(symFrom), 1.5), hanEn, at, { ...space, w: 4 }, dot, { ...ent, w: 1.5 }],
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
                            return `<button type="button" class="cjk-key${k.fn ? " cjk-key--fn" : ""}${k.on ? " is-on" : ""}" data-i="${i}"${style}${aria}><span class="cjk-key__main">${k.label}</span>${sub}</button>`;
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
        const hit = keyOf(e);
        if (!hit) return;
        e.preventDefault();
        longDone = false;
        clearTimeout(timer);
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
        const hit = keyOf(e);
        if (!hit) return;
        if (longDone) {
            longDone = false;
            return;
        }
        hit.k.press();
    };
    const noMenu = (e) => keyOf(e) && e.preventDefault();
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("mousedown", (e) => keyOf(e) && e.preventDefault());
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
