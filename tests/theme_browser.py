"""Kiểm giao diện sáng/tối trên trình duyệt với trang giả lập localhost."""
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ORIGIN = "http://127.0.0.1:8765"
THEME = (Path(__file__).resolve().parents[1] / "src" / "theme.js").read_text(encoding="utf-8")
OPTIONS = '<option value="system">Theo hệ thống</option><option value="light">Sáng</option><option value="dark">Tối</option>'
PAGE = f"""<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="">
<title>QA giao diện</title><main>
<label>Giao diện chính<select data-theme-select>{OPTIONS}</select></label>
<label>Giao diện phụ<select data-theme-select>{OPTIONS}</select></label>
</main><script src="/src/theme.js"></script></html>"""


def serve_fixture(route):
    if route.request.url == f"{ORIGIN}/":
        route.fulfill(status=200, content_type="text/html; charset=utf-8", body=PAGE)
    elif route.request.url == f"{ORIGIN}/src/theme.js":
        route.fulfill(status=200, content_type="text/javascript; charset=utf-8", body=THEME)
    else:
        route.abort()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    with browser.new_context(viewport={"width": 390, "height": 844}, color_scheme="light") as context:
        context.route("**/*", serve_fixture)
        page = context.new_page()
        root = page.locator("html")
        primary = page.get_by_label("Giao diện chính")
        secondary = page.get_by_label("Giao diện phụ")
        page.goto(ORIGIN)
        expect(root).to_have_css("color-scheme", "light")
        expect(primary).to_have_value("system")
        page.emulate_media(color_scheme="dark")
        expect(root).to_have_css("color-scheme", "dark")

        primary.select_option("light")
        expect(secondary).to_have_value("light")
        page.reload()
        expect(primary).to_have_value("light")
        expect(secondary).to_have_value("light")
        expect(root).to_have_css("color-scheme", "light")
        page.emulate_media(color_scheme="light")
        page.evaluate("""() => {
            window.qaMedia = matchMedia('(prefers-color-scheme: dark)');
            window.qaMedia.addEventListener('change', event => { window.qaDark = event.matches; });
        }""")
        page.emulate_media(color_scheme="dark")
        # Chờ sự kiện thật để kiểm lựa chọn tay sau khi hệ điều hành đổi màu.
        page.wait_for_function("window.qaDark === true")
        expect(root).to_have_css("color-scheme", "light")

        secondary.select_option("system")
        expect(primary).to_have_value("system")
        expect(root).to_have_css("color-scheme", "dark")
    browser.close()

print("PASS: Chromium 390px, theo hệ điều hành, giữ chế độ tay sau tải lại, đồng bộ hai bộ chọn.")
