# 🏠 우리 집 · 일상 3D — 말문클릭 · 영고 전용 (리얼 라이프 3D 시리즈 2탄)

> 하나로 이어진 따뜻한 3D 우리 집 **6개 공간**에서 **양방향 미션 24개**를 깨고 **생활 스티커 도감**을 모으는 초1 · 70대 안심 실전 생활 한국어·영어 시뮬레이션. **100% 무료(0원) · 설치 없이 브라우저에서 바로!**

- 🌐 라이브: **https://henry88587113-tech.github.io/my-home-3d/**
- 🏠 PLAY ON 3D 허브: https://henry88587113-tech.github.io/playon-3d/#/ (헤더 `🏠 홈` 버튼 → 허브)
- 🎒 스티커 도감: `#/stickers` · ⚙️ 전용 관리자(선생님): `#/admin` · 🎨 2D 집 평면도: `#/play?mode=2d`

## ✨ 이게 좋아요

| 구성 | 내용 |
|---|---|
| 🏠 6개 공간 (하나의 열린 3D 우리 집) | 🛋️ 거실 · 🍳 주방 · 🛏️ 침실 · 🚿 욕실 · 🧺 세탁실/베란다 · 🚪 현관 — 소파·TV·냉장고·식탁·침대·세면대·세탁기·신발장까지 절차적 저폴리곤 3D (외부 모델·사진 0) |
| 🎯 양방향 미션 24개 (중복 0%) | 단일 12 + 2단계 11 + 3단계 1 · 완료한 미션은 다시 나오지 않음 · 24/24 완주 시 축하 팝업 + `[🔄 다시 도전하기]` |
| 👂 모드 A · 듣고 실행 | `[🔊 AI 안내 듣기 (0.75배속)]` → 바닥 빛나는 노란 화살표 + 목표 앞 `[👆 클릭하세요]` → 방 행동 선택 팝업 → 스티커! |
| 🎤 모드 B · 말로 시키기 | 무공백 한·영 명령 (`주방가서물마셔`, `turn off the light`, `wash hands in bathroom`, `왼쪽으로 가`, `멈춰`) → 아바타가 실제로 걸어가 실행 + 스티커! |
| 🛟 초1 · 70대 안심 3단계 | 0.75배속 AI 듣기 → 마이크 따라 말하기 → **2번 실패 시 큰 그림 칩 3개 구제** (혼냄·감점 0!) |
| 🇰🇷🇺🇸 한/영 1버튼 전환 | `[🇰🇷 한국어 말문클릭 | 🇺🇸 English 영고]` — 미션 문장·AI 발음·마이크 언어·스티커 문장이 통째로 전환 |
| 🌐 UI 7개국어 | `🌐 한국어 ▾` 드롭다운 (KO·EN·JA·ZH·VI·ID·ES) — 학습 언어와 분리 |
| 🎒 스티커 도감 `#/stickers` | 6개 공간별 수집 현황 + 모은 생활 스티커 카드 + 한/영 문장 `🔊 다시 듣기` |
| ⚙️ 전용 관리자 `#/admin` | `🧪 샘플 데이터 포함` ↔ `✅ 실제 기록만` · 학습자/미션 24개/공간 6개/최근 기록 · **엑셀 `.xlsx` 7시트 다운로드** (로컬 SheetJS) |
| ⌨️ PC 연속 자판 | `WASD`·방향키를 꾹 누르면 부드럽게 연속 이동 (`e.code` 사용 → 한글 IME 상태에서도 OK) + 좌하단 패드 |
| 🎨 2D 집 평면도 안전 우회 | WebGL을 못 여는 기기·브라우저는 2D 평면도(`#/play?mode=2d`)로 자동 안내 · 미션·스티커·기록 똑같이 저장 |
| 📲 PWA | `📲 앱 설치` 버튼(Android Chrome·iOS Safari·PC Chrome/Edge 자동 안내) · `sw.js` network-first |
| 🛡️ 오류 수집 | `error-reporter.js` (`site=myhome3d`) — 사이트 오류를 통합 관제탑으로 |

## 💸 비용 구조 — 100% 0원

- **서버 없음**: 모든 학습 기록·스티커는 기기 `localStorage` (`mh3d_v1`)에 저장
- **음성 0원**: Web Speech API (TTS 읽기 · SpeechRecognition 말하기) — 유료 API 키 없음
- **3D 0원**: Three.js r160 로컬 번들 (`js/vendor/three.module.min.js`), 외부 CDN 없음
- **엑셀 0원**: SheetJS 로컬 번들 (`js/vendor/xlsx.full.min.js`)
- **호스팅 0원**: GitHub Pages (`main / root`)

## 📁 폴더 구조

```
index.html              진입점 (모듈 app.js · xlsx defer · error-reporter)
manifest.webmanifest    PWA 매니페스트 (theme #c9653a)
sw.js                   서비스 워커 (network-first, VERSION myhome3d-v1-2026-12-20-mh1)
assets/                 icon-192.png · icon-512.png · hero-home.jpg
css/style.css           따뜻한 집 테마 + 모바일 3D 80%+ 황금 레이아웃 + 2D 평면도
js/app.js               라우터 (#/, #/play, #/play?mode=2d, #/stickers, #/admin) + window.__mh
js/data/home.js         HOUSE·SPAWN·ROOMS(6)·ACTIONS(44)·MISSIONS(24)·pickMission·buildSticker
js/data/commands.js     무공백 한·영 명령 파서(parseCommand) · suggestCommandForStep · quickCommands
js/data/i18n-dict.js    7개국어 UI 사전 (232키)
js/screens/home.js      랜딩(6공간·24미션·안심3단계·기능)
js/screens/play.js      3D/2D 플레이 화면 (모드 A/B · 팝업 · 스티커 카드 · 완주 · 구조 칩)
js/screens/stickers.js  🎒 스티커 도감
js/screens/admin.js     ⚙️ 전용 관리자
js/screens/common.js    헤더(🌐 드롭다운 · 🏠 홈) · 사용법 모달 · 푸터
js/three/house3d.js     절차적 3D 우리 집 (6공간 가구 · 창문 · 햇빛 · 카메라 · 충돌 · 목표 링)
js/three/engine.js      렌더러/스테이지 · js/three/avatar.js 3D 친구
js/core/*               i18n · ui · tts · voice · sfx · pwa · store · excel · webgl-fallback · error-reporter
tests/qa_my_home_3d.py  Playwright 자동 QA (local | live)
docs/PLAY-GUIDE.md      선생님·학부모용 사용 가이드 (24개 미션 목록 포함)
docs/QA-REPORT.md       QA 결과 리포트
```

## 🧪 QA (로컬 + 라이브)

```bash
python3 tests/qa_my_home_3d.py local      # 로컬 HTTP 서버 + 1280 · 390
python3 tests/qa_my_home_3d.py live       # 라이브 GitHub Pages
python3 tests/qa_my_home_3d.py local d1   # 스테이지별: d1 | d2 | mobile | fallback
```
스크린샷·엑셀 샘플·리포트: `/workspace/downloads/qa-my-home-3d/`

## 🔐 데이터·프라이버시

- 로그인 없음 · 광고 없음 · 외부 전송 없음 (오류 신고는 통합 관제탑 `error-reporter.js`만)
- 저장 키: `mh3d_v1` (학습 기록·스티커) / `mh3d_learning_lang_v1` / `mh3d_slow_v1`
- 관리자 `🗑️ 전체 기록 초기화`로 언제든 기기 기록 삭제 가능 (스티커는 직접 모은 기록이므로 초기화에 포함)
