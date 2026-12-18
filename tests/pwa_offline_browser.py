"""Nghiệm thu PWA ngoại tuyến bằng Chromium và bản build cục bộ."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class FixtureHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/fixture.html":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(b"<!doctype html><title>Local QA fixture</title>")
        else:
            super().do_GET()


def main():
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "sw.js").is_file(), "Chạy node scripts/build-pages.mjs trước"
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(FixtureHandler, directory=str(dist)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    origin = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            with browser.new_context(viewport={"width": 390, "height": 844}) as context:
                page = context.new_page()
                page.goto(f"{origin}/fixture.html", timeout=10_000)
                page.evaluate("() => { window.qaInstall = navigator.serviceWorker.register('/sw.js'); }")
                page.wait_for_function("Boolean(navigator.serviceWorker.controller)", timeout=10_000)
                # Chromium có thể không áp dụng offline của trang cho fetch trong worker.
                # Đóng máy chủ thử để chính fetch() trong worker mất kết nối.
                server.shutdown()
                thread.join()
                server.server_close()
                response = page.goto(f"{origin}/app.html", timeout=10_000)
                assert response is not None and response.from_service_worker, "Phải do service worker xử lý"
                assert response.status == 503, response.status
                assert response.headers.get("cache-control") == "no-store", response.headers
                expect(page.get_by_role("heading", name="Bạn đang ngoại tuyến")).to_be_visible()
                assert page.evaluate("""async () => {
                    for (const key of await caches.keys()) {
                        if ((await (await caches.open(key)).keys()).some(req => req.url.endsWith('/app.html')))
                            return false;
                    }
                    return true;
                }"""), "Không được lưu HTML của ứng dụng vào Cache Storage"
            browser.close()
    finally:
        if thread.is_alive():
            server.shutdown()
            thread.join()
            server.server_close()
    print("PASS: Chromium 390px ngoại tuyến trả 503/no-store từ service worker; không cache HTML.")


if __name__ == "__main__":
    main()
