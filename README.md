# @ehfuse/cheonjiin-keyboard

천지인 한글 화면 키보드입니다. 태블릿이나 키오스크처럼 시스템 키보드가 화면 절반을 가리는 곳에서, 입력 칸 옆에 붙여 쓰는 작은 키보드 판입니다.

- **천지인 조합 엔진** — 초성 · 중성 · 종성, 겹받침, 이중모음, 받침이 다음 글자로 넘어가기, 자음 연타, 지우기는 마지막 입력 단위씩
- **세 판** — 한글(천지인 4×4) · 영문 QWERTY · 기호. 모양은 삼성 키보드와 비슷합니다
- **길게 누르기** — 키 오른쪽 위 작은 숫자 · 기호가 들어갑니다(기본 400ms)
- **시스템 키보드 막기** — 칸에 `inputmode="none"` 을 줍니다(readonly 가 아니라 커서 · 블루투스 키보드는 그대로)
- 프레임워크 없는 핵심 + React 감싸개(`@ehfuse/cheonjiin-keyboard/react`)

## 설치

```bash
npm install @ehfuse/cheonjiin-keyboard
```

## 바닐라 사용 예

```html
<input id="name" maxlength="20" placeholder="이름" />
<div id="kb"></div>
```

```js
import { createCheonjiinKeyboard } from "@ehfuse/cheonjiin-keyboard";
import "@ehfuse/cheonjiin-keyboard/style.css";

const input = document.getElementById("name");
const kb = createCheonjiinKeyboard({
    input,
    container: document.getElementById("kb"),
    onEnter: (value) => console.log("입력 끝:", value),
    onChange: (value) => console.log("지금 글자:", value),
});
input.focus();

// 떼어 낼 때(inputmode 를 되돌립니다)
// kb.destroy();
```

## React 사용 예

```tsx
import { useRef } from "react";
import { CheonjiinKeyboard } from "@ehfuse/cheonjiin-keyboard/react";
import "@ehfuse/cheonjiin-keyboard/style.css";

export function NameForm() {
    const inputRef = useRef<HTMLInputElement>(null);
    return (
        <form id="nameForm" onSubmit={(e) => { e.preventDefault(); /* ... */ }}>
            <input ref={inputRef} name="name" maxLength={20} autoFocus />
            <CheonjiinKeyboard
                inputRef={inputRef}
                enterLabel="저장"
                onEnter={() => (document.getElementById("nameForm") as HTMLFormElement).requestSubmit()}
            />
        </form>
    );
}
```

`react` 는 선택 peerDependency 입니다. 바닐라만 쓰면 필요 없습니다.

## 옵션

| 옵션 | 형 | 기본 | 설명 |
|---|---|---|---|
| `input` | `HTMLInputElement` | (필수) | 글자를 넣을 칸. React 는 `inputRef` |
| `container` | `Element` | — | 키보드를 붙일 곳. 없으면 돌려준 `element` 를 직접 붙입니다 |
| `onEnter` | `(value) => void` | — | ↵ 키 |
| `onChange` | `(value) => void` | — | 키로 칸 글자가 바뀔 때마다 |
| `maxLength` | `number` | `input.maxLength` | 최대 글자 수 |
| `longPressMs` | `number` | `400` | 길게 누르기 판정 시간 |
| `cycleMs` | `number` | `1000` | 같은 키 연타 판정 시간 |
| `setInputMode` | `boolean` | `true` | 칸에 `inputmode="none"` 을 줄지 |
| `enterLabel` | `string` | `"입력"` | ↵ 키 읽기 이름(화면 읽기 프로그램) |
| `ariaLabel` | `string` | `"화면 키보드"` | 판 읽기 이름 |
| `mode` | `"ko" \| "en" \| "sym"` | `"ko"` | 처음 판 |
| `className` | `string` | — | 판에 더할 클래스 |

돌려주는 값: `element`(판 div) · `mode` · `setMode(mode)` · `reset()`(조합 중인 상태만 버림) · `destroy()`.

키보드 밖에서 칸 글자가 바뀌면(블루투스 키보드로 치거나 칸을 비움) 다음 키부터 새로 조합합니다.

### 조합 엔진만 쓰기

```js
import { cjEmpty, cjConsonant, cjVowel, cjText } from "@ehfuse/cheonjiin-keyboard";

let s = cjEmpty();
s = cjConsonant(s, "ㄱㅋ", Date.now());
s = cjVowel(s, "ㅣ", Date.now());
cjText(s); // "기"
```

`cjSpace` · `cjRaw`(조합하지 않는 글자) · `cjCycle`(연타로 도는 글자 키) · `cjBack`(지울 것이 없으면 `null`) 도 있습니다.

## 판 배치

