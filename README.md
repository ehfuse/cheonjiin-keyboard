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
| `shiftLockMs` | `number` | `500` | ⇧ 두 번 눌러 고정되는 시간(두 번 닿은 사이 — ⇧ 는 손이 닿는 순간 바뀐다) |
| `setInputMode` | `boolean` | `true` | 칸에 `inputmode="none"` 을 줄지 |
| `enterLabel` | `string` | `"입력"` | ↵ 키 읽기 이름(화면 읽기 프로그램) |
| `ariaLabel` | `string` | `"화면 키보드"` | 판 읽기 이름 |
| `mode` | `"ko" \| "en" \| "sym"` | `"ko"` | 처음 판 |
| `className` | `string` | — | 판에 더할 클래스 |
| `keyFontSize` · `koFontSize` · `fnFontSize` · `iconSize` · `hintFontSize` | `number \| string` | — | 크기 — 아래 CSS 변수로 들어갑니다(숫자는 px). React 는 `fontSize` · `koFontSize` · `fnFontSize` · `iconSize` · `hintFontSize` |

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

한글(천지인)에서 [!#1] 을 누르면 **천지인 숫자 판**, 숫자 판의 [#+=] 를 누르면 **천지인 기호 판**(세 쪽), 기호 판의 [123] 은 다시 숫자 판입니다(휴대폰 키보드와 같은 흐름). 영문에서 [!#1] 을 누르면 **영문 기호 판**(두 쪽 — 영문 판은 맨 윗줄이 숫자)으로 갑니다. 기호 키는 흰 바탕, 기능 키는 회색 바탕입니다.

| 판 (`mode`) | 배치 |
|---|---|
| 한글 `ko` | `ㅣ¹ ㆍ² ㅡ³ ⌫` / `ㄱㅋ⁴ ㄴㄹ⁵ ㄷㅌ⁶ ↵` / `ㅂㅍ⁷ ㅅㅎ⁸ ㅈㅊ⁹ .,?!` / `[!#1│한/영] ㅇㅁ⁰ ␣ @` |
| 천지인 기호 `ksym` 1/3 | `! ? . , ( ) ⌫` / `@ : ; / - ♡ ↵` / `* _ % ~ ^ # .,?!` / `123 가 [1/3] [␣] @` |
| 천지인 기호 `ksym` 2/3 | `+ × ÷ = " ' ⌫` / `& ♤ ☆ ♧ \ ₩ ↵` / `< > { } [ ] .,?!` / `123 가 [2/3] [␣] @` |
| 천지인 기호 `ksym` 3/3 | `` ` | $ € £ ¥ ⌫`` / `° ○ ● □ ■ ◇ ↵` / `※ 《 》 ¤ ¡ ¿ .,?!` / `123 가 [3/3] [␣] @` |
| 천지인 숫자 `num` | `1 2 3 ⌫` / `4 5 6 ↵` / `7 8 9 .,?!` / `[#+=│가] 0 ␣ @` |
| 영문 `en` | `1~0` / `qwertyuiop` / `asdfghjkl` / `⇧ zxcvbnm ⌫` / `!#1 한/영 @ ␣ . ↵` |
| 영문 기호 `sym` 1/2 | `1~0` / `+×÷=/_<>[]` / `!@#$%^&*()` / `[1/2] -'":;,? ⌫` / `ABC 한/영 @ ␣ . ↵` |
| 영문 기호 `sym` 2/2 | `1~0` / `` `~\|{}€£¥₩`` / `°•○●□■♤♡◇♧` / `[2/2] ☆▪¤《》¡¿ ⌫` / `ABC 한/영 @ ␣ . ↵` |

- 천지인 기호 판은 7열 × 4줄입니다. 맨 아랫줄 [123] · [가] · [@] 는 회색 한 칸, [N/3] 은 흰 두 칸(누르면 다음 쪽, 3/3 다음은 1/3), [␣] 는 흰 두 칸입니다.
- [가] 는 한글 판, [123] 은 숫자 판, [ABC] 는 영문 판으로 갑니다. 숫자 · 천지인 기호 판의 돌아가기 키는 들어오기 전 글자 판을 따릅니다(한글이면 [가], 영문 판에서 `mode: "num"` 등으로 왔으면 [ABC]). 기호 판에 다시 들어오면 첫 쪽부터입니다.
- 맨 아랫줄의 판 바꾸기 키([!#1] · [ABC])와 [한/영] 은 같은 폭이고, 띄어쓰기가 남는 폭을 가집니다. 한글 · 숫자 판만 [!#1]/[#+=] 와 [한/영]/[가] 가 한 칸을 반씩 나눕니다.
- 기호 · 숫자를 치면 한글 조합이 끊깁니다(예: `각` 뒤에 `.` 그리고 `ㅣ` → `각.ㅣ`).
- ♤ ♡ ◇ ♧ ☆ 같은 모양 기호는 글꼴에 따라 모양이 조금 다를 수 있습니다.
- 영문 글자 키의 작은 기호(`+×÷=/_<>[]` · `!@#$%^&*()` · `-'":;,?`)는 길게 누르면 들어갑니다.
- ⇧ 는 세 상태입니다(삼성과 같음).

  | 상태 | 들어가는 법 | 표시 |
  |---|---|---|
  | 꺼짐 | — | 테두리 화살표, 키 글자 색 |
  | 한 번 | 한 번 누름 — 대문자 한 글자를 치면 저절로 꺼짐 | 테두리 화살표, 강조 색(`--cjk-accent`) |
  | 고정 | 500ms(`shiftLockMs`) 안에 두 번 누름 — 계속 대문자 | 채운 화살표, 강조 색 |

  한 번 상태에서 늦게 다시 누르거나 고정 상태에서 누르면 꺼집니다. 글자 키 표시도 대문자 · 소문자로 바뀝니다.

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
| `--cjk-accent` | `#0e3b2c` | 강조 색 — ⇧ 한 번 · 고정 화살표, 키보드 포커스 테두리 |
| `--cjk-ink` / `--cjk-hint-ink` | `#14201b` / `#55625c` | 글자 / 작은 숫자 · 기호 |
| `--cjk-key-font-size` | `22px` | 글자 키(영문 · 숫자 · 기호) |
| `--cjk-ko-font-size` | `26px` | 한글 자모 키 |
| `--cjk-fn-font-size` | `19px` | 기능 키 글자(.,?! · @ · !#1 · 한/영 · ABC). 한 칸을 반씩 쓰는 키는 0.8 배 |
| `--cjk-icon-size` | `36px` | ⌫ ↵ ␣ ⇧ 아이콘 폭(높이는 비율대로) |
| `--cjk-hint-font-size` | `12px` | 오른쪽 위 작은 숫자 · 기호 |
| `--cjk-shadow` / `--cjk-key-shadow` | | 판 / 키 그림자 |

판 높이를 입력 창과 맞추려면 판을 늘이면 됩니다. 예: 창과 판을 한 flex 줄에 두고 `.cjk-keyboard { align-self: stretch; }`.

## 시험

```bash
npm test
```

## 라이선스

MIT
