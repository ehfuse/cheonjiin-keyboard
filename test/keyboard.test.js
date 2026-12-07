import { test } from "node:test";
import assert from "node:assert/strict";

// DOM 없이 돌리는 가벼운 흉내 — 키보드 그리기 · 길게 누르기 · 대문자 · inputmode 를 본다
class Ev { constructor(type, init = {}) { this.type = type; this.bubbles = !!init.bubbles; this.defaultPrevented = false; } preventDefault() { this.defaultPrevented = true; } stopPropagation() { this.stopped = true; } }
globalThis.Event = Ev;
class El {
    constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.listeners = {}; this.className = ""; this._html = ""; this.dataset = {}; this.parent = null; const st = {}; this.style = { setProperty: (k, v) => (st[k] = v), removeProperty: (k) => delete st[k], getPropertyValue: (k) => st[k] ?? "" }; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; }
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); } dispatchEvent(e) { (this.listeners[e.type] || []).forEach((f) => f(e)); return true; }
    appendChild(c) { this.children.push(c); c.parent = this; return c; } remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); }
    contains() { return true; }
    set innerHTML(h) { this._html = h; } get innerHTML() { return this._html; }
}
globalThis.Element = El;
class Input extends El { constructor() { super("INPUT"); this._v = ""; this.maxLength = -1; } get value() { return this._v; } set value(v) { this._v = v; } focus() { globalThis.document.activeElement = this; } setSelectionRange() {} }
globalThis.HTMLInputElement = Input;
globalThis.document = { activeElement: null, createElement: (t) => new El(t) };
globalThis.window = globalThis;
const { createCheonjiinKeyboard } = await import("../src/keyboard.js");

