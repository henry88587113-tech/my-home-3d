# 🏠 우리 집 · 일상 3D — QA 결과 리포트

- 일시: 2026-12-20 (Asia/Seoul)
- 라이브: https://henry88587113-tech.github.io/my-home-3d/ (GitHub Pages · `main / (root)` · 저장소 `henry88587113-tech/my-home-3d` 공개)
- 자동 QA: `tests/qa_my_home_3d.py` (Playwright · Chromium headless · 스테이지 `d1` `d2` `mobile` `fallback` · `local | live`)
- 산출물: `/workspace/downloads/qa-my-home-3d/` (스크린샷 32장 · `qa_report_{local,live}_{d1,d2,mobile,fallback}.json` · `qa_report_{local,live}.json` · `qa_report_summary.json` · 엑셀 샘플 `우리집3D_학습기록_*.xlsx`)

## 한눈에

| 구분 | 결과 |
|---|---|
| **로컬 QA** (127.0.0.1) | **80 / 80 PASS** — desktop 55 · mobile 22 · webgl-off 3 |
| **라이브 QA** (GitHub Pages) | **80 / 80 PASS** — desktop 55 · mobile 22 · webgl-off 3 |
| 합계 | **160 / 160 PASS · FAIL 0** |
| 콘솔 오류 · 404 · pageerror | 데스크톱 · 모바일 · WebGL 우회 모두 **0** |

## 스테이지별 요약 (로컬 · 라이브 동일)

### d1 — 데스크톱 1280×720 (26/26)
- 홈: CTA 3개(`#cta-play` · `#cta-stickers` · `#cta-2d`) · `🏠 홈 → playon-3d/#/` 링크 · UI 7개국어 드롭다운(ko·en·ja·zh·vi·id·es) · 가로 넘침 0px
- 미션 데이터 감사: **24개 = 단일 12 + 2단계 11 + 3단계 1**, 무작위 24뽑기 5회 모두 중복 0%
- `[🏠 우리 집으로 출발]` → 3D 진입 · 첫 미션 배정 · 캔버스 렌더 정상 · 상단 1줄 `📍 주방 앞으로 가세요 →` · 데스크톱 왼쪽 미션 패널 · 6개 공간
- PC 자판 연속 이동: `KeyD` 0.65초 → 2.23칸 이동(anim=walk) · 떼면 정지 · `ArrowUp` 이동
- 목표 앞 `[👆 클릭하세요]` → 방 행동 팝업 → 빈 선택 힌트(팝업 유지) → 다른 행동 선택 오답 힌트(감점 0) → 정답 → 스티커 카드(한/영 문장 · TTS 자동 읽기 · `#ST-0001`)
- **24개 미션 완주**: 미션 ID 24 unique(중복 0%) · 단계 37개 → 스티커 37장 · 🏆 축하 팝업 · `[🔄 다시 도전하기]`(미션만 초기화, 도감 37장 보존)
- 콘솔 0 · 404 0 · pageerror 0

### d2 — 데스크톱 모드 B · 2D · 도감 · 관리자 (29/29)
- 모드 B 전환(듣기 도크 숨김·명령 도크 표시) · 알 수 없는 명령 친절 말풍선 · 2번 실패 → 명령 구조 칩 3개 · 구조 칩 → 실제 걸어가 자동 실행 → 스티커
- 무공백 명령 **`주방가서물마셔`** → 아바타 3.5칸 실제 이동 후 자동 실행 → 「물 마시기 / 주방」 스티커
- 방향 명령 `왼쪽으로 가` · `멈춰` · 잘못된 공간 행동 `주방 가서 신발 신어` → "주방에서는 신발 신기를 할 수 없어요! 🚪 현관으로 가 보세요."
- 🇺🇸 English(영고) 전환 → 영어 추천 명령 → 실행 → 영어 문장 스티커("I opened the fridge in the kitchen." 등)
- 모드 A: 2번 실패 → 큰 그림 칩 3개 구제 → 칩 클릭 시 걸어가 `[👆 클릭하세요]` → 팝업 정답 → 스티커 · `[🔊 AI 안내 듣기]` **rate 0.75** · 따라 말하기 인식 성공 → 자동 이동 → 목표 앞
- 2D 집 평면도(`#/play?mode=2d`): 타일 6개 · 목표 1개 글로우 · 타일 클릭 → 도착 → 팝업 → 스티커
- 🎒 스티커 도감: 카드/공간 표시 · `🔊` 한국어(`ko-KR`) · `🔊` 영어(`en-US`)
- ⚙️ 관리자: `🧪 샘플 데이터` 기본 표시(demo 행 26) ↔ `✅ 실제 기록만`(demo 0) · **엑셀 `.xlsx` 다운로드**(약 58KB · 7시트: 요약·학습자별·미션별·공간별·스티커도감·학습기록·날짜별, `xl/workbook.xml` 시트 7개·`sheet1.xml` 무결성)
- PWA: `manifest.webmanifest` 연결 · 서비스 워커 등록 · `theme-color #c9653a`
- 콘솔 0 · 404 0 · pageerror 0

### mobile — 390×844 (22/22)
- 홈 가로 넘침 0px
- **3D 오픈 비율 753px / 844px = 89.2%** (모드 B에서도 89.2%, 기준 80%+)
- 상단바 47px(≤52) · 하단 슬림바 44px(≤48) · 7개국어 드롭다운 접근 · 미션 정보 패널 기본 접힘
- 상단 1줄 내비 배지 · HUD · 미션 카드 겹침 0
- 좌하단 패드 110px(≤130, 화면 안) · 우하단 퀵 칩 화면 안 · 가로 넘침 0px
- `[👆 클릭하세요]` 162×58px · font 19px · 패드/퀵칩과 안 겹침
- 방 행동 팝업 370×653 화면 안(넘침 0) → 정답 → 스티커 카드 362×395 화면 안(주 버튼 접근 가능)
- 모드 B 도크 전환 · 입력줄 283px · 퀵칩/패드와 겹침 0 · 무공백 명령 → 이동 → 스티커
- `▲ 미션 정보` 패널 펼침(높이 356px, 화면 안) → 접힘
- 모바일 2D 평면도: 가로 넘침 0 · 타일 6개
- 콘솔 0 · 404 0 · pageerror 0

### fallback — WebGL 차단 (3/3)
- `webgl/webgl2/experimental-webgl` 모두 null → `.webgl-fallback` 안전 화면 표시 · `#webgl-2d-btn` 존재
- 버튼 클릭 → `#/play?mode=2d` 정상 동작(타일 6개) · pageerror 0

## 검증 범위와 남은 확인

- 헤드리스 Chromium(SwiftShader)에서 **TTS는 호출 파라미터**(`window.__mhLastTts`의 text·lang·rate)로, **음성 인식은 텍스트 주입**(`__mhPlay.speak` / `__mhPlay.micCmd`)으로 로직을 검증했습니다. 실제 마이크 권한·발음 인식 품질은 실기기(폰)에서 1회 확인이 필요합니다. 마이크 미지원·거부 시에도 자판 입력과 그림 칩 경로는 정상 동작합니다.
- GitHub 저장소 생성·Pages 설정은 API 권한(403) 대신 브라우저 GitHub 웹에서 처리했습니다(공개 · `main` · `/ (root)`).
- 라이브 QA 스크린샷 1장(`07_sticker_alldone_desktop.png`, 완주 직전 카드)은 헤드리스 스크린샷 타임아웃으로 저장되지 않았고, 완주 팝업은 `08_complete_desktop.png`에 남아 있습니다.
