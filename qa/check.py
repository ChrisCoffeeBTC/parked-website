"""Run against a local Wrangler server. Requires Python Playwright and Chromium."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("PARKED_TEST_URL", "http://127.0.0.1:8787").rstrip("/")
STORE = "https://apps.apple.com/us/app/parked-disc-golf/id6759809071"


def check_page(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 844})
    page.set_default_timeout(6500)
    failures, films = [], []
    page.on("pageerror", lambda error: failures.append(str(error)))
    page.on("response", lambda r: failures.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: films.append(r.url) if ".mp4" in r.url else None)
    page.goto(BASE)
    find = page.locator
    page.evaluate("document.fonts.ready")
    assert not films
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    expect(find(".app-link")).to_have_attribute("href", STORE)
    expect(find(".primary[href*='apps.apple.com']")).to_have_count(3)
    assert page.evaluate("""() => [...document.querySelectorAll('a[href^="/#"]')]
        .every(a => !!document.querySelector(a.hash))""")
    if width <= 960:
        find(".menu-toggle").click()
        expect(find("#site-menu")).to_be_visible()
        page.keyboard.press("Escape")
        expect(find("#site-menu")).to_be_hidden()
        find(".menu-toggle").click()
        find("#site-menu a[href='/#features']").click()
        expect(find("#site-menu")).to_be_hidden()

    for item in ["birdie", "parked", "near"]:
        find(f"[data-preview='{item}'] summary").click()
        expect(find("details[open]")).to_have_count(1)
        expect(find(".front img")).to_have_attribute("src", f"/images/app/{item}.webp")

    assert not films
    trailer = "parked-9x16" if width < 844 else "parked-16x9"
    for action, movie in [("trailer", trailer), ("live", "go-live")]:
        find(f"[data-film='{action}']").click()
        expect(find("dialog")).to_be_visible()
        page.wait_for_function("document.querySelector('video')?.currentTime > 0.08")
        assert films[-1].endswith(f"/films/{movie}.mp4")
        length = find("video").evaluate("v => v.duration")
        assert abs(length - (10 if action == "live" else 28)) < 0.1
        page.keyboard.press("Escape")
        expect(find("video")).to_have_count(0)

    find(".text-link[data-enlarge]").click()
    expect(find("dialog img")).to_have_attribute("src", BASE + "/images/card.webp")
    page.evaluate("document.querySelector('dialog img').decode()")
    assert find("dialog img").evaluate("""el => {
        const b = el.getBoundingClientRect()
        return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight
    }""")
    find(".dismiss").click()

    expect(find("#merch")).to_have_attribute("data-shop-state", "coming-soon")
    expect(find("#merch a[href^='http']")).to_have_count(0)
    for variant in ["pines", "eagle", "summit", "tee", "jersey"]:
        if variant not in ("tee", "jersey"):
            find(f"input[value='{variant}']").check()
        find(f"article[data-product='{variant}'] a").click()
        expect(find("dialog .product")).to_have_attribute("data-product", variant)
        find(".dismiss").click()
    expect(find("#merch .store-link")).to_have_count(0)
    page.evaluate("Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()}))")
    assert page.evaluate("document.body.scrollWidth <= innerWidth")

    find("a.flight").click()
    expect(find("canvas")).to_be_visible()
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    find("#throwBtn").click()
    page.wait_for_timeout(160)
    find("#clearBtn").click()
    page.wait_for_timeout(1900)
    expect(find("#stDist")).to_have_text("—")
    expect(find(".banner")).to_be_hidden()
    page.emulate_media(reduced_motion="reduce")
    find(".presets button").last.click()
    expect(find("#spv")).to_have_text("2")
    find("#sp").press("ArrowRight")
    expect(find("button[aria-pressed=true]")).to_have_count(0)
    find("#throwBtn").click()
    expect(find("#stDist")).not_to_have_text("—")
    previous = find("#stPin").inner_text()
    find("#pin").press("End")
    expect(find("#stPin")).not_to_have_text(previous)
    find("#clearBtn").click()
    expect(find("#stRes")).to_have_text("—")
    assert not failures, failures
    page.close()
    print(f"Passed {width}px")


def partial_store(browser):
    # Simulate partial inventory entirely in the test browser, with no orders.
    page = browser.new_page()
    source = Path(__file__).resolve().parents[1] / "assets" / "gear.js"
    js = source.read_text(encoding="utf-8")
    valid = "https://shop.parkeddiscgolf.net/products/example"
    js = js.replace("pines: ''", f"pines: '{valid}'")
    js = js.replace("eagle: ''", "eagle: 'https://shop.parkeddiscgolf.net.example.com/invalid'")
    js = js.replace("tee: ''", "tee: 'http://shop.parkeddiscgolf.net/insecure'")
    page.route("**/assets/gear.js", lambda route: route.fulfill(body=js, content_type="text/javascript"))
    page.goto(BASE)
    links = page.locator("#merch a.store-link")
    expect(links).to_have_count(0)
    page.locator("input[value='pines']").check()
    expect(links).to_have_attribute("href", valid)
    page.locator("input[value='eagle']").check()
    expect(links).to_have_count(0)
    page.close()
    print("Passed partial store and URL checks")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for width in [390, 1440]:
            check_page(browser, width)
        partial_store(browser)
        browser.close()
