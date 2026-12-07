import { test } from "node:test";
import assert from "node:assert/strict";

// DOM 없이 돌리는 가벼운 흉내 — 키보드 그리기 · 길게 누르기 · 대문자 · inputmode 를 본다
class Ev { constructor(type, init = {}) { this.type = type; this.bubbles = !!init.bubbles; this.defaultPrevented = false; } preventDefault() { this.defaultPrevented = true; } }
globalThis.Event = Ev;
class El {
    constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.listeners = {}; this.className = ""; this._html = ""; this.dataset = {}; this.parent = null; }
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
    await tap(kb, "대문자"); await tap(kb, "대문자"); await tap(kb, "A"); await tap(kb, "B");
    assert.equal(input.value, "KiAB");
    await tap(kb, "대문자 고정 풀기"); await tap(kb, "q", 60);
    assert.equal(input.value, "KiAB+");
});
test("기호 판 · ↵ 는 onEnter · 바깥에서 칸을 비우면 새로 시작", async () => {
    const input = new Input();
    let entered = null;
    const kb = createCheonjiinKeyboard({ input, onEnter: (v) => (entered = v) });
    await tap(kb, "기호"); await tap(kb, "#"); await tap(kb, "7");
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
    await tap(kb, "기호"); for (const k of ["1", "2", "3"]) await tap(kb, k);
    assert.equal(input.value, "12");
});
