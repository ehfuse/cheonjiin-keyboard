import type { CSSProperties, ReactElement, RefObject } from "react";
import type { KeyboardMode } from "./index";

export interface CheonjiinKeyboardProps {
    /** 글자를 넣을 칸의 ref */
    inputRef: RefObject<HTMLInputElement | null>;
    onEnter?: (value: string) => void;
    onChange?: (value: string) => void;
    maxLength?: number;
    longPressMs?: number;
    cycleMs?: number;
    shiftLockMs?: number;
    setInputMode?: boolean;
    enterLabel?: string;
    ariaLabel?: string;
    mode?: KeyboardMode;
    /** 자리 div(display:contents)에 붙는다 */
    className?: string;
    style?: CSSProperties;
    /** 글자 키 → --cjk-key-font-size (숫자는 px) */
    fontSize?: number | string;
    /** 한글 자모 키 → --cjk-ko-font-size */
    koFontSize?: number | string;
    /** 기능 키 글자 → --cjk-fn-font-size */
    fnFontSize?: number | string;
    /** ⌫ ↵ ␣ ⇧ 아이콘 → --cjk-icon-size */
    iconSize?: number | string;
    /** 작은 숫자 · 기호 → --cjk-hint-font-size */
    hintFontSize?: number | string;
}
export function CheonjiinKeyboard(props: CheonjiinKeyboardProps): ReactElement;
