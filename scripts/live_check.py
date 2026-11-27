import json
import os
from playwright.sync_api import sync_playwright

BASE = "https://pickle-english-rust.vercel.app"
OUT = "/workspace/downloads/2026-11-28"
os.makedirs(OUT, exist_ok=True)

logs = []


def watch(page):
    page.on("console", lambda m: logs.append({"kind": m.type, "text": m.text[:200]}) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: logs.append({"kind": "pageerror", "text": str(e)[:200]}))


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        result = {}

        # ---------- 모바일 390 ----------
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        watch(page)
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_timeout(1200)
        page.mouse.move(2, 2)
        page.screenshot(path=f"{OUT}/live-390-01-learn.png", full_page=True)

        # 학습 퀴즈: 정답 선택 → 해설
        page.locator('button:has-text("시작하기")').first.click()
        page.wait_for_timeout(600)
        page.mouse.move(2, 2)
        page.wait_for_timeout(300)
        page.screenshot(path=f"{OUT}/live-390-02-quiz.png", full_page=True)
        opts = page.locator("button.option")
        count = opts.count()
        picked = None
        for i in range(count):
            label = opts.nth(i).inner_text().strip()
            if label.lower().endswith("an"):
                opts.nth(i).click()
                picked = label
                break
        page.get_by_role("button", name="확인").click()
        page.wait_for_timeout(500)
        page.mouse.move(2, 2)
        body = page.inner_text("body")
        assert "정답이에요" in body and "뉘앙스 해설" in body, "quiz feedback/nuance missing"
        page.screenshot(path=f"{OUT}/live-390-03-quiz-nuance.png", full_page=True)
        result["quiz_picked"] = picked

        # 타이핑 폴백 쉐도잉
        page.get_by_role("button", name="⌨️ 타이핑으로 연습").click()
        page.wait_for_timeout(300)
        page.locator("input[placeholder='영어 문장을 입력해 보세요']").fill("Could I get an iced Americano please")
        page.locator("div.fixed button", has_text="확인").last.click()
        page.wait_for_timeout(500)
        body = page.inner_text("body")
        assert "일치 100%" in body, "shadowing diff missing"
        result["shadowing_100"] = True
        page.screenshot(path=f"{OUT}/live-390-04-shadowing.png", full_page=True)
        page.locator("button[aria-label='닫기']").click()
        page.wait_for_timeout(400)

        # 스픽 패턴 드릴
        page.locator('button:has-text("패턴 드릴")').click()
        page.wait_for_timeout(400)
        page.locator('button:has-text("Could I get ~?")').first.click()
        page.wait_for_timeout(500)
        page.locator('button:has-text("타이핑")').first.click()
        page.wait_for_timeout(300)
        page.locator("input[placeholder='영어 문장을 입력하세요']").fill("Could I get an Americano")
        page.locator('button:has-text("확인")').first.click()
        page.wait_for_timeout(500)
        body = page.inner_text("body")
        assert "오늘 말한 문장" in body and "일치" in body, "drill counter/diff missing"
        page.screenshot(path=f"{OUT}/live-390-05-drill.png", full_page=True)
        page.locator("button[aria-label='닫기']").click()
        page.wait_for_timeout(400)

        # AI 회화 + 교정 카드 + 미션
        page.locator('nav button:has-text("AI 회화")').last.click()
        page.wait_for_timeout(500)
        page.locator('button:has-text("호텔 체크인")').first.click()
        page.wait_for_timeout(700)
        ta = page.locator("textarea")
        ta.fill("i want a quiet room on high floor")
        ta.press("Enter")
        page.wait_for_timeout(2600)
        body = page.inner_text("body")
        assert "실시간 교정 카드" in body and "원어민 자연스러운 표현" in body, "correction card missing"
        assert "I'd like a quiet room" in body, "corrected sentence missing"
        page.screenshot(path=f"{OUT}/live-390-06-ai-correct.png", full_page=True)
        for msg in ["i have a reservation under lee", "what time is breakfast served"]:
            ta.fill(msg)
            ta.press("Enter")
            page.wait_for_timeout(2400)
        body = page.inner_text("body")
        result["mission_cleared"] = "미션 클리어" in body
        page.screenshot(path=f"{OUT}/live-390-07-mission-clear.png", full_page=True)

        # 새로고침 후 XP 유지 (화면 텍스트로 확인)
        xp_before = page.locator("text=/⚡ [0-9]+/").first.inner_text()
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(1500)
        xp_after = page.locator("text=/⚡ [0-9]+/").first.inner_text()
        result["xp_before"] = xp_before
        result["xp_after"] = xp_after
        result["persisted"] = xp_before == xp_after
        result["app_errors_mobile"] = page.evaluate("() => (window.__APP_ERRORS || [])")
        page.screenshot(path=f"{OUT}/live-390-08-after-reload.png", full_page=True)

        # 복습 탭
        page.locator('nav button:has-text("복습")').last.click()
        page.wait_for_timeout(500)
        page.screenshot(path=f"{OUT}/live-390-09-review.png", full_page=True)

        # ---------- 데스크톱 1440 ----------
        dctx = browser.new_context(viewport={"width": 1440, "height": 900})
        dpage = dctx.new_page()
        watch(dpage)
        dpage.goto(BASE, wait_until="networkidle")
        dpage.wait_for_timeout(1200)
        dpage.screenshot(path=f"{OUT}/live-1440-01-learn.png")
        dpage.locator('aside button:has-text("AI 회화")').click()
        dpage.wait_for_timeout(500)
        dpage.screenshot(path=f"{OUT}/live-1440-02-chat-list.png")
        dpage.locator('button:has-text("카페에서 주문하기")').first.click()
        dpage.wait_for_timeout(700)
        dpage.locator("textarea").fill("Can I get a latte, please?")
        dpage.locator("textarea").press("Enter")
        dpage.wait_for_timeout(2600)
        body = dpage.inner_text("body")
        assert "실시간 교정 카드" in body, "desktop correction card missing"
        dpage.screenshot(path=f"{OUT}/live-1440-03-ai-correct.png")
        result["app_errors_desktop"] = dpage.evaluate("() => (window.__APP_ERRORS || [])")

        # 패턴 드릴 (데스크톱)
        dpage.locator("button[aria-label='닫기']").click()
        dpage.wait_for_timeout(400)
        dpage.locator('aside button:has-text("학습")').click()
        dpage.wait_for_timeout(400)
        dpage.locator('button:has-text("패턴 드릴")').click()
        dpage.wait_for_timeout(400)
        dpage.screenshot(path=f"{OUT}/live-1440-04-drill-list.png")

        result["console_messages"] = logs
        print(json.dumps(result, ensure_ascii=False, indent=2))
        browser.close()


run()
