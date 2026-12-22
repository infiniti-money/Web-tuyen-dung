import os
import signal
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.environ.get("HYJOBS_URL", "http://127.0.0.1:8765/app.html")
ARTIFACTS = Path(os.environ.get("UI_ARTIFACT_DIR", "qa-browser-artifacts"))
ARTIFACTS.mkdir(parents=True, exist_ok=True)

def run():
    devices = [
        ("iphone", 390, 844, 3),
        ("ipad", 1024, 1366, 2),
    ]
    with sync_playwright() as p:
        webkit = p.webkit.launch()
        try:
            for name, width, height, scale in devices:
                context = webkit.new_context(
                    viewport={"width": width, "height": height},
                    device_scale_factor=scale,
                    is_mobile=True,
                    has_touch=True,
                    service_workers="allow"
                )
                page = context.new_page()
                try:
                    response = page.goto(BASE, wait_until="domcontentloaded")
                    assert response and response.status == 200
                    page.locator("a.skip-link").wait_for()
                    page.keyboard.press("Tab")
                    assert page.evaluate("document.activeElement.classList.contains('skip-link')")
                    assert page.get_by_role("navigation", name="Điều hướng chính").is_visible()
                    manifest = page.evaluate("""async () => {
                      const response = await fetch('./manifest.webmanifest');
                      return response.json();
                    }""")
                    assert manifest["display"] == "standalone"
                    assert manifest["lang"] == "vi"
                    registration = page.evaluate("""async () => {
                      const reg = await navigator.serviceWorker.register('./sw.js', {scope:'./'});
                      await navigator.serviceWorker.ready;
                      return {scope:reg.scope, state:reg.active && reg.active.state};
                    }""")
                    assert registration["state"] == "activated"
                    page.reload(wait_until="domcontentloaded")
                    page.wait_for_function("!!navigator.serviceWorker.controller")
                    page.screenshot(path=str(ARTIFACTS / f"webkit-{name}-pwa.png"), full_page=True)
                finally:
                    context.close()
        finally:
            webkit.close()

        chromium = p.chromium.launch()
        context = chromium.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            service_workers="allow"
        )
        page = context.new_page()
        try:
            index_url = BASE.rsplit("/", 1)[0] + "/index.html"
            response = page.goto(index_url, wait_until="domcontentloaded")
            assert response and response.status == 200
            page.evaluate("""async () => {
              await navigator.serviceWorker.register('./sw.js', {scope:'./'});
              await navigator.serviceWorker.ready;
            }""")
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function("!!navigator.serviceWorker.controller")
            assert page.evaluate("!!navigator.serviceWorker.controller")
            page.set_extra_http_headers({"Cache-Control": "no-cache"})
            pid_file = os.environ.get("HYJOBS_HTTP_SERVER_PID_FILE")
            if pid_file and Path(pid_file).is_file():
                server_pid = int(Path(pid_file).read_text().strip())
                os.kill(server_pid, signal.SIGTERM)
                time.sleep(0.25)
            cdp = context.new_cdp_session(page)
            cdp.send("Network.enable")
            cdp.send("Network.clearBrowserCache")
            page.evaluate("async () => Promise.all((await caches.keys()).map(key => caches.delete(key)))")
            assert page.evaluate("!!navigator.serviceWorker.controller")
            context.set_offline(True)
            offline = page.goto(BASE, wait_until="domcontentloaded")
            assert offline is not None, "Điều hướng offline không trả response"
            assert offline.status == 503, f"HTTP offline mong đợi 503, nhận {offline.status}; từ Service Worker: {offline.from_service_worker}"
            assert page.get_by_role("heading", name="Bạn đang ngoại tuyến").is_visible()
            page.screenshot(path=str(ARTIFACTS / "chromium-iphone-offline.png"), full_page=True)
        finally:
            context.close()
            chromium.close()

if __name__ == "__main__":
    run()
    print("WebKit iPhone/iPad viewport, PWA và bàn phím; Chromium offline fallback PASS. Không thay thế Safari/VoiceOver thiết bị thật.")