/** 그린 HTML 에서 i 번째 키를 찾는 흉내 단추 */
function keys(kb) {
    const html = kb.element.innerHTML;
    return [...html.matchAll(/<button[^>]*data-i="(\d+)"[^>]*?(?:aria-label="([^"]*)")?>(?:<span class="cjk-key__main">)(.*?)<\/span>/g)].map((m) => ({ i: m[1], aria: m[2], label: m[3] }));
}
function btn(i) { const b = new El("BUTTON"); b.dataset.i = String(i); b.closest = () => b; return b; }
function find(kb, name) { const ks = keys(kb); const k = ks.find((x) => x.aria === name || x.label === name) || ks.find((x) => x.label.toLowerCase() === name.toLowerCase()); if (!k) throw new Error("키 없음 " + name); return btn(k.i); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function tap(kb, name, hold = 0) {
    const b = find(kb, name);
    const fire = (t) => kb.element.dispatchEvent(Object.assign(new Ev(t), { target: b }));
    fire("pointerdown"); if (hold) await sleep(hold); fire("pointerup"); fire("click");
}

test("inputmode none 을 주고 destroy 때 되돌린다", () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input });
    assert.equal(input.getAttribute("inputmode"), "none");
    kb.destroy();
    assert.equal(input.getAttribute("inputmode"), null);
});
test("한글 판 — 키 17개, 4줄", () => {
    const kb = createCheonjiinKeyboard({ input: new Input() });
    assert.equal(keys(kb).length, 17);
    assert.equal((kb.element.innerHTML.match(/class="cjk-row"/g) || []).length, 4);
});
test("천지인으로 김 · 길게 누르면 숫자", async () => {
    const input = new Input();
    const changes = [];
    const kb = createCheonjiinKeyboard({ input, onChange: (v) => changes.push(v), longPressMs: 30 });
    for (const k of ["ㄱ ㅋ", "ㅣ", "ㅇ ㅁ", "ㅇ ㅁ"]) await tap(kb, k);
    assert.equal(input.value, "김");
    await tap(kb, "ㄱ ㅋ", 60);
    assert.equal(input.value, "김4");
    assert.equal(changes.at(-1), "김4");
});
test("영문 — ⇧ 한 번은 한 글자, 두 번은 고정 · 길게 누르면 기호", async () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input, longPressMs: 30 });
    await tap(kb, "영문으로");
    assert.equal(kb.mode, "en");
    await tap(kb, "대문자"); await tap(kb, "k"); await tap(kb, "i");
    assert.equal(input.value, "Ki");
    await tap(kb, "대문자"); await tap(kb, "대문자 한 글자"); await tap(kb, "A"); await tap(kb, "B");
    assert.equal(input.value, "KiAB");
    await tap(kb, "대문자 고정"); await tap(kb, "q", 60);
    assert.equal(input.value, "KiAB+");
});
test("기호 판 · ↵ 는 onEnter · 바깥에서 칸을 비우면 새로 시작", async () => {
    const input = new Input();
    let entered = null;
    const kb = createCheonjiinKeyboard({ input, onEnter: (v) => (entered = v) });
    await tap(kb, "숫자"); await tap(kb, "기호"); await tap(kb, "#"); await tap(kb, "숫자"); await tap(kb, "7");
    assert.equal(input.value, "#7");
    await tap(kb, "입력");
    assert.equal(entered, "#7");
    input.value = "";
    await tap(kb, "한글로"); await tap(kb, "ㄱ ㅋ"); await tap(kb, "ㅣ");
    assert.equal(input.value, "기");
});
test("maxLength 를 넘지 않는다", async () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input, maxLength: 2 });
    await tap(kb, "숫자"); for (const k of ["1", "2", "3"]) await tap(kb, k);
    assert.equal(input.value, "12");
});
test("크기 옵션은 CSS 변수로 — 숫자는 px", () => {
    const kb = createCheonjiinKeyboard({ input: new Input(), keyFontSize: 24, iconSize: "2.5em", fnFontSize: 20 });
    assert.equal(kb.element.style.getPropertyValue("--cjk-key-font-size"), "24px");
    assert.equal(kb.element.style.getPropertyValue("--cjk-icon-size"), "2.5em");
    assert.equal(kb.element.style.getPropertyValue("--cjk-fn-font-size"), "20px");
});
test("⇧ 세 상태 — 한 번은 한 글자 뒤 꺼짐, 두 번은 고정 유지, 고정에서 한 번은 꺼짐, 늦은 두 번째는 꺼짐", async () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input, mode: "en", shiftLockMs: 200 });
    const state = () => (kb.element.innerHTML.includes('aria-label="대문자 고정"') ? "고정" : kb.element.innerHTML.includes('aria-label="대문자 한 글자"') ? "한 번" : "꺼짐");
    assert.equal(state(), "꺼짐");
    await tap(kb, "대문자"); assert.equal(state(), "한 번");
    assert.ok(kb.element.innerHTML.includes(">A<"), "한 번 상태는 글자 키가 대문자");
    await tap(kb, "a"); await tap(kb, "b");
    assert.equal(input.value, "Ab"); assert.equal(state(), "꺼짐");
    assert.ok(kb.element.innerHTML.includes(">a<"), "꺼지면 소문자");
    await tap(kb, "대문자"); await tap(kb, "대문자 한 글자"); assert.equal(state(), "고정");
    await tap(kb, "c"); await tap(kb, "d"); assert.equal(input.value, "AbCD"); assert.equal(state(), "고정");
    assert.ok(kb.element.innerHTML.includes('fill="currentColor"'), "고정은 채운 화살표");
    await tap(kb, "대문자 고정"); assert.equal(state(), "꺼짐");
    await tap(kb, "대문자"); await sleep(260); await tap(kb, "대문자 한 글자"); assert.equal(state(), "꺼짐");
});
test("처음 열자마자 영문 판으로 바꿔 ⇧ 두 번 → 고정 · ⇧ 한 번 → 한 글자 뒤 꺼짐", async () => {
    const state = (kb) => (kb.element.innerHTML.includes('aria-label="대문자 고정"') ? "고정" : kb.element.innerHTML.includes('aria-label="대문자 한 글자"') ? "한 번" : "꺼짐");
    {
        const input = new Input();
        const kb = createCheonjiinKeyboard({ input });
        await tap(kb, "영문으로");
        await tap(kb, "대문자"); await sleep(150); await tap(kb, "대문자 한 글자");
        assert.equal(state(kb), "고정");
        await tap(kb, "a"); await tap(kb, "b"); assert.equal(input.value, "AB"); assert.equal(state(kb), "고정");
    }
    {
        const input = new Input();
        const kb = createCheonjiinKeyboard({ input });
        await tap(kb, "영문으로");
        await tap(kb, "대문자"); assert.equal(state(kb), "한 번");
        await tap(kb, "a"); await tap(kb, "b"); assert.equal(input.value, "Ab"); assert.equal(state(kb), "꺼짐");
    }
});
test("⇧ 는 pointerdown 에서 바뀐다 — click 이 빠져도 두 번이면 고정, 뒤따르는 click 으로 두 번 세지 않음, 키보드 click(detail 0)은 받음", async () => {
    const kb = createCheonjiinKeyboard({ input: new Input(), mode: "en" });
    const state = () => (kb.element.innerHTML.includes('aria-label="대문자 고정"') ? "고정" : kb.element.innerHTML.includes('aria-label="대문자 한 글자"') ? "한 번" : "꺼짐");
    const fire = (name, t, extra = {}) => kb.element.dispatchEvent(Object.assign(new Ev(t), { target: find(kb, name), ...extra }));
    fire("대문자", "pointerdown", { button: 0 }); assert.equal(state(), "한 번");
    fire("대문자 한 글자", "click", { detail: 1 }); assert.equal(state(), "한 번", "뒤따르는 click 은 세지 않는다");
    fire("대문자 한 글자", "pointerdown", { button: 0 }); assert.equal(state(), "고정", "click 없이 두 번 닿으면 고정");
    fire("대문자 고정", "click", { detail: 0 }); assert.equal(state(), "꺼짐", "키보드 click 은 누름");
});
test("한글 [!#1] → 숫자 판 · [가] 로 한글 판 — 숫자를 치고 돌아와 한글이 이어진다", async () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input });
    await tap(kb, "숫자"); assert.equal(kb.mode, "num");
    assert.ok(kb.element.innerHTML.includes(">#+=<"), "숫자 판의 기호 키는 [#+=]");
    await tap(kb, "1"); await tap(kb, "9");
    await tap(kb, "한글로"); assert.equal(kb.mode, "ko");
    await tap(kb, "ㅇ ㅁ"); await tap(kb, "ㅣ");
    assert.equal(input.value, "19이");
});
test("천지인 기호 판 — 숫자 판 [#+=] 로 들어감 · 세 쪽 넘김(3/3 다음 1/3) · [가] 로 돌아가기 · [123] 숫자 판", async () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input });
    await tap(kb, "숫자"); await tap(kb, "기호");
    assert.equal(kb.mode, "ksym");
    assert.equal((kb.element.innerHTML.match(/class="cjk-row"/g) || []).length, 4);
    assert.ok(kb.element.innerHTML.includes(">1/3<"));
    await tap(kb, "다음 쪽 (1/3)"); assert.ok(kb.element.innerHTML.includes(">2/3<")); assert.ok(kb.element.innerHTML.includes(">♤<"));
    await tap(kb, "다음 쪽 (2/3)"); assert.ok(kb.element.innerHTML.includes(">3/3<")); assert.ok(kb.element.innerHTML.includes(">※<"));
    await tap(kb, "다음 쪽 (3/3)"); assert.ok(kb.element.innerHTML.includes(">1/3<"));
    await tap(kb, "숫자"); assert.equal(kb.mode, "num");
    await tap(kb, "한글로"); assert.equal(kb.mode, "ko");
    await tap(kb, "숫자"); await tap(kb, "기호"); assert.ok(kb.element.innerHTML.includes(">1/3<"), "다시 들어오면 첫 쪽");
});
test("영문 기호 판 — 두 쪽 넘김 · [ABC] 로 영문 판", async () => {
    const kb = createCheonjiinKeyboard({ input: new Input(), mode: "en" });
    await tap(kb, "기호"); assert.equal(kb.mode, "sym");
    await tap(kb, "다음 쪽 (1/2)"); assert.ok(kb.element.innerHTML.includes(">2/2<")); assert.ok(kb.element.innerHTML.includes(">₩<"));
    await tap(kb, "다음 쪽 (2/2)"); assert.ok(kb.element.innerHTML.includes(">1/2<"));
    await tap(kb, "영문으로"); assert.equal(kb.mode, "en");
});
test("기호를 치면 조합이 끊긴다 — 각 + . + ㅣ → 각.ㅣ(받침이 넘어가지 않음)", async () => {
    const input = new Input();
    const kb = createCheonjiinKeyboard({ input });
    for (const k of ["ㄱ ㅋ", "ㅣ", "ㆍ"]) await tap(kb, k);
    await tap(kb, "ㄱ ㅋ");
    assert.equal(input.value, "각");
    await tap(kb, "숫자"); await tap(kb, "기호"); await tap(kb, "."); await tap(kb, "한글로"); await tap(kb, "ㅣ");
    assert.equal(input.value, "각.ㅣ");
});