| 판 | 배치 |
|---|---|
| 한글 | `ㅣ¹ ㆍ² ㅡ³ ⌫` / `ㄱㅋ⁴ ㄴㄹ⁵ ㄷㅌ⁶ ↵` / `ㅂㅍ⁷ ㅅㅎ⁸ ㅈㅊ⁹ .,?!` / `!#1 한/영 ㅇㅁ⁰ ␣ @` |
| 영문 | `1~0` / `qwertyuiop` / `asdfghjkl` / `⇧ zxcvbnm ⌫` / `!#1 한/영 @ ␣ . ↵` |
| 기호 | `1~0` / `+×÷=/_<>[]` / `!@#$%^&*()` / `-'":;,? ⌫` / `한글(또는 ABC) 한/영 @ ␣ . ↵` |

- 영문 글자 키의 작은 기호(`+×÷=/_<>[]` · `!@#$%^&*()` · `-'":;,?`)는 길게 누르면 들어갑니다.
- ⇧ 는 한 번 누르면 다음 한 글자만 대문자, 두 번 누르면 고정, 세 번 누르면 끕니다.

## 연타 규칙

| 키 | 연타 | 모음 획 | 결과 |
|---|---|---|---|
| ㄱㅋ | ㄱ → ㅋ → ㄲ | ㅣ ㆍ | ㅏ |
| ㄴㄹ | ㄴ → ㄹ | ㆍ ㅣ | ㅓ |
| ㄷㅌ | ㄷ → ㅌ → ㄸ | ㆍ ㅡ | ㅗ |
| ㅂㅍ | ㅂ → ㅍ → ㅃ | ㅡ ㆍ | ㅜ |
| ㅅㅎ | ㅅ → ㅎ → ㅆ | ㅣ ㆍ ㆍ / ㆍ ㆍ ㅣ | ㅑ / ㅕ |
| ㅈㅊ | ㅈ → ㅊ → ㅉ | ㆍ ㆍ ㅡ / ㅡ ㆍ ㆍ | ㅛ / ㅠ |
| ㅇㅁ | ㅇ → ㅁ | ㅡ ㅣ | ㅢ |
| .,?! | . → , → ? → ! | ㅏ ㅣ / ㅓ ㅣ | ㅐ / ㅔ |
| | | ㅗ ㅣ / ㅗ ㅏ / ㅘ ㅣ | ㅚ / ㅘ / ㅙ |
| | | ㅜ ㅣ / ㅠ ㅣ / ㅝ ㅣ | ㅟ / ㅝ / ㅞ |

- 같은 키를 `cycleMs`(1초) 안에 다시 누르면 다음 글자로 바뀝니다. 더 늦게 누르면 새 글자입니다.
- 같은 키로 다음 글자를 치려면 잠시 쉬거나 ␣ 로 끊습니다. 연타 중의 ␣ 는 끊기만 하고, 그 밖에는 빈칸을 넣습니다.
- ⌫ 는 마지막 입력 단위 하나를 지웁니다(자음 하나 · 모음 획 하나 · 글자 하나). 예: `ㅒ` 에서 ⌫ → `ㅑ`.

## CSS 변수

`.cjk-keyboard` 에 덮어써서 바꿉니다.

| 변수 | 기본 | 설명 |
|---|---|---|
| `--cjk-width` | `420px` | 판 폭(세 판 모두 같음 — 키 폭만 바뀜) |
| `--cjk-pad` / `--cjk-gap` | `8px` / `6px` | 판 안쪽 여백 / 키 사이 |
| `--cjk-radius` / `--cjk-key-radius` | `20px` / `8px` | 판 / 키 모서리 |
| `--cjk-key-min-h` | `44px` | 키 최소 높이(판을 늘이면 줄마다 같은 높이로 나눔) |
| `--cjk-bg` | `#e9ecef` | 판 바탕 |
| `--cjk-key-bg` / `--cjk-fn-bg` | `#fff` / `#d5dade` | 글자 키 / 기능 키 바탕 |
| `--cjk-press-bg` | `#c5cfc9` | 누를 때 |
| `--cjk-on-bg` / `--cjk-on-ink` | `#0e3b2c` / `#fff` | ⇧ 켬 |
| `--cjk-ink` / `--cjk-sub-ink` | `#14201b` / `#55625c` | 글자 / 작은 숫자 · 기호 |
| `--cjk-font-size` / `--cjk-ko-font-size` / `--cjk-fn-font-size` / `--cjk-sub-font-size` | `17px` / `26px` / `15px` / `11px` | 글자 크기 |
| `--cjk-shadow` / `--cjk-key-shadow` | | 판 / 키 그림자 |

판 높이를 입력 창과 맞추려면 판을 늘이면 됩니다. 예: 창과 판을 한 flex 줄에 두고 `.cjk-keyboard { align-self: stretch; }`.

## 시험

```bash
npm test
```

## 라이선스

MIT
