"""라이브(pickle-english-rust.vercel.app)에서 핑크 테마와 소리 재생을 실측하고
모바일 390×844 스크린샷을 downloads/2026-11-29/ 에 남깁니다."""

import json
import os
import re

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "https://pickle-english-rust.vercel.app")
OUT = "/workspace/downloads/2026-11-29"
os.makedirs(OUT, exist_ok=True)

logs = []
tts = []
res = {}


def watch(page):
    page.on("console", lambda m: logs.append({"kind": "console." + m.type, "text": m.text[:200]}) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: logs.append({"kind": "pageerror", "text": str(e)[:200]}))

    def on_response(r):
        if "/api/tts" in r.url:
            tts.append({"status": r.status, "type": r.headers.get("content-type"), "len": r.headers.get("content-length"), "source": r.headers.get("x-tts-source")})

    page.on("response", on_response)


def audio_state(page):
    return page.evaluate(
        """() => { const a = window.__hamaAudio; if (!a) return null;
        return { paused: a.paused, t: Math.round((a.currentTime||0)*100)/100, d: Math.round((a.duration||0)*100)/100,
                 rate: a.playbackRate, err: a.error ? a.error.code : null }; }"""
    )


with sync_playwright() as p:
    browser = p.chromium.launch(args=["--autoplay-policy=user-gesture-required"])
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    watch(page)

    r = page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1500)
    page.mouse.move(2, 2)
    res["status"] = r.status if r else None
    res["title"] = page.title()
    res["theme_color"] = page.evaluate("() => document.querySelector('meta[name=\"theme-color\"]')?.content")
    res["hero_gradient"] = page.evaluate("() => getComputedStyle(document.querySelector('div[class*=\"bg-gradient\"]')).backgroundImage")
    res["has_old_green"] = page.evaluate(
        "() => Array.from(document.querySelectorAll('*')).some(e => { const b = getComputedStyle(e).backgroundColor; return b === 'rgb(47, 190, 91)' || b === 'rgb(22, 163, 74)'; })"
    )
    res["hero_text"] = page.locator("p:has-text('ENGLISH HAMA')").first.inner_text()
    page.screenshot(path=f"{OUT}/live-pink-390-01-learn.png")
    page.screenshot(path=f"{OUT}/live-pink-390-01-learn-full.png", full_page=True)

    # ---- 퀴즈: 문장 듣기 → 실제 재생 확인
    page.get_by_role("button", name=re.compile("유닛 시작하기|이어서 학습")).click()
    page.wait_for_timeout(1200)
    page.screenshot(path=f"{OUT}/live-pink-390-02-quiz.png")
    res["tts_prefetch"] = list(tts)

    page.locator('button[aria-label="문장"]').first.click()
    page.wait_for_timeout(2600)
    res["audio_quiz"] = audio_state(page)
    res["speak_button"] = page.locator('button[aria-label="문장"]').first.inner_text()
    page.mouse.move(2, 2)
    page.screenshot(path=f"{OUT}/live-pink-390-03-quiz-speaking.png")

    # ---- 정답 피드백 + 쉐도잉
    page.locator("button.option").nth(2).click()
    page.get_by_role("button", name="확인").click()
    page.wait_for_timeout(900)
    res["feedback_present"] = "정답이에요" in page.inner_text("body") or "아쉬워요" in page.inner_text("body")
    res["semantic_colors"] = page.evaluate(
        """() => {
          const c = document.querySelector('button.option-correct');
          const w = document.querySelector('button.option-wrong');
          return { correct: c ? getComputedStyle(c).borderColor : null, wrong: w ? getComputedStyle(w).borderColor : null };
        }"""
    )
    page.screenshot(path=f"{OUT}/live-pink-390-04-quiz-feedback.png", full_page=True)

    page.get_by_role("button", name=re.compile("타이핑으로 연습")).click()
    page.wait_for_timeout(300)
    page.locator("input[placeholder='영어 문장을 입력해 보세요']").fill("Could I get an iced Americano please")
    page.locator("div.fixed button", has_text="확인").last.click()
    page.wait_for_timeout(900)
    res["shadowing_score_visible"] = "일치" in page.inner_text("body")
    page.locator("main.overflow-y-auto").first.evaluate("el => el.scrollTo({ top: el.scrollHeight })")
    page.wait_for_timeout(500)
    page.mouse.move(2, 2)
    page.screenshot(path=f"{OUT}/live-pink-390-05-shadowing.png")
    page.screenshot(path=f"{OUT}/live-pink-390-05-shadowing-full.png", full_page=True)
    card = page.locator('div.card:has-text("발화 비교")').first
    if card.count():
        card.screenshot(path=f"{OUT}/live-pink-390-05-shadowing-card.png")

    page.get_by_role("button", name="다음 문제").click()
    page.wait_for_timeout(400)
    page.locator("button[aria-label='닫기']").click()
    page.wait_for_timeout(600)

    # ---- AI 회화
    page.locator('nav button:has-text("AI 회화")').last.click()
    page.wait_for_timeout(900)
    page.mouse.move(2, 2)
    page.screenshot(path=f"{OUT}/live-pink-390-06-chat-list.png")

    page.locator('button:has-text("카페에서 주문하기")').first.click()
    page.wait_for_timeout(1000)
    page.get_by_role("button", name="다시 듣기").first.click()
    page.wait_for_timeout(2600)
    res["audio_chat"] = audio_state(page)
    page.mouse.move(2, 2)
    page.screenshot(path=f"{OUT}/live-pink-390-07-chat-room.png")

    ta = page.locator("textarea")
    ta.fill("I want americano no ice")
    ta.press("Enter")
    page.wait_for_timeout(3200)
    res["correction_card"] = "실시간 교정 카드" in page.inner_text("body")
    page.mouse.move(2, 2)
    page.screenshot(path=f"{OUT}/live-pink-390-08-chat-correction.png")

    res["errors"] = page.evaluate("() => (window.__APP_ERRORS || [])")
    res["tts"] = tts
    res["console"] = logs

    # ---- 데스크톱 한 장
    d = browser.new_context(viewport={"width": 1280, "height": 900})
    dp = d.new_page()
    watch(dp)
    dp.goto(BASE, wait_until="networkidle")
    dp.wait_for_timeout(1200)
    dp.screenshot(path=f"{OUT}/live-pink-1280-01-learn.png")
    res["errors_desktop"] = dp.evaluate("() => (window.__APP_ERRORS || [])")
    browser.close()

print(json.dumps(res, ensure_ascii=False, indent=2))
