#!/usr/bin/env python3
# 🏠 우리 집 · 일상 3D — 자동 QA (데스크톱 1280 · 모바일 390 · 2D 평면도 우회 · WebGL 차단 우회 · 라이브)
# 사용: python3 tests/qa_my_home_3d.py [local|live]
import os, sys, json, time, threading, functools, re, zipfile
os.environ["LD_LIBRARY_PATH"] = "/workspace/.cache/chromelibs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/usr/lib/x86_64-linux-gnu"
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

CHROME = "/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
DIR = "/workspace/my-home-3d"
OUT = "/workspace/downloads/qa-my-home-3d"
os.makedirs(OUT, exist_ok=True)
MODE = sys.argv[1] if len(sys.argv) > 1 else "local"
ONLY = sys.argv[2] if len(sys.argv) > 2 else ""
LIVE = "https://henry88587113-tech.github.io/my-home-3d/"

if MODE == "live":
    BASE = LIVE
else:
    class Quiet(SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.0"
        def log_message(self, *a): pass
    class Srv(HTTPServer):
        allow_reuse_address = True
    srv = Srv(("127.0.0.1", 0), functools.partial(Quiet, directory=DIR))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f"http://127.0.0.1:{srv.server_address[1]}/"

RESULTS = []
def chk(tag, name, cond, detail=""):
    RESULTS.append({"tag": tag, "name": name, "ok": bool(cond), "detail": str(detail)[:600]})
    print(("PASS " if cond else "FAIL ") + f"[{tag}] {name}" + ((" | " + str(detail)[:260]) if detail != "" else ""), flush=True)

def launch(pw):
    last = None
    for k in range(6):
        try:
            return pw.chromium.launch(executable_path=CHROME, headless=True, args=[
                "--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        except Exception as e:
            last = e; time.sleep(3)
    raise last

def newpage(b, **kw):
    ctx = b.new_context(**kw)
    pg = ctx.new_page()
    logs = {"console": [], "pageerror": [], "http": []}
    def on_console(m):
        if m.type == "error":
            logs["console"].append(m.text[:300])
    pg.on("console", on_console)
    pg.on("pageerror", lambda e: logs["pageerror"].append(str(e)[:300]))
    pg.on("response", lambda r: logs["http"].append(f"{r.status} {r.url}") if r.status >= 400 else None)
    return ctx, pg, logs

def shot(pg, name):
    try:
        pg.screenshot(path=os.path.join(OUT, name), timeout=15000)
    except Exception as e:
        print("shot fail", name, e)

def state(pg): return pg.evaluate("window.__mhPlay ? window.__mhPlay.state() : null")
def mission(pg): return pg.evaluate("window.__mhPlay ? window.__mhPlay.mission() : null")

def overflow(pg):
    return pg.evaluate("""() => {
      const de = document.documentElement;
      const bad = [];
      document.querySelectorAll('body *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') return;
        if (r.right > window.innerWidth + 1.5 && el.offsetParent !== null && !el.closest('.quick-chips') && !el.closest('.topnav')) {
          if (getComputedStyle(el).overflowX === 'auto' || el.closest('[style*="overflow"]')) return;
          bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.right));
        }
      });
      return { docW: de.scrollWidth, innerW: window.innerWidth, bodyW: document.body.scrollWidth, bad: bad.slice(0, 6) };
    }""")

def goto_play(pg, hash_="#/play", wait=3200):
    base = pg.url.split("#")[0]
    if pg.url == base + hash_:
        pg.reload(wait_until="load")
    else:
        pg.goto(base + hash_, wait_until="load")
    pg.wait_for_timeout(wait)

def pick_action(pg, action_id, mobile=False):
    sel = f'#pg-shop [data-action-pick="{action_id}"]'
    if mobile:
        pg.locator(sel).tap(); pg.wait_for_timeout(70)
        pg.locator("#pg-shop [data-shop-cta]").tap(); pg.wait_for_timeout(320)
    else:
        pg.click(sel); pg.wait_for_timeout(90)
        pg.click("#pg-shop [data-shop-cta]"); pg.wait_for_timeout(260)

def receipt_primary(pg):
    pg.click("#pg-receipt [data-rc]:not([data-rc='close'])")
    pg.wait_for_timeout(240)

def wait_for(pg, js_cond, timeout=15000, step=150):
    t0 = time.time()
    while time.time() - t0 < timeout / 1000:
        if pg.evaluate(js_cond):
            return True
        pg.wait_for_timeout(step)
    return False

# =====================================================================
def run_desktop_part1(b):
    tag = "desktop"
    ctx, pg, logs = newpage(b, viewport={"width": 1280, "height": 720}, locale="ko-KR", accept_downloads=True)
    pg.goto(BASE + "#/", wait_until="load")
    pg.wait_for_timeout(1200)
    shot(pg, "01_home_desktop.png")
    chk(tag, "홈: 제목/CTA 존재", pg.locator("#cta-play").count() == 1 and pg.locator("#cta-stickers").count() == 1 and pg.locator("#cta-2d").count() == 1)
    hub = pg.get_attribute("#hub-home-link", "href")
    chk(tag, "홈: 🏠 홈 → playon-3d/#/ 링크", hub == "https://henry88587113-tech.github.io/playon-3d/#/", hub)
    opts = pg.evaluate("Array.from(document.querySelectorAll('#lang-select option')).map(o=>o.value)")
    chk(tag, "UI 7개국어 드롭다운", opts == ["ko", "en", "ja", "zh", "vi", "id", "es"], opts)
    ov = overflow(pg)
    chk(tag, "홈: 가로 넘침 0px", ov["docW"] <= ov["innerW"] and not ov["bad"], ov)
    # 미션 데이터 감사 (24개 · 단일 12 / 2단계 11 / 3단계 1 · 무작위 24뽑기 중복 0)
    audit = pg.evaluate("""() => {
      const M = window.__mh.MISSIONS; const lv = {1:0,2:0,3:0}; M.forEach(m=>lv[m.level]++);
      const a = window.__mh.auditMissionOrder(); let dupOk = true;
      for (let k=0;k<5;k++){ const r = window.__mh.auditMissionOrder(); if (!r.ok || new Set(r.order).size !== 24) dupOk = false; }
      const ids = M.map(m=>m.id); return { n: M.length, lv, uniq: new Set(ids).size, audit: a.ok, dupOk };
    }""")
    chk(tag, "미션 24개 (단일 12 + 2단계 11 + 3단계 1) · 중복 0% 감사", audit["n"] == 24 and audit["lv"] == {"1": 12, "2": 11, "3": 1} and audit["uniq"] == 24 and audit["audit"] and audit["dupOk"], audit)

    # 홈 → play 버튼 클릭으로 이동
    pg.click("#cta-play")
    ok = wait_for(pg, "!!window.__mhPlay && window.__mhPlay.state().phase === 'go'", 18000)
    pg.wait_for_timeout(1500)
    shot(pg, "02_play_desktop.png")
    st = state(pg)
    chk(tag, "플레이: 3D 진입 & 첫 미션 배정", ok and st and st["phase"] == "go" and st["missionId"], st)
    chk(tag, "플레이: 캔버스 렌더 크기", pg.evaluate("(()=>{const c=document.querySelector('#house-canvas'); return c && c.width>500 && c.height>300})()"))
    nav = pg.inner_text("#pg-nav-text")
    chk(tag, "상단 1줄 📍 내비 배지 문구", "앞으로" in nav, nav)
    chk(tag, "데스크톱: 왼쪽 미션 패널 표시", pg.evaluate("(()=>{const p=document.querySelector('#pg-panel'); const r=p.getBoundingClientRect(); return r.width>260 && r.height>150 && !p.classList.contains('m-collapsed')})()"))
    rooms = pg.evaluate("window.__mh.ROOMS.length")
    chk(tag, "우리 집 6개 공간 데이터", rooms == 6, rooms)

    # ---- PC 자판 연속 이동 (e.code) ----
    p0 = pg.evaluate("window.__mhPlay.avatar()")
    pg.keyboard.down("KeyD")
    pg.wait_for_timeout(650)
    st_walk = pg.evaluate("window.__mhPlay.avatar()")
    pg.keyboard.up("KeyD")
    pg.wait_for_timeout(250)
    p1 = pg.evaluate("window.__mhPlay.avatar()")
    moved = abs(p1["x"] - p0["x"]) + abs(p1["z"] - p0["z"])
    chk(tag, "PC 자판 연속 이동 (KeyD 0.65초)", moved > 1.2 and st_walk["anim"] == "walk", f"moved={moved:.2f} anim={st_walk['anim']} {p0}->{p1}")
    p2 = pg.evaluate("window.__mhPlay.avatar()")
    pg.wait_for_timeout(400)
    p3 = pg.evaluate("window.__mhPlay.avatar()")
    chk(tag, "키를 떼면 이동 정지", abs(p3["x"] - p2["x"]) + abs(p3["z"] - p2["z"]) < 0.05, f"{p2}->{p3}")
    pg.keyboard.down("ArrowUp"); pg.wait_for_timeout(450); pg.keyboard.up("ArrowUp"); pg.wait_for_timeout(150)
    p4 = pg.evaluate("window.__mhPlay.avatar()")
    chk(tag, "PC 방향키(↑) 이동", abs(p4["x"] - p3["x"]) + abs(p4["z"] - p3["z"]) > 0.8, f"{p3}->{p4}")

    # ---- 모드 A: 목표 앞 [👆 클릭하세요] → 팝업 → 오답 힌트 → 정답 → 스티커 ----
    ms = mission(pg); step = ms["steps"][st["stepIndex"]]
    fp = pg.evaluate("(rid)=>window.__mhPlay.frontOf(rid)", step["room"])
    pg.evaluate("([x,z])=>window.__mhPlay.teleport(x+0.25, z+0.25)", [fp["x"], fp["z"]])
    pg.wait_for_timeout(400)
    st = state(pg)
    chk(tag, "목표 앞 도착 → [👆 클릭하세요] 표시", st["phase"] == "door" and st["nearCta"], st["phase"])
    shot(pg, "03_nearcta_desktop.png")
    pg.click("#pg-nearcta")
    pg.wait_for_timeout(400)
    st = state(pg)
    chk(tag, "[👆 클릭] → 방 행동 팝업 열림", st["popupOpen"] and st["phase"] == "popup")
    shot(pg, "04_popup_desktop.png")
    # 빈 채로 CTA → 부드러운 힌트, 팝업 유지
    pg.click("#pg-shop [data-shop-cta]")
    pg.wait_for_timeout(220)
    hint = pg.inner_text("#shop-hint")
    st2 = state(pg)
    chk(tag, "빈 선택 → 혼냄 없는 힌트 & 팝업 유지", len(hint.strip()) > 0 and st2["popupOpen"] and st2["bagCount"] == st["bagCount"], hint)
    shot(pg, "05_popup_hint_desktop.png")
    # 다른 행동(오답) → 부드러운 힌트
    other = pg.evaluate("(rid)=>{ const r = window.__mh.ROOMS.find(x=>x.id===rid); const st=window.__mhPlay.mission().steps[window.__mhPlay.state().stepIndex]; return r.actions.find(id=>id!==st.action); }", step["room"])
    pg.click(f'#pg-shop [data-action-pick="{other}"]'); pg.wait_for_timeout(120)
    pg.click("#pg-shop [data-shop-cta]"); pg.wait_for_timeout(220)
    hint2 = pg.inner_text("#shop-hint")
    st2b = state(pg)
    chk(tag, "다른 행동 선택 → 오답 힌트 & 팝업 유지(감점 0)", len(hint2.strip()) > 0 and st2b["popupOpen"] and st2b["bagCount"] == st["bagCount"], hint2)
    solve_steps = 0
    # 정답 선택 → 스티커 카드
    pg.click(f'#pg-shop [data-action-pick="{step["action"]}"]'); pg.wait_for_timeout(120)
    pg.click("#pg-shop [data-shop-cta]"); pg.wait_for_timeout(320)
    st = state(pg)
    chk(tag, "정답 선택 → 스티커 카드", st["receiptOpen"] and st["bagCount"] == 1, st)
    shot(pg, "06_sticker_desktop.png")
    tts = pg.evaluate("window.__mhLastTts")
    chk(tag, "스티커 문장 자동 읽기(TTS)", tts and len(tts.get("text", "")) > 3, tts)
    rc_ko = pg.inner_text("#pg-receipt .rc-sentence.main b")
    rc_en = pg.inner_text("#pg-receipt .rc-sentence:not(.main) b")
    chk(tag, "스티커 한/영 문장 표시", len(rc_ko) > 3 and len(rc_en) > 3, f"{rc_ko} / {rc_en}")
    first_mission_id = ms["id"]

    # ---- 24개 미션 완주 (0% 중복 감사) ----
    order = [ms["id"]]
    dup = False
    for guard in range(90):
        st = state(pg)
        if st["completeOpen"]: break
        if st["receiptOpen"]:
            if pg.locator("#pg-receipt [data-rc='complete']").count() > 0:
                shot(pg, "07_sticker_alldone_desktop.png")
                pg.click("#pg-receipt [data-rc='complete']")
                pg.wait_for_timeout(500)
                break
            receipt_primary(pg)
            pg.wait_for_timeout(160)
            continue
        ms = mission(pg)
        if not ms:
            break
        if ms["id"] not in order:
            order.append(ms["id"])
        if len(order) > 24: break
        step = ms["steps"][st["stepIndex"]]
        fp = pg.evaluate("(rid)=>window.__mhPlay.frontOf(rid)", step["room"])
        pg.evaluate("([x,z])=>window.__mhPlay.teleport(x+0.25, z+0.25)", [fp["x"], fp["z"]])
        pg.wait_for_timeout(170)
        if state(pg)["phase"] != "door":
            pg.wait_for_timeout(260)
        pg.click("#pg-nearcta", timeout=5000)
        pg.wait_for_timeout(170)
        pick_action(pg, step["action"])
        solve_steps += 1
        st = state(pg)
        if not st["receiptOpen"]:
            chk(tag, "미션 진행 실패", False, f"{ms['id']} step {st['stepIndex']} phase {st['phase']}"); break
    st = state(pg)
    shot(pg, "08_complete_desktop.png")
    chk(tag, "24개 미션 완주 & 미션 ID 중복 0%", len(order) == 24 and len(set(order)) == 24, f"n={len(order)} unique={len(set(order))} steps={solve_steps}")
    chk(tag, "완주 축하 팝업 표시", st["completeOpen"] and pg.locator(".cp-modal").count() > 0)
    chk(tag, "완주: 스티커 도감 37장(모든 단계) 수집", st["bagCount"] >= 37, st["bagCount"])
    chk(tag, "완주: 축하 팝업에 [🔄 다시 도전하기]", pg.locator(".cp-modal [data-cp='retry']").count() == 1)
    # ---- 다시 도전하기 ----
    pg.click(".cp-modal [data-cp='retry']")
    pg.wait_for_timeout(700)
    st = state(pg)
    chk(tag, "[🔄 다시 도전하기] → 미션 초기화 + 도감 보존", st["doneCount"] == 0 and st["bagCount"] >= 37 and st["phase"] == "go" and st["round"] == 1 and not st["completeOpen"], f"done={st['doneCount']} bag={st['bagCount']} phase={st['phase']} round={st['round']} completeOpen={st['completeOpen']} mission={st['missionId']}")
    pg.evaluate("window.__mh.store.resetAll()")
    chk(tag, "콘솔 오류 0 · 404 0 · pageerror 0 (파트1)", len(logs["console"]) == 0 and len(logs["http"]) == 0 and len(logs["pageerror"]) == 0, {"console": logs["console"][:3], "http": logs["http"][:3], "pageerror": logs["pageerror"][:2]})
    ctx.close()

# =====================================================================
def run_desktop_part2(b):
    tag = "desktop"
    ctx, pg, logs = newpage(b, viewport={"width": 1280, "height": 720}, locale="ko-KR", accept_downloads=True)
    pg.goto(BASE + "#/", wait_until="load"); pg.wait_for_timeout(600)
    pg.click("#cta-play")
    wait_for(pg, "!!window.__mhPlay && window.__mhPlay.state().phase === 'go'", 18000)
    pg.wait_for_timeout(1300)

    # ================= 모드 B: 말로 시키기 =================
    pg.wait_for_timeout(300)
    pg.click(".ps-mode[data-pmode='command']")
    pg.wait_for_timeout(300)
    st = state(pg)
    chk(tag, "모드 B 전환 (🎤 말로 시키기)", st["playMode"] == "command" and pg.evaluate("getComputedStyle(document.querySelector('#pg-dock-cmd')).display !== 'none' && getComputedStyle(document.querySelector('#pg-dock-listen')).display === 'none'"))
    shot(pg, "09_modeB_desktop.png")
    # 잘못된 명령 → 안내 말풍선, 2번 → 구조 칩 3개
    pg.fill("#pg-cmd-input", "가서 뭐해")
    pg.click("#pg-cmd-send")
    pg.wait_for_timeout(250)
    bub = pg.inner_text("#pg-bubble")
    chk(tag, "알 수 없는 명령 → 친절한 말풍선", len(bub.strip()) > 0 and not pg.evaluate("!document.querySelector('#pg-rescue').classList.contains('hidden')"), bub)
    pg.fill("#pg-cmd-input", "가서 뭐해")
    pg.click("#pg-cmd-send")
    pg.wait_for_timeout(300)
    st = state(pg)
    resc = pg.evaluate("!document.querySelector('#pg-rescue').classList.contains('hidden')")
    chips = pg.locator("#pg-rescue .chip").count()
    chk(tag, "모드 B 2번 실패 → 명령 구조 칩 3개", st["rescueOpen"] and resc and chips == 3, f"chips={chips}")
    shot(pg, "10_rescue_cmd_desktop.png")
    pg.click("#pg-rescue .chip")  # 첫 칩(올바른 명령)
    okw = wait_for(pg, "window.__mhPlay.state().popupOpen || window.__mhPlay.state().receiptOpen", 18000)
    pg.wait_for_timeout(300)
    st = state(pg)
    chk(tag, "구조 칩 명령 → 아바타가 실제로 걸어가 실행", okw and (st["popupOpen"] or st["receiptOpen"]), f"phase={st['phase']} popup={st['popupOpen']} receipt={st['receiptOpen']}")
    if st["popupOpen"]:
        ms = mission(pg); step = ms["steps"][st["stepIndex"]]
        shot(pg, "11_modeB_popup_desktop.png")
        pick_action(pg, step["action"])
        st = state(pg)
    chk(tag, "모드 B 미션 명령 → 스티커", st["receiptOpen"], st["phase"])
    shot(pg, "12_modeB_sticker_desktop.png")
    if st["receiptOpen"]:
        receipt_primary(pg)
        pg.wait_for_timeout(250)

    # 데스크톱 무공백 명령 + 실제 걸어가기(아바타 위치 변화) — "주방가서물마셔"
    pg.evaluate("window.__mhPlay.teleport(0.2, 1.4)")
    pg.wait_for_timeout(300)
    a0 = pg.evaluate("window.__mhPlay.avatar()")
    pg.fill("#pg-cmd-input", "주방가서물마셔")
    pg.keyboard.press("Enter")
    okw = wait_for(pg, "window.__mhPlay.state().receiptOpen || window.__mhPlay.state().popupOpen", 16000)
    a1 = pg.evaluate("window.__mhPlay.avatar()")
    st = state(pg)
    walked = abs(a1["x"] - a0["x"]) + abs(a1["z"] - a0["z"])
    chk(tag, "무공백 명령 \"주방가서물마셔\" → 걸어가 자동 실행·스티커", okw and st["receiptOpen"] and walked > 1.5, f"walked={walked:.1f} receipt={st['receiptOpen']}")
    shot(pg, "13_modeB_free_sticker_desktop.png")
    free_label = pg.inner_text("#pg-receipt .stk-ko")
    free_room = pg.inner_text("#pg-receipt .stk-room")
    chk(tag, "자유 명령 스티커(물 마시기·주방)", "물 마시기" in free_label and "주방" in free_room, free_label + " / " + free_room)
    if st["receiptOpen"]:
        receipt_primary(pg); pg.wait_for_timeout(250)
    # 방향 명령 (왼쪽으로 가 / 멈춰)
    a0 = pg.evaluate("window.__mhPlay.avatar()")
    pg.fill("#pg-cmd-input", "왼쪽으로 가"); pg.keyboard.press("Enter")
    pg.wait_for_timeout(1600)
    a1 = pg.evaluate("window.__mhPlay.avatar()")
    chk(tag, "방향 명령 \"왼쪽으로 가\"", abs(a1["x"] - a0["x"]) + abs(a1["z"] - a0["z"]) > 1.0, f"{a0}->{a1}")
    pg.fill("#pg-cmd-input", "멈춰"); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
    # 잘못된 공간의 행동 안내 (주방 가서 신발 신어)
    pg.fill("#pg-cmd-input", "주방 가서 신발 신어"); pg.keyboard.press("Enter"); pg.wait_for_timeout(350)
    bub = pg.inner_text("#pg-bubble")
    chk(tag, "다른 공간의 행동 → 올바른 공간을 부드럽게 안내", "현관" in bub, bub)
    # 영어 모드
    pg.click(".ll-btn[data-learn='en']")
    pg.wait_for_timeout(350)
    st = state(pg)
    sug_en = pg.evaluate("window.__mhPlay.suggest()")
    chk(tag, "🇺🇸 English(영고) 전환 + 영어 명령 제안", st["lang"] == "en" and re.match(r"^[A-Za-z0-9 ,'.\-]+$", sug_en or ""), sug_en)
    shot(pg, "14_modeB_english_desktop.png")
    pg.fill("#pg-cmd-input", sug_en)
    pg.keyboard.press("Enter")
    okw = wait_for(pg, "window.__mhPlay.state().receiptOpen || window.__mhPlay.state().popupOpen", 18000)
    pg.wait_for_timeout(250)
    st = state(pg)
    if st["popupOpen"]:
        ms = mission(pg); step = ms["steps"][st["stepIndex"]]
        pick_action(pg, step["action"]); st = state(pg)
    chk(tag, "영어 명령 실행 → 스티커(영어 문장)", okw and st["receiptOpen"] and re.search(r"[A-Za-z]{3}", pg.inner_text("#pg-receipt .rc-sentence.main b")), pg.inner_text("#pg-receipt .rc-sentence.main b")[:60] if st["receiptOpen"] else st)
    shot(pg, "15_sticker_english_desktop.png")
    if st["receiptOpen"]:
        receipt_primary(pg); pg.wait_for_timeout(220)
    pg.click(".ll-btn[data-learn='ko']")
    pg.wait_for_timeout(250)

    # 모드 A: 따라 말하기 성공/실패 → 구조 칩
    pg.click(".ps-mode[data-pmode='listen']")
    pg.wait_for_timeout(220)
    ms = mission(pg); step = ms["steps"][state(pg)["stepIndex"]]
    pg.evaluate("window.__mhPlay.speak(['오늘 날씨 좋아요'])")
    pg.wait_for_timeout(200)
    pg.evaluate("window.__mhPlay.speak(['오늘 날씨 좋아요'])")
    pg.wait_for_timeout(350)
    st = state(pg)
    resc = pg.evaluate("!document.querySelector('#pg-rescue').classList.contains('hidden')")
    chips = pg.locator("#pg-rescue .chip").count()
    chk(tag, "모드 A 2번 실패 → 큰 그림 칩 3개 구제(혼냄 0)", st["rescueOpen"] and resc and chips == 3, f"chips={chips}")
    shot(pg, "16_rescue_listen_desktop.png")
    pg.click(f'#pg-rescue .chip[data-place="{step["room"]}"]')
    okd = wait_for(pg, "window.__mhPlay.state().phase === 'door' && window.__mhPlay.state().nearCta", 16000)
    st = state(pg)
    chk(tag, "구제 칩 클릭 → 바닥 화살표 따라 걸어가 [👆 클릭하세요]", okd and st["phase"] == "door" and st["nearCta"], st["phase"])
    pg.click("#pg-nearcta"); pg.wait_for_timeout(280)
    pick_action(pg, step["action"]); pg.wait_for_timeout(220)
    st = state(pg)
    chk(tag, "구제 후 팝업 정답 → 스티커", st["receiptOpen"], st["phase"])
    if st["receiptOpen"]:
        receipt_primary(pg); pg.wait_for_timeout(220)
    # 듣기 버튼 → TTS 0.75배속
    if not pg.evaluate("window.__mhPlay.state().slow"):
        pg.evaluate("window.__mhPlay.toggleSlow()"); pg.wait_for_timeout(150)
    pg.click("#pg-listen"); pg.wait_for_timeout(300)
    tts = pg.evaluate("window.__mhLastTts")
    chk(tag, "[🔊 AI 안내 듣기] 0.75배속 TTS", tts and abs(tts.get("rate", 0) - 0.75) < 0.01, tts)
    shot(pg, "17_listen_desktop.png")
    # 따라 말하기 인식 성공 → 자동 이동
    stt = state(pg); ms = mission(pg); step = ms["steps"][stt["stepIndex"]]
    pg.evaluate("(txt)=>window.__mhPlay.speak([txt])", step["room"])
    okd = wait_for(pg, "window.__mhPlay.state().phase === 'door' && window.__mhPlay.state().nearCta", 16000)
    chk(tag, "따라 말하기 인식 성공 → 아바타 자동 이동 → 목표 앞", okd, state(pg)["phase"])

    # ================= 2D 집 평면도 우회 (#/play?mode=2d) =================
    goto_play(pg, "#/play?mode=2d", 2200)
    st = state(pg)
    tiles = pg.evaluate("window.__mhPlay.board().tiles()")
    chk(tag, "2D 집 평면도 우회 진입 · 공간 타일 6개", st and st["use2d"] and len(tiles) == 6 and sum(1 for x in tiles if x["target"]) == 1, f"tiles={len(tiles)}")
    chk(tag, "2D: 공간 타일 (무공백·전체 6) 확인", sorted([x["place"] for x in tiles]) == ["bathroom", "bedroom", "entrance", "kitchen", "laundry", "living"], [x["place"] for x in tiles])
    shot(pg, "18_2d_map_desktop.png")
    ms = mission(pg); step = ms["steps"][st["stepIndex"]]
    pg.click(f'.tile2d[data-place="{step["room"]}"]')
    okd = wait_for(pg, "window.__mhPlay.state().phase === 'door' && window.__mhPlay.state().nearCta", 7000)
    chk(tag, "2D: 타일 클릭 → 목표 앞 도착", okd, state(pg)["phase"])
    pg.click("#pg-nearcta"); pg.wait_for_timeout(320)
    shot(pg, "19_2d_popup_desktop.png")
    pick_action(pg, step["action"]); pg.wait_for_timeout(280)
    st = state(pg)
    chk(tag, "2D: 팝업 정답 → 스티커", st["receiptOpen"], st["phase"])
    shot(pg, "20_2d_sticker_desktop.png")
    if st["receiptOpen"]:
        receipt_primary(pg); pg.wait_for_timeout(220)

    # ================= 🎒 스티커 도감 (#/stickers) =================
    pg.goto(BASE + "#/stickers", wait_until="load"); pg.wait_for_timeout(900)
    shot(pg, "21_stickers_desktop.png")
    bag_n = pg.locator(".sticker-card").count()
    got_n = pg.locator(".bag-place.got").count()
    chk(tag, "🎒 스티커 도감: 수집 카드/공간 표시", bag_n > 0 and got_n >= 1 and pg.locator(".bag-place").count() == 6, f"cards={bag_n} rooms={pg.locator('.bag-place').count()} got={got_n}")
    pg.evaluate("document.querySelector('.sticker-card .rc-say').click()"); pg.wait_for_timeout(280)
    tts = pg.evaluate("window.__mhLastTts")
    chk(tag, "도감: 🔊 다시 듣기(TTS)", tts and len(tts.get("text", "")) > 3, tts)
    pg.evaluate("document.querySelector(\".sticker-card .rc-say[data-say='en']\").click()"); pg.wait_for_timeout(220)
    tts2 = pg.evaluate("window.__mhLastTts")
    chk(tag, "도감: 🇺🇸 영어 문장 다시 듣기", tts2 and str(tts2.get("lang", "")).startswith("en"), tts2)

    # ================= ⚙️ 관리자 (#/admin) =================
    pg.goto(BASE + "#/admin", wait_until="load"); pg.wait_for_timeout(900)
    shot(pg, "22_admin_desktop.png")
    badge = pg.inner_text("#adm-badge")
    sample_rows = pg.locator(".adm-table tr.is-demo").count()
    chk(tag, "관리자: 샘플 데이터(🧪) 기본 표시", "샘플" in badge and sample_rows > 0, f"{badge} demoRows={sample_rows}")
    pg.click("#adm-real"); pg.wait_for_timeout(350)
    badge2 = pg.inner_text("#adm-badge")
    demo2 = pg.locator(".adm-table tr.is-demo").count()
    chk(tag, "관리자: 실제 기록만 보기 전환", "샘플" not in badge2 and demo2 == 0, f"{badge2} demoRows={demo2}")
    shot(pg, "23_admin_real_desktop.png")
    pg.click("#adm-sample"); pg.wait_for_timeout(300)
    with pg.expect_download(timeout=15000) as dl:
        pg.click("#adm-export")
    d = dl.value
    xlsx_path = os.path.join(OUT, d.suggested_filename)
    d.save_as(xlsx_path)
    exp = pg.evaluate("window.__mhLastExport")
    size = os.path.getsize(xlsx_path) if os.path.exists(xlsx_path) else 0
    chk(tag, "관리자: 엑셀 .xlsx 다운로드", exp and exp.get("ok") and d.suggested_filename.endswith(".xlsx") and size > 8000, f"{d.suggested_filename} {size}B sheets={exp.get('sheets') if exp else None}")
    try:
        z = zipfile.ZipFile(xlsx_path)
        names = z.namelist()
        sheet_xml = z.read("xl/workbook.xml").decode("utf-8", "ignore")
        n_sheets = sheet_xml.count("<sheet ")
        chk(tag, "엑셀 파일 무결성 (시트 7개)", "xl/worksheets/sheet1.xml" in names and n_sheets == 7, f"sheets={n_sheets}")
    except Exception as e:
        chk(tag, "엑셀 파일 무결성", False, str(e))

    # PWA + SW
    pwa = pg.evaluate("""async () => {
      const m = document.querySelector('link[rel=manifest]'); const sw = 'serviceWorker' in navigator;
      let reg = null; try { const r = await navigator.serviceWorker.getRegistration(); reg = !!(r && (r.active || r.installing || r.waiting)); } catch(e) {}
      return { manifest: !!m && m.href.includes('manifest.webmanifest'), sw, reg, theme: document.querySelector('meta[name=theme-color]')?.content };
    }""")
    chk(tag, "PWA manifest · 서비스 워커 등록", pwa["manifest"] and pwa["sw"] and pwa["reg"], pwa)
    chk(tag, "콘솔 오류 0 · 404 0 · pageerror 0", len(logs["console"]) == 0 and len(logs["http"]) == 0 and len(logs["pageerror"]) == 0, {"console": logs["console"][:3], "http": logs["http"][:3], "pageerror": logs["pageerror"][:2]})
    ctx.close()

# =====================================================================
def run_mobile(b):
    tag = "mobile"
    ctx, pg, logs = newpage(b, viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2, locale="ko-KR", accept_downloads=True)
    pg.goto(BASE + "#/", wait_until="load"); pg.wait_for_timeout(1200)
    shot(pg, "30_home_mobile.png")
    ov = overflow(pg)
    chk(tag, "홈(390): 가로 넘침 0px", ov["docW"] <= ov["innerW"] + 0.5 and not ov["bad"], ov)
    pg.tap("#cta-play")
    ok = wait_for(pg, "!!window.__mhPlay && window.__mhPlay.state().phase === 'go'", 18000)
    if not ok:
        pg.goto(BASE + "#/play", wait_until="load")
        pg.wait_for_timeout(2500)
        ok = wait_for(pg, "!!window.__mhPlay && window.__mhPlay.state().phase === 'go'", 18000)
        if pg.url.endswith("#/"):
            pass
    pg.wait_for_timeout(1800)
    shot(pg, "31_play_mobile.png")
    m = pg.evaluate("""() => {
      const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right), disp: cs.display, vis: cs.visibility }; };
      const vh = window.innerHeight, vw = window.innerWidth;
      return { vw, vh, top: q('.play-top'), stage: q('#pg-stage'), slim: q('#pg-panelslim'), nav: q('#pg-nav'), hud: q('#pg-hudrow'), card: q('#pg-missioncard'), pad: q('#pg-kbdpad'), quick: q('#pg-quick'), dock: q('#pg-dockarea'), panel: q('#pg-panel'), panelOpen: !!document.querySelector('#pg-panel') && document.querySelector('#pg-panel').classList.contains('open'),
        docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth,
        panelCollapsed: !!document.querySelector('#pg-panel') && document.querySelector('#pg-panel').classList.contains('m-collapsed'),
        cardText: document.querySelector('#pg-mc-phrase')?.textContent || '' };
    }""")
    ratio = m["stage"]["h"] / m["vh"]
    chk(tag, "모바일 3D 오픈 비율 80%+", ratio >= 0.80, f"stage={m['stage']['h']}px / vh={m['vh']}px = {ratio*100:.1f}%")
    chk(tag, "모바일 상단바 슬림(≤52px)", m["top"]["h"] <= 52, m["top"])
    chk(tag, "모바일 하단 슬림바 1줄(≤48px)", m["slim"]["h"] <= 48 and m["slim"]["b"] <= m["vh"] + 0.5, m["slim"])
    chk(tag, "모바일 7개국어 드롭다운 접근", pg.evaluate("(()=>{const s=document.querySelector('#lang-select'); const r=s.getBoundingClientRect(); return r.width>=36 && r.height>=30 && r.right<=window.innerWidth})()"))
    chk(tag, "모바일 미션 정보 패널 기본 접힘", m["panelCollapsed"] and not m["panelOpen"])
    chk(tag, "모바일 상단 1줄 내비 배지 (겹침 없음)", m["nav"]["b"] <= m["hud"]["y"] + 1 and m["hud"]["b"] <= m["card"]["y"] + 1 and m["card"]["b"] < m["dock"]["y"], f"nav.b={m['nav']['b']} hud.y={m['hud']['y']} hud.b={m['hud']['b']} card.y={m['card']['y']} card.b={m['card']['b']} dock.y={m['dock']['y']}")
    chk(tag, "좌하단 작은 패드(≤130px·화면 안)", 40 < m["pad"]["w"] <= 130 and m["pad"]["x"] <= 12 and m["pad"]["b"] <= m["vh"] and m["pad"]["b"] > m["stage"]["b"] - 300, m["pad"])
    chk(tag, "우하단 방 이동 퀵 칩(화면 안)", m["quick"]["r"] <= m["vw"] + 0.5 and m["quick"]["b"] <= m["vh"], m["quick"])
    chk(tag, "모바일 가로 넘침 0px", m["docW"] <= m["vw"] + 0.5 and m["bodyW"] <= m["vw"] + 0.5, f"docW={m['docW']} bodyW={m['bodyW']} vw={m['vw']}")
    chk(tag, "모바일 미션 카드 문구 표시", len(m["cardText"]) > 3, m["cardText"])

    # 목표 앞으로 → [👆 클릭하세요] 크기/위치
    st = state(pg); ms = mission(pg); step = ms["steps"][st["stepIndex"]]
    fp = pg.evaluate("(rid)=>window.__mhPlay.frontOf(rid)", step["room"])
    pg.evaluate("([x,z])=>window.__mhPlay.teleport(x+0.25, z+0.25)", [fp["x"], fp["z"]])
    pg.wait_for_timeout(500)
    shot(pg, "32_nearcta_mobile.png")
    cta = pg.evaluate("""() => { const e = document.querySelector('#pg-nearcta'); const r = e.getBoundingClientRect(); const pad = document.querySelector('#pg-kbdpad').getBoundingClientRect(); const q = document.querySelector('#pg-quick').getBoundingClientRect(); return { hidden: e.hidden, w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), b: Math.round(r.bottom), r: Math.round(r.right), padTop: Math.round(pad.top), padRight: Math.round(pad.right), quickLeft: Math.round(q.left), vw: innerWidth, vh: innerHeight, font: getComputedStyle(e.querySelector('.nc-main')).fontSize }; }""")
    overlap_pad = not (cta["x"] < cta["r"] and cta["padRight"] > cta["x"] and cta["b"] > cta["padTop"])
    overlap_quick = not (cta["quickLeft"] < cta["r"] and cta["x"] < cta["vw"] and cta["b"] > cta["padTop"])
    chk(tag, "모바일 [👆 클릭하세요] 큰 버튼 (≥150px·패드/퀵칩과 안 겹침)", (not cta["hidden"]) and cta["w"] >= 150 and cta["h"] >= 40 and cta["font"] in ("19px", "22px") and overlap_pad and overlap_quick, cta)
    pg.tap("#pg-nearcta"); pg.wait_for_timeout(550)
    shot(pg, "33_popup_mobile.png")
    pop = pg.evaluate("""() => { const c = document.querySelector('#pg-shop .shop-card'); if (!c) return null; const r = c.getBoundingClientRect(); const b = document.querySelector('#pg-shop .shop-body'); const f = document.querySelector('#pg-shop .shop-cta'); const fr = f.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), b: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, scrollable: b.scrollHeight > b.clientHeight, ctaBottom: Math.round(fr.bottom), bodyH: Math.round(b.clientHeight) }; }""")
    chk(tag, "모바일 방 행동 팝업: 화면 안에 쏙 (가로/세로 넘침 0)", pop and pop["x"] >= 0 and pop["b"] <= pop["vh"] + 1 and pop["w"] <= pop["vw"], pop)
    pick_action(pg, step["action"], mobile=True)
    st = state(pg)
    chk(tag, "모바일: 정답 → 스티커 카드", st["receiptOpen"], st["phase"])
    shot(pg, "34_sticker_mobile.png")
    rc = pg.evaluate("""() => { const c = document.querySelector('#pg-receipt .rc-inner'); const r = c.getBoundingClientRect(); const b = document.querySelector('#pg-receipt [data-rc]:not([data-rc=close])').getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), btnBottom: Math.round(b.bottom), vw: innerWidth, vh: innerHeight, scrollH: c.scrollHeight, clientH: c.clientHeight }; }""")
    chk(tag, "모바일 스티커 카드 화면 안 (주 버튼 접근 가능)", rc["x"] >= 0 and rc["w"] <= rc["vw"] and rc["btnBottom"] <= rc["vh"] + (rc["scrollH"] - rc["clientH"]), rc)
    pg.locator("#pg-receipt [data-rc]:not([data-rc='close'])").tap(); pg.wait_for_timeout(320)

    # 모바일 모드 B
    pg.locator(".ps-mode[data-pmode='command']").tap(); pg.wait_for_timeout(350)
    st = state(pg)
    chk(tag, "모바일 모드 B 도크 전환", st["playMode"] == "command")
    m2 = pg.evaluate("""() => { const d = document.querySelector('#pg-dock-cmd').getBoundingClientRect(); const q = document.querySelector('#pg-quick').getBoundingClientRect(); const p = document.querySelector('#pg-kbdpad').getBoundingClientRect(); const i = document.querySelector('#pg-cmd-input').getBoundingClientRect(); return { dockTop: Math.round(d.top), dockH: Math.round(d.height), quickBottom: Math.round(q.bottom), padBottom: Math.round(p.bottom), inputH: Math.round(i.height), inputW: Math.round(i.width), vw: innerWidth }; }""")
    chk(tag, "모바일 모드 B: 입력줄·퀵칩·패드 겹침 없음", m2["quickBottom"] <= m2["dockTop"] + 2 and m2["padBottom"] <= m2["dockTop"] + 2 and m2["inputW"] >= 180, m2)
    shot(pg, "35_modeB_mobile.png")
    sug = pg.evaluate("window.__mhPlay.suggest()")
    pg.fill("#pg-cmd-input", sug.replace(" ", ""))
    pg.locator("#pg-cmd-send").tap()
    okw = wait_for(pg, "window.__mhPlay.state().popupOpen || window.__mhPlay.state().receiptOpen", 18000)
    pg.wait_for_timeout(300)
    st = state(pg)
    if st["popupOpen"]:
        ms = mission(pg); step2 = ms["steps"][st["stepIndex"]]
        pick_action(pg, step2["action"], mobile=True); st = state(pg)
    chk(tag, "모바일 무공백 명령 → 아바타 이동 → 스티커", okw and st["receiptOpen"], f"phase={st['phase']}")
    shot(pg, "36_modeB_sticker_mobile.png")
    if st["receiptOpen"]:
        pg.locator("#pg-receipt [data-rc]:not([data-rc='close'])").tap(); pg.wait_for_timeout(280)

    # 모바일 패널 펼치기
    pg.locator("#pg-panel-toggle").tap(); pg.wait_for_timeout(380)
    panel = pg.evaluate("""() => { const p = document.querySelector('#pg-panel'); const r = p.getBoundingClientRect(); return { open: p.classList.contains('open') && !p.classList.contains('m-collapsed'), y: Math.round(r.y), b: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight }; }""")
    chk(tag, "모바일 ▲ 미션 정보 패널 펼침", panel["open"] and panel["b"] <= panel["vh"] and panel["h"] > 100, panel)
    shot(pg, "37_panel_mobile.png")
    pg.locator("#pg-panel-toggle").tap(); pg.wait_for_timeout(280)

    # 모바일 3D 오픈 비율 재확인 (모드 B에서도 80%+)
    m3 = pg.evaluate("(()=>{const s=document.querySelector('#pg-stage').getBoundingClientRect(); return s.height/window.innerHeight})()")
    chk(tag, "모바일(모드 B) 3D 비율 80%+", m3 >= 0.80, f"{m3*100:.1f}%")

    # 모바일 2D
    pg.goto(BASE + "#/play?mode=2d", wait_until="load"); pg.wait_for_timeout(1600)
    shot(pg, "38_2d_mobile.png")
    ov2 = overflow(pg)
    chk(tag, "모바일 2D 평면도: 가로 넘침 0px · 타일 6개", ov2["docW"] <= ov2["innerW"] + 0.5 and pg.locator(".tile2d").count() == 6, ov2)

    chk(tag, "모바일 콘솔 오류 0 · 404 0 · pageerror 0", len(logs["console"]) == 0 and len(logs["http"]) == 0 and len(logs["pageerror"]) == 0, {"console": logs["console"][:3], "http": logs["http"][:3], "pageerror": logs["pageerror"][:2]})
    ctx.close()

# =====================================================================
def run_fallback(b):
    tag = "webgl-off"
    ctx = b.new_context(viewport={"width": 1280, "height": 720}, locale="ko-KR")
    pg = ctx.new_page()
    logs = []
    pg.on("pageerror", lambda e: logs.append(str(e)[:200]))
    pg.add_init_script("""
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (/webgl/i.test(String(type))) return null;
        return orig.call(this, type, ...args);
      };
    """)
    pg.goto(BASE + "#/play", wait_until="load")
    pg.wait_for_timeout(2600)
    shot(pg, "40_webgl_fallback.png")
    has = pg.locator(".webgl-fallback").count()
    btn2d = pg.locator("#webgl-2d-btn").count()
    chk(tag, "WebGL 차단 → 2D 집 평면도 안전 화면", has == 1 and btn2d >= 1, f"fallback={has} btn2d={btn2d}")
    if btn2d >= 1:
        pg.click("#webgl-2d-btn")
        ok = wait_for(pg, "!!window.__mhPlay && window.__mhPlay.state().use2d", 8000)
        chk(tag, "안전 화면 → 2D 평면도(#/play?mode=2d) 정상 동작", ok and pg.locator(".tile2d").count() == 6, pg.url)
        shot(pg, "41_webgl_fallback_2d.png")
    chk(tag, "pageerror 0", len(logs) == 0, logs[:2])
    ctx.close()

# =====================================================================
def main():
    with sync_playwright() as pw:
        stages = [("d1", run_desktop_part1), ("d2", run_desktop_part2), ("mobile", run_mobile), ("fallback", run_fallback)]
        for key, fn in stages:
            if ONLY not in ("", key, "desktop" if key.startswith("d") else key):
                continue
            b = launch(pw)
            try:
                fn(b)
            except Exception as e:
                chk(key, "스테이지 예외 없음", False, str(e)[:400])
            finally:
                try: b.close()
                except Exception: pass
    passed = sum(1 for r in RESULTS if r["ok"])
    failed = [r for r in RESULTS if not r["ok"]]
    print(f"\n==== {MODE.upper()} QA: PASS {passed} / {len(RESULTS)} · FAIL {len(failed)} ====", flush=True)
    for r in failed:
        print("  FAIL:", r["tag"], r["name"], "|", r["detail"][:300], flush=True)
    with open(os.path.join(OUT, f"qa_report_{MODE}{('_' + ONLY) if ONLY else ''}.json"), "w", encoding="utf-8") as f:
        json.dump({"mode": MODE, "base": BASE, "ts": time.strftime("%Y-%m-%d %H:%M:%S"), "passed": passed, "total": len(RESULTS), "results": RESULTS}, f, ensure_ascii=False, indent=1)
    sys.exit(0 if not failed else 1)

if __name__ == "__main__":
    main()
