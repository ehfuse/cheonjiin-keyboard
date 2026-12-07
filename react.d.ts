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
    setInputMode?: boolean;
    enterLabel?: string;
    ariaLabel?: string;
    mode?: KeyboardMode;
    /** 자리 div(display:contents)에 붙는다 */
    className?: string;
    style?: CSSProperties;
}
export function CheonjiinKeyboard(props: CheonjiinKeyboardProps): ReactElement;
