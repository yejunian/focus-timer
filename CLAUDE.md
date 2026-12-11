# CLAUDE.md

이 저장소에서 작업하는 LLM 에이전트가 새 세션에서도 알고 있어야 할 내용이다.
코드를 통해서 알기 어려운 내용 위주로 이 파일에 기록한다.
코드나 결정 사항이 바뀌면 이 파일도 함께 고친다. 작업 중에는 그 작업의 명세를 길게 적어 두어도 되지만, 작업을 끝낼 때는 장황하지 않고 명료하게 다듬는다. 코드를 읽으면 알 수 있는 세부 사항은 빼고 결정과 그 이유를 남긴다.

## 프로젝트 개요

- 집중 세션과 휴식 세션으로 이루어진 집중 타이머 웹 앱. 설정한 시간이 지나도 자동으로 넘어가지 않고, 진행 시간을 위로 세며 초과 여부를 보여 준다.
- 용어: "세션"은 집중과 휴식 한 쌍(`SessionPlan`)이고, 실제로 진행한 집중이나 휴식 하나는 `SessionRecord`, 끝나서 이력에 남긴 것은 `HistoryEntry`다.
- `main`에 푸시하면 GitHub Pages로 배포한다(`.github/workflows/deploy.yml`).
- 다크 모드 고정. 라이트 모드는 아직 구현하지 않는다.
- 모바일, 태블릿, 데스크톱, 높이가 낮은 가로 화면에 모두 대응한다.
- UI 문구, 코드 주석, 커밋 메시지는 한국어로 쓴다.

현재 상태 (2026-12-11): 타이머(여러 세션 계획, 집중 마무리 창, 그만두기)와 "지난 기록" 페이지(`/history`, 일간·4주 보기, 기록 편집·삭제, 내보내기·가져오기)까지 `main`에 머지했고, GitHub Pages 배포 워크플로를 추가했다.

**데이터 호환성**: IndexedDB, JSON 내보내기·가져오기 등의 저장 구조는 가능한 한 마이그레이션을 피하도록 설계하고, 꼭 필요하면 "저장"의 규칙대로 데이터베이스 버전(JSON 파일은 `transfer.ts`의 `EXPORT_VERSION`)을 올린다.

## 명령어

작업을 마치면 `pnpm check`, `pnpm lint`, `pnpm build`가 모두 통과해야 한다. 테스트 러너는 없다 ("검증 방법" 참고).

## 기술 스택과 주의할 점

예전 지식과 다른 최신 버전이 많다. 확신이 없으면 `node_modules`의 타입 정의를 직접 확인한다.

- **SvelteKit 3**: 설정은 `svelte.config.js`가 아니라 `vite.config.ts`의 `sveltekit({...})` 옵션에 있다. `$app/environment`는 `$app/env`로 바뀌었다.
- **Svelte 5**: runes 모드 강제. 쓰기 가능한 `$derived`와 함수 바인딩(`bind:value={() => get, (v) => set}`)을 쓴다.
- **경로 별칭**: `$lib` 대신 `package.json` `imports`의 `#lib`를 쓰고, `#lib/timer/model.js`처럼 `.js` 확장자로 import한다 (`.svelte.ts`는 `.svelte.js`).
- **Tailwind CSS 4**: 설정 파일 없이 `src/routes/layout.css`에서 테마를 정의한다.
- **shadcn-svelte, bits-ui 2**: 아이콘은 `@lucide/svelte/icons/<이름>`으로 하나씩 import한다.
- **pnpm 12**: `pnpm exec` 등을 실행할 때 lockfile에 맞춰 `node_modules`를 자동으로 고치므로, 예전 커밋에서 pnpm 명령을 실행했다면 돌아온 뒤 `pnpm install`을 실행한다.

## 저장

- 모든 데이터를 IndexedDB에 둔다. localStorage는 쓰지 않는다.
- 스키마와 값의 모양을 바꾸는 규칙은 `database.ts`, `history.ts`, `transfer.ts`의 머리 주석을 따른다. 그 밖에, 버전을 올리지 않은 배포에서는 옛 탭과 새 탭이 같은 데이터를 쓰므로 값의 모양은 양쪽이 모두 읽을 수 있게 바꾼다.
- `parseHistoryEntry`를 `history.ts`에 두면 storage → model → history 순환 import가 생기므로 `storage.ts`에 둔다.

## 지난 기록

- **자동 갱신하지 않는다**(사용자 지시). 날짜 이동, 4주 칸 클릭, 날짜 구분 시각 변경 같은 조작이 있을 때만 "오늘"을 다시 계산하고 이력을 다시 읽는다.
- 하루 집중도는 진행 시간으로, 주간 집중도는 하루 집중 시간으로 가중 평균한다(사용자와 합의).

