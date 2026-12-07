import { createElement, useEffect, useRef } from "react";
import { createCheonjiinKeyboard } from "./keyboard.js";

/**
 * React 감싸개 — 바닐라 키보드를 div 하나에 붙인다. 콜백 · 글자는 마지막 값을 쓰고(다시 만들지 않음),
 * 키 시간 · 판 이름 같은 설정이 바뀌거나 input 이 바뀌면 다시 만든다.
 */
export function CheonjiinKeyboard({ inputRef, onEnter, onChange, maxLength, longPressMs, cycleMs, setInputMode = true, enterLabel, ariaLabel, mode, className, style }) {
    const box = useRef(null);
    const kb = useRef(null);
    const cb = useRef({ onEnter, onChange });
    cb.current = { onEnter, onChange };
    useEffect(() => {
        const input = inputRef?.current;
        if (!input || !box.current) return;
        const k = createCheonjiinKeyboard({
            input,
            container: box.current,
            maxLength,
            longPressMs,
            cycleMs,
            setInputMode,
            enterLabel,
            ariaLabel,
            mode,
            onEnter: (v) => cb.current.onEnter?.(v),
            onChange: (v) => cb.current.onChange?.(v),
        });
        kb.current = k;
        return () => {
            k.destroy();
            kb.current = null;
        };
    }, [inputRef, maxLength, longPressMs, cycleMs, setInputMode, enterLabel, ariaLabel, mode]);
    // 바깥 div 는 자리만 잡는다(display:contents) — 판 모양 · 크기는 .cjk-keyboard 가 정한다
    return createElement("div", { ref: box, className, style: { display: "contents", ...style } });
}
