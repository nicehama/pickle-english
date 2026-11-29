"""로컬(3200)에서 핑크 테마·TTS 오디오 재생을 실측하는 점검 스크립트.

사용법:
    python3 scripts/check_pink_sound.py            # 로컬 서버가 떠 있어야 함
"""

import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3200")
OUT = os.environ.get("OUT_DIR", "/workspace/downloads/2026-11-29")
os.makedirs(OUT, exist_ok=True)

BRAND = "rgb(237, 41, 104)"  # #ED2968 (쾌적하마 공식 핑크, nicehama.co.kr CSS)
logs = []
tts_calls = []
result = {}


def watch(page):
    page.on("console", lambda m: logs.append({"kind": "console." + m.type, "text": m.text[:300]}) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: logs.append({"kind": "pageerror", "text": str(e)[:300]}))

    def on_response(resp):
        if "/api/tts" in resp.url:
            try:
                body_len = int(resp.headers.get("content-length") or 0)
            except ValueError:
                body_len = -1
            tts_calls.append({"status": resp.status, "type": resp.headers.get("content-type"), "len": body_len, "source": resp.headers.get("x-tts-source")})

    page.on("response", on_response)


def colors(page):
    """히어로 카드·CTA·활성 탭의 실제 계산된 색."""
    return page.evaluate(
        """() => {
      const pick = (el) => el ? getComputedStyle(el) : null;
      const hero = document.querySelector('div[class*="bg-gradient"]');
      const cta = document.querySelector('button.btn-key, button.btn-primary');
      const nav = document.querySelector('nav button[aria-current="page"] span:last-child') || document.querySelector('button.tabbtn-active');
      const dots = Array.from(document.querySelectorAll('nav button[aria-current="page"] .rounded-full'));
      return {
        heroBg: hero ? pick(hero).backgroundImage : null,
        ctaBg: cta ? pick(cta).backgroundColor : null,
        ctaColor: cta ? pick(cta).color : null,
        navColor: nav ? pick(nav).color : null,
        activeDot: dots.length ? pick(dots[dots.length - 1]).backgroundColor : null,
        themeColor: document.querySelector('meta[name="theme-color"]')?.content || null,
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    }"""
    )