## 확정된 동작 (사용자와 합의한 명세)

문구, 표시 형식, 배치는 코드를 따른다. 아래는 코드만으로는 의도인지 알기 어려운 합의 사항이다.

**타이머**

- 계획은 저장되며 완료하거나 그만둬도 남는다. 시작할 때 복사하므로, 휴식 중에 "다음 세션"을 고친 내용은 계획에 반영하지 않는다.
- 일시정지는 집중에만 있다. 남은 세션을 건너뛰는 기능은 없다.
- "휴식 시작"은 마무리 창(집중도 필수, 한 일 선택)을 연다. 창이 열린 동안에도 집중은 흐르고, 저장한 때에 집중을 끝내 바로 휴식을 시작한다.
- "그만두기"는 확인을 받은 뒤 진행 중인 세션을 기록하지 않고 대기로 돌아간다.
- 같은 브라우저의 탭끼리 상태를 동기화한다.

**기록 화면**

- 보기 상태는 URL에 넣지 않는다. 진행 중인 세션은 끝나야 나타난다. 집중·휴식 화면에는 기록 버튼이 없다.
- 편집에서는 집중도, 목표, 결과만 고치거나 이력을 통째로 지울 수 있다. 진행 시간에 관한 필드(시각, 일시정지, 설정한 시간)는 고치지 않는다. 삭제는 저장할 때 반영한다.
- 가져올 때 id가 같으면 `updatedAt`이 더 나중인 쪽을, 같으면 저장된 쪽을 남긴다. 삭제한 세션의 흔적은 남기지 않으므로, 삭제하기 전에 내보낸 파일을 다시 가져오면 그 세션이 되살아난다.

**UI 초점**: 처음 열 때는 건드리지 않는다. 화면이 바뀌면 그 화면의 주요 버튼에 주고, 초점을 받던 요소가 사라지면 가장 가까운 대체 요소로 옮긴다.

## 렌더링과 빌드

- 링크는 `$app/paths`의 `resolve("/history")`로 만들어 base 경로를 붙인다.
- 웹 폰트는 프로덕션 빌드에서만 불러온다(`hooks.server.ts`).
- `app.html`은 링크에 마우스를 올리면 코드만 미리 받는다(`data-sveltekit-preload-code`). 데이터까지 미리 읽으면 그 순간의 IndexedDB로 load가 실행되고 SvelteKit이 그 결과를 계속 들고 있어서, 클릭할 때 오래된 `FocusTimer`나 이력이 쓰인다.

## 스타일 규칙

- 여백과 테두리 선이 겹겹이 쌓이지 않도록 Card 컴포넌트는 가능한 한 쓰지 않는다.
- 세션 색상은 `layout.css`의 토큰으로 `bg-session-focus`처럼 쓰고, 높이가 낮은 화면은 `short:` 변형으로 세로 공간을 줄인다.
- 한국어 문장에는 `break-keep`, 숫자에는 `tabular-nums`를 쓴다.
- Progress 막대 색은 부모에서 `*:data-[slot=progress-indicator]:bg-...`로 바꾼다.
- 표는 `<table>` 대신 flexbox와 ARIA 표 역할로 그린다(사용자 지시). 화면 크기에 따라 한 행을 여러 줄로 나누기 쉽다. 줄을 나누는 묶음은 `role="none"`으로 두고 넓은 화면에서 `sm:contents`로 푼다.

## 코딩 규칙

- 서식은 Prettier 설정(`prettier.config.js`)을 따른다.
- 파일 이름은 kebab-case. 앱 컴포넌트는 `src/lib/components/<기능>/`, 로직은 `src/lib/<기능>/`에 둔다.
- `src/lib/components/ui/`는 shadcn-svelte CLI가 생성한 그대로 두고 수정하지 않는다(prettier 대상에서도 제외). 모양은 사용하는 쪽에서 조합과 `class`로 맞춘다.
- 화면 컴포넌트에는 `timer`(기록 페이지는 `viewer`) 객체를 prop으로 넘기고, 컴포넌트는 그 메서드를 호출한다.
- 목표와 한 일(결과) 입력값은 받은 그대로 둔다. 바로 trim하거나 자르면 한글 IME 조합이 깨진다. 목표는 그 집중을 시작할 때, 한 일(결과)은 이력을 만들 때 trim한다.
- bits-ui 대화상자는 열린 채로 컴포넌트째 없애지 않는다 (닫는 애니메이션과 초점 복원이 끊기고 화면 잠금이 남을 수 있다). `open`만 false로 바꾼다. 닫은 뒤에 페이지를 옮겨야 하면 `onOpenChangeComplete`에서 옮긴다.
- bits-ui 2의 `AlertDialog.Action`은 창을 닫지 않는다. 화면이 바뀌어 사라지는 경우가 아니면 `onclick`에서 `open`을 false로 바꾼다.
- 접근성
  - 타이머에는 `role="timer"`, 진행 바에는 한국어 `aria-valuetext`, 상태 문구에는 `aria-live`를 쓴다. 상태를 색으로만 구분하지 않는다.
  - 아이콘 버튼에는 `aria-label`을 붙인다. 같은 글자의 버튼이 여럿이면 보이는 글자를 포함한 `aria-label`로 구분한다 (예: "맨 앞에 세션 추가").
  - 범위 끝에 닿은 -/+ 버튼처럼 잠시 누를 수 없는 버튼은 `disabled` 대신 `aria-disabled`로 표시해 초점을 유지한다.
  - 필수 입력란의 라벨에는 빨간 `*`(`aria-hidden`)를 붙이고, 입력란에는 `required`를 둔다.

