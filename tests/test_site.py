"""End-to-end test of the birthday site: walks the whole story like she would."""
import sys, os, json
from playwright.sync_api import sync_playwright

URL = "http://localhost:5173/"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(OUT, exist_ok=True)

results = []
def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail else ""))

def run(label, viewport, mobile):
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        ctx = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile, device_scale_factor=1)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.on("pageerror", lambda e: errors.append("JS: " + str(e)))
        failed = []
        page.on("requestfailed", lambda r: failed.append(r.url))
        page.on("response", lambda r: r.status >= 400 and failed.append(f"{r.status} {r.url}"))

        shot = lambda n: page.screenshot(path=os.path.join(OUT, f"{label}-{n}.png"))
        visible = lambda sel: page.locator(sel).is_visible()
        active = lambda: page.evaluate("document.querySelector('.stage.active')?.id")

        page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("!!(window.THREE && window.gsap && window.St && window.openGallery && typeof composer !== 'undefined')", timeout=60000)
        page.wait_for_function("ytReady || ytFailed", timeout=30000)
        page.wait_for_timeout(1500)
        check(f"[{label}] libraries loaded", page.evaluate("!!(window.THREE && window.gsap && window.St && window.openGallery && composer)"))
        check(f"[{label}] page fits width (no sideways scroll)", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        shot("0-gift")

        # 0 -> gift (double tap on purpose)
        page.click("#stage-gift", position={"x": viewport["width"] // 2, "y": viewport["height"] // 2})
        page.click("#stage-gift", position={"x": viewport["width"] // 2, "y": viewport["height"] // 2})
        page.wait_for_timeout(800)
        check(f"[{label}] gift hints hide on open", not page.evaluate("getComputedStyle(document.querySelectorAll('#stage-gift .hint')[1]).visibility === 'visible' && +getComputedStyle(document.querySelectorAll('#stage-gift .hint')[1]).opacity > 0.1"))
        page.wait_for_function("document.querySelector('.stage.active')?.id === 'stage-hello'", timeout=8000)
        check(f"[{label}] hello shows name", "Happy birthday, Love" in page.inner_text("#title").replace("\n", " "))
        # tap message to skip typing, then wish button appears
        page.click("#greeting")
        page.wait_for_selector("#toCake", state="visible", timeout=6000)
        check(f"[{label}] music started", page.evaluate("Music.mode") in ("yt", "synth", "file"), page.evaluate("Music.mode"))
        shot("1-hello")

        # 2 cake (double tap on purpose)
        page.click("#toCake"); page.evaluate("document.querySelector('#toCake').click()")
        page.wait_for_function("document.querySelector('.stage.active')?.id === 'stage-cake'", timeout=5000)
        page.wait_for_timeout(1200)
        shot("2-cake")
        page.click("#blowBtn")
        page.wait_for_selector("#toReasons", state="visible", timeout=5000)
        page.wait_for_timeout(1200)
        check(f"[{label}] candles go out", page.evaluate("flames.every(f => f.userData.out)"))
        shot("2b-wish")

        # 3 reasons
        page.click("#toReasons")
        page.wait_for_function("document.querySelector('.stage.active')?.id === 'stage-reasons'", timeout=5000)
        page.wait_for_timeout(1500)
        check(f"[{label}] only one screen showing", page.evaluate("document.querySelectorAll('.stage.active').length") == 1)
        cards = page.locator(".card")
        for i in range(cards.count()):
            cards.nth(i).click()
        page.wait_for_timeout(1000)
        check(f"[{label}] all reason cards flip", page.locator(".card.flipped").count() == 6)
        check(f"[{label}] reasons fit on screen", page.evaluate("document.querySelector('#toMemories').getBoundingClientRect().bottom <= innerHeight + 1"))
        shot("3-reasons")

        # 4 memories
        page.click("#toMemories")
        page.wait_for_function("document.querySelector('.stage.active')?.id === 'stage-memories'", timeout=5000)
        page.wait_for_timeout(1200)
        r1 = page.evaluate("carRot"); page.wait_for_timeout(800); r2 = page.evaluate("carRot")
        check(f"[{label}] photo ring spins", r2 > r1, f"{r1:.1f} -> {r2:.1f}")
        try:  # photos can take a few seconds over the internet
            page.wait_for_function("[...document.querySelectorAll('#carousel img')].filter(i => i.naturalWidth > 0).length === 12", timeout=20000)
        except Exception:
            pass
        check(f"[{label}] all 12 photos load", page.evaluate("[...document.querySelectorAll('#carousel img')].filter(i => i.naturalWidth > 0).length") == 12)
        box = page.locator("#carouselWrap").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        before = page.evaluate("carRot")
        page.mouse.move(cx - 100, cy); page.mouse.down(); page.mouse.move(cx + 80, cy, steps=8); page.mouse.up()
        check(f"[{label}] dragging turns the ring", abs(page.evaluate("carRot") - before) > 30)
        shot("4-memories")
        # tap the front photo -> full-screen viewer
        page.wait_for_timeout(300)
        page.evaluate("carVel = 0"); page.wait_for_timeout(400); page.evaluate("carVel = 0")
        pt = page.evaluate("""(() => { const w = document.querySelector('#carouselWrap').getBoundingClientRect(); const mx = w.left + w.width/2;
            const imgs = [...document.querySelectorAll('#carousel img')].map(i => [i, i.getBoundingClientRect()])
              .filter(([i, r]) => r.width > 40 && document.elementFromPoint(r.left + r.width/2, r.top + r.height/2) === i).map(([i, r]) => r);
            imgs.sort((a, b) => Math.abs(a.left + a.width/2 - mx) - Math.abs(b.left + b.width/2 - mx));
            const r = imgs[0]; return [r.left + r.width/2, r.top + r.height/2]; })()""")
        page.mouse.click(pt[0], pt[1])
        page.wait_for_timeout(1500)
        check(f"[{label}] tapping a photo opens it full-screen", visible(".pswp"))
        shot("4b-photo")
        page.keyboard.press("Escape"); page.wait_for_timeout(800)

        # 5 letter -> book
        page.click("#toLetter")
        page.wait_for_function("document.querySelector('.stage.active')?.id === 'stage-letter'", timeout=5000)
        page.wait_for_timeout(1800)
        shot("5-envelope")
        page.focus("#envelope"); page.keyboard.press("Enter")
        page.wait_for_selector("#bookNav", state="visible", timeout=6000)
        page.wait_for_timeout(1500)
        check(f"[{label}] envelope opens into the book", visible("#bookWrap"))
        shot("5b-book")
        c1 = page.inner_text("#pageCount")
        page.click("#nextPage"); page.wait_for_timeout(1400)
        c2 = page.inner_text("#pageCount")
        check(f"[{label}] next page turns", c1 != c2, f"{c1} -> {c2}")
        shot("5c-page")
        check(f"[{label}] whole message is in the book", "I love you endlessly" in page.text_content("#book") and "miles apart" in page.text_content("#book"))
        check(f"[{label}] progress shows last step", page.get_attribute("#progress", "aria-label") == "Step 5 of 5")

        # outside sites (YouTube tracking, fonts) sometimes drop requests; only our own code and files count
        real_errors = [e for e in errors if not e.startswith("Failed to load resource")]
        check(f"[{label}] no JavaScript errors", not real_errors, "; ".join(real_errors[:3]))
        from urllib.parse import urlparse
        local_fail = [f for f in failed if urlparse(f.split(" ")[-1]).hostname in ("localhost", "127.0.0.1")]
        check(f"[{label}] no missing files", not local_fail, "; ".join(local_fail[:3]))
        browser.close()

run("desktop", {"width": 1280, "height": 800}, False)
run("phone", {"width": 390, "height": 844}, True)

bad = [r for r in results if not r[1]]
print(f"\n{len(results) - len(bad)}/{len(results)} checks passed")
sys.exit(1 if bad else 0)
