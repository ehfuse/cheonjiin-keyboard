/** 천지인 자음 키 — 연타로 바뀐다(ㄱ→ㅋ→ㄲ, ㄴ→ㄹ, ㄷ→ㅌ→ㄸ, ㅂ→ㅍ→ㅃ, ㅅ→ㅎ→ㅆ, ㅈ→ㅊ→ㅉ, ㅇ→ㅁ) */
export type CjKey = "ㄱㅋ" | "ㄴㄹ" | "ㄷㅌ" | "ㅂㅍ" | "ㅅㅎ" | "ㅈㅊ" | "ㅇㅁ";
/** 모음 획 */
export type Stroke = "ㅣ" | "ㆍ" | "ㅡ";
/** 조합 상태(바꾸지 말고 함수가 돌려준 새 값을 쓴다) */
export interface CjState {
    readonly units: ReadonlyArray<unknown>;
    readonly open: boolean;
    readonly last: number;
}
/** 같은 키 연타 판정 시간(ms, 기본 1000) */
export const CYCLE_MS: number;
/** 길게 누르기 판정 시간(ms, 기본 400) */
export const LONG_PRESS_MS: number;
/** ⇧ 두 번 눌러 고정되는 시간(ms, 기본 500 — 두 번 닿은 사이) */
export const SHIFT_LOCK_MS: number;
export const CJ_KEYS: readonly CjKey[];

export function cjEmpty(): CjState;
export function cjConsonant(s: CjState, key: CjKey, now: number, cycleMs?: number): CjState;
export function cjVowel(s: CjState, v: Stroke, now: number): CjState;
/** 연타 중이면 끊기만, 아니면 빈칸 */
export function cjSpace(s: CjState, now: number): CjState;
/** 조합하지 않는 글자 하나(숫자 · 영문 · 기호) */
export function cjRaw(s: CjState, ch: string, now: number): CjState;
/** 연타로 도는 글자 키(예: ".,?!") */
export function cjCycle(s: CjState, chars: string, now: number, cycleMs?: number): CjState;
/** 마지막 입력 단위 하나를 지운다. 지울 것이 없으면 null */
export function cjBack(s: CjState): CjState | null;
/** 상태 → 화면 글자 */
export function cjText(s: CjState): string;
/** 자모 줄 → 음절 */
export function composeJamo(jamo: string[]): string;

/** ko 천지인 · en 영문 QWERTY · sym 영문 쪽 기호(두 쪽) · ksym 천지인 쪽 기호(세 쪽) · num 천지인 숫자 */
export type KeyboardMode = "ko" | "en" | "sym" | "ksym" | "num";
export interface KeyboardOptions {
    /** 글자를 넣을 칸 */
    input: HTMLInputElement;
    /** 키보드를 붙일 곳(없으면 element 를 직접 붙인다) */
    container?: Element | null;
    /** ↵ 를 눌렀을 때(칸 글자) */
    onEnter?: (value: string) => void;
    /** 키로 칸 글자가 바뀔 때마다 */
    onChange?: (value: string) => void;
    /** 최대 글자 수(없으면 input.maxLength) */
    maxLength?: number;
    /** 길게 누르기(ms, 기본 400) */
    longPressMs?: number;
    /** 같은 키 연타(ms, 기본 1000) */
    cycleMs?: number;
    /** ⇧ 두 번 눌러 고정(ms, 기본 500) */
    shiftLockMs?: number;
    /** 칸에 inputmode="none" 을 줄지(기본 true — 시스템 키보드가 안 올라온다, destroy 때 되돌림) */
    setInputMode?: boolean;
    /** ↵ 키 읽기 이름(기본 "입력") */
    enterLabel?: string;
    /** 판 읽기 이름(기본 "화면 키보드") */
    ariaLabel?: string;
    /** 처음 판(기본 "ko") */
    mode?: KeyboardMode;
    /** 판에 더할 클래스 */
    className?: string;
    /** 글자 키(영문 · 숫자 · 기호) 글자 크기 → --cjk-key-font-size (숫자는 px) */
    keyFontSize?: number | string;
    /** 한글 자모 키 글자 크기 → --cjk-ko-font-size */
    koFontSize?: number | string;
    /** 기능 키 글자(.,?! · @ · !#1 · 한/영 · ABC) 크기 → --cjk-fn-font-size */
    fnFontSize?: number | string;
    /** ⌫ ↵ ␣ ⇧ 아이콘 폭 → --cjk-icon-size */
    iconSize?: number | string;
    /** 오른쪽 위 작은 숫자 · 기호 → --cjk-hint-font-size */
    hintFontSize?: number | string;
}
export interface CheonjiinKeyboard {
    readonly element: HTMLDivElement;
    readonly mode: KeyboardMode;
    setMode(mode: KeyboardMode): void;
    /** 조합 중인 상태를 버린다(칸 글자는 그대로) */
    reset(): void;
    /** 떼어 낸다(inputmode 되돌림) */
    destroy(): void;
}
export function createCheonjiinKeyboard(options: KeyboardOptions): CheonjiinKeyboard;
/** 크기 옵션을 판(.cjk-keyboard)의 CSS 변수로 적는다 */
export function applySizeVars(el: HTMLElement, sizes: Pick<KeyboardOptions, "keyFontSize" | "koFontSize" | "fnFontSize" | "iconSize" | "hintFontSize">): void;