## shadcn-svelte CLI

- `pnpm exec shadcn-svelte add <컴포넌트> -y`로 추가하고 포매팅하지 않는다. 레지스트리 원본과 바로 비교할 수 있게 `ui/`는 CLI가 만든 그대로(탭 들여쓰기) 두고 Prettier에서 제외했다 (`.prettierignore`).
- 이미 있는 파일과 겹치면 CLI가 대화형으로 멈춘다. `-o`로 덮어쓴 뒤 `git diff`로 기존 파일이 바뀌지 않았는지 확인한다.
- 작업과 관계없는 의존성 버전이 함께 올라가면 `package.json`, `pnpm-lock.yaml`을 되돌리고 `pnpm install`을 실행한다.
- dialog의 닫기(X) 버튼은 영어 "Close" 라벨이므로 `showCloseButton={false}`로 끄고 "취소" 버튼을 직접 둔다.
- 선택 상자는 `native-select`가 아닌 `select`를 쓴다(사용자 지시).

## Git 규칙

- 커밋 메시지는 `.gitmessage.txt` 템플릿을 따른다. 글자 수 제한을 셀 때 한글 1글자와 이모지 1개는 영문·숫자 2글자로 센다.
- 커밋은 성격별로 나눈다 (예: 의존성 추가, 설정 변경, 기능별 변경).
- 기능 작업은 `feature/<이름>` 브랜치에서 하고 `main`에 merge commit으로 합친다.
- 커밋과 푸시는 사용자가 요청할 때만 한다. 히스토리를 다시 쓰기 전에는 원격에 푸시되었는지 확인한다.

## 알려진 문제

- `pnpm preview`로는 화면이 뜨지 않는다 (base 경로가 build에만 적용됨). 빌드 결과는 `build/`를 `/focus-timer/` 아래에서 서빙하는 정적 서버로 확인한다.
- 콘솔의 `/favicon.ico` 404는 SSR을 꺼서 favicon `<link>`가 늦게 붙기 때문이며 동작에는 영향이 없다.

## 검증 방법

저장소에는 테스트 도구가 없어서 저장소 밖 임시 폴더에서 검증한다. 저장소에 테스트 도구를 추가하려면 먼저 사용자에게 묻는다.

- **로직**: `src/lib/timer/*.ts`, `src/lib/history/*.ts`(`.svelte.ts` 제외)를 같은 구조로 임시 폴더에 복사하고 import 확장자를 `.ts`로 바꾼다. `package.json`에는 `"type": "module"`과 `"imports": { "#lib/*": "./src/lib/*" }`를 둔다. `TZ=Asia/Seoul node --test`처럼 시간대를 정해 실행한다.
- **저장**: `fake-indexeddb/auto`로 `database.ts`, `storage.ts`를 시험한다. 열린 BroadcastChannel 때문에 `node --test --test-force-exit <파일>`로 실행한다.
- **화면**: `playwright-core`로 로컬 Chrome(`channel: "chrome"`)을 띄운다. 시간 초과는 `page.clock`으로 만들되 가짜 시계도 조금씩 흐르므로 오차를 둔다. 여러 탭은 같은 `context`의 페이지 두 개로, 동기화가 늦은 탭은 `addInitScript`로 `window.BroadcastChannel`을 없애 흉내 낸다. 여러 화면 크기에서 스크린샷을 찍는다.
  - 기록 화면은 `timezoneId`와 `context.clock.setFixedTime`으로 오늘을 고정하고, `page.evaluate`로 IndexedDB에 이력을 넣는다. 표의 글자에는 sr-only 문구가 섞이므로, 복제본에서 `.sr-only`를 지운 뒤 보이는 글자를 비교한다. 열이 흔들리지 않는지는 기간을 옮기기 전후의 칸 위치를 비교해 확인한다.
