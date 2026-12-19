import unittest
from html.parser import HTMLParser
from pathlib import Path


class LandingParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_body = False
        self.tags = []

    def handle_starttag(self, tag, attrs):
        if tag == "body":
            self.in_body = True
        elif self.in_body:
            self.tags.append((tag, dict(attrs)))


class LandingKeyboardTest(unittest.TestCase):
    def test_first_keyboard_link_reaches_focusable_main_landmark(self):
        html = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8")
        page = LandingParser()
        page.feed(html)
        tag, link = page.tags[0]
        self.assertEqual(tag, "a")
        self.assertEqual(link["class"], "skip-link")
        target = link["href"].removeprefix("#")
        self.assertEqual(link["href"], f"#{target}")
        self.assertTrue(target)
        matches = [(tag, attrs) for tag, attrs in page.tags if attrs.get("id") == target]
        self.assertEqual(len(matches), 1)
        self.assertEqual(matches[0][0], "main")
        self.assertEqual(matches[0][1].get("tabindex"), "-1")
        self.assertIn("Chuyển đến nội dung chính", html)


def browser_case():
    from playwright.sync_api import expect, sync_playwright

    html = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8")
    url = "http://127.0.0.1:8765/"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for width in [390, 1440]:
            with browser.new_context(viewport={"width": width, "height": 844}) as context:
                def serve(route):
                    if route.request.url == url:
                        route.fulfill(status=200, content_type="text/html; charset=utf-8", body=html)
                    else:
                        route.abort()
                context.route("**/*", serve)
                page = context.new_page()
                page.goto(url)
                link = page.get_by_role("link", name="Chuyển đến nội dung chính")
                page.keyboard.press("Tab")
                expect(link).to_be_focused()
                expect(link).to_be_in_viewport()
                page.keyboard.press("Enter")
                expect(page.locator("main")).to_be_focused()
                assert page.url.endswith("#noi-dung-chinh")
                print(f"PASS {width}px: Tab nhìn thấy liên kết, Enter chuyển trọng tâm đến nội dung chính.")
        browser.close()


if __name__ == "__main__":
    import sys
    if "--browser" in sys.argv:
        browser_case()
    else:
        unittest.main()