def audio_state(page):
    return page.evaluate(
        """() => {
      const a = window.__hamaAudio;
      if (!a) return null;
      return { paused: a.paused, currentTime: Math.round((a.currentTime || 0) * 100) / 100,
               duration: Math.round((a.duration || 0) * 100) / 100, src: (a.currentSrc || "").slice(0, 24),
               rate: a.playbackRate, readyState: a.readyState, error: a.error ? a.error.code : null };
    }"""
    )


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--autoplay-policy=user-gesture-required"])
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        watch(page)

        resp = page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(1200)
        result["status"] = resp.status if resp else None
        result["title"] = page.title()
        result["learn_colors"] = colors(page)
        page.screenshot(path=f"{OUT}/check-390-01-learn.png")
        page.screenshot(path=f"{OUT}/check-390-01-learn-full.png", full_page=True)

        # ---- 학습 퀴즈 진입 → 소리 재생 실측
        page.get_by_role("button", name=re.compile("유닛 시작하기|이어서 학습")).click()
        page.wait_for_timeout(900)
        page.screenshot(path=f"{OUT}/check-390-02-quiz.png")
        result["tts_after_quiz_open"] = list(tts_calls)

        speak_btn = page.locator('button[aria-label="문장"]').first
        speak_btn.click()
        page.wait_for_timeout(2500)
        result["audio_after_click"] = audio_state(page)
        result["speak_button_text"] = speak_btn.inner_text()
        page.screenshot(path=f"{OUT}/check-390-03-quiz-speaking.png")

        # 오답/정답 피드백 색 확인
        opts = page.locator("button.option")
        if opts.count() >= 4:
            opts.nth(0).click()
            page.get_by_role("button", name="확인").click()
            page.wait_for_timeout(900)
            result["feedback"] = page.evaluate(
                """() => {
              const correct = Array.from(document.querySelectorAll('button.option-correct'));
              const wrong = Array.from(document.querySelectorAll('button.option-wrong'));
              const g = (els) => els.map((e) => getComputedStyle(e).borderColor);
              return { correctBorder: g(correct), wrongBorder: g(wrong) };
            }"""
            )
            page.screenshot(path=f"{OUT}/check-390-04-quiz-feedback.png", full_page=True)

            # ---- 쉐도잉(발화 비교) 화면
            try:
                page.get_by_role("button", name=re.compile("타이핑으로 연습")).click()
                page.wait_for_timeout(300)
                inp = page.locator("input[placeholder='영어 문장을 입력해 보세요']")
                inp.fill("Could I get an iced Americano please")
                page.locator("div.fixed button", has_text="확인").last.click()
                page.wait_for_timeout(700)
                page.screenshot(path=f"{OUT}/check-390-05-shadowing.png", full_page=True)
            except Exception as exc:  # noqa: BLE001
                result["shadowing_error"] = str(exc)

            page.get_by_role("button", name="다음 문제").click()
            page.wait_for_timeout(400)
            page.locator("button[aria-label='닫기']").click()
            page.wait_for_timeout(500)

        # ---- AI 회화 목록 + 대화
        page.locator('nav button:has-text("AI 회화")').last.click()
        page.wait_for_timeout(700)
        result["chat_colors"] = colors(page)
        page.screenshot(path=f"{OUT}/check-390-06-chat-list.png")

        page.locator('button:has-text("카페에서 주문하기")').first.click()
        page.wait_for_timeout(800)
        page.screenshot(path=f"{OUT}/check-390-07-chat-room.png")

        # AI 첫 대사 다시 듣기
        try:
            page.get_by_role("button", name="다시 듣기").first.click()
            page.wait_for_timeout(2600)
            result["audio_chat"] = audio_state(page)
            page.mouse.move(2, 2)
            page.screenshot(path=f"{OUT}/check-390-08-chat-speaking.png")
        except Exception as exc:  # noqa: BLE001
            result["chat_speak_error"] = str(exc)

        ta = page.locator("textarea")
        ta.fill("I want americano no ice")
        ta.press("Enter")
        page.wait_for_timeout(3000)
        result["chat_has_correction"] = "실시간 교정 카드" in page.inner_text("body")
        page.screenshot(path=f"{OUT}/check-390-09-chat-correction.png", full_page=True)

        # 프로필 탭(효과음 토글·소리 테스트)
        page.locator("button[aria-label='닫기']").click()
        page.wait_for_timeout(400)
        page.locator('nav button:has-text("프로필")').last.click()
        page.wait_for_timeout(600)
        result["profile_has_sfx"] = "효과음" in page.inner_text("body")
        page.get_by_role("button", name="테스트").first.click()
        page.wait_for_timeout(2600)
        result["audio_profile_test"] = audio_state(page)
        page.screenshot(path=f"{OUT}/check-390-10-profile.png", full_page=True)

        result["errors"] = page.evaluate("() => (window.__APP_ERRORS || [])")
        result["tts_calls"] = tts_calls
        result["console"] = logs

        # ---- 데스크톱
        dctx = browser.new_context(viewport={"width": 1280, "height": 900})
        dpage = dctx.new_page()
        watch(dpage)
        dpage.goto(BASE, wait_until="networkidle")
        dpage.wait_for_timeout(1200)
        dpage.screenshot(path=f"{OUT}/check-1280-01-learn.png")
        dpage.locator('aside button:has-text("AI 회화")').click()
        dpage.wait_for_timeout(600)
        dpage.screenshot(path=f"{OUT}/check-1280-02-chat.png")
        result["errors_desktop"] = dpage.evaluate("() => (window.__APP_ERRORS || [])")
        browser.close()

    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
    sys.exit(0)
