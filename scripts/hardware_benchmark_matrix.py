#!/usr/bin/env python3
"""Hardware Benchmark Matrix (Software WebGL2 + CPU Throttling Emulation).

Measures cold load latency, JS heap footprint, and sustained FPS across
Campaign Map, Living Capital, and 3D Battle under:
  1) Desktop Baseline (1x CPU, 1280x720)
  2) Low-End 8 GB iGPU Emulation (4x CPU throttle, SwiftShader WebGL2, 1280x720)

Outputs verification/hardware-benchmark.json and docs/production/HARDWARE_BENCHMARK_REPORT.md.
"""
from __future__ import annotations

import json
import threading
import time
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def measure_fps(page, duration_ms: int = 1200) -> dict:
    return page.evaluate(
        """(ms) => new Promise(resolve => {
            const deltas = [];
            let last = performance.now();
            const start = last;
            function step(now) {
                deltas.push(now - last);
                last = now;
                if (now - start >= ms) {
                    const avgMs = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
                    const sorted = deltas.slice().sort((a, b) => a - b);
                    const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || avgMs;
                    const memMB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024)) : null;
                    resolve({
                        frames: deltas.length,
                        avgFrameMs: Number(avgMs.toFixed(2)),
                        p95FrameMs: Number(p95Ms.toFixed(2)),
                        fps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
                        jsHeapMB: memMB
                    });
                    return;
                }
                requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        })""",
        duration_ms,
    )


def run_profile(browser, base_url: str, name: str, cpu_rate: int, gfx_quality: str) -> dict:
    context = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    cdp = context.new_cdp_session(page)
    if cpu_rate > 1:
        cdp.send("Emulation.setCPUThrottlingRate", {"rate": cpu_rate})

    t0 = time.perf_counter()
    page.goto(base_url, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_function("document.querySelectorAll('#start-faction option').length >= 44", timeout=45000)
    cold_load_ms = round((time.perf_counter() - t0) * 1000)

    page.evaluate(f"localStorage.setItem('crown-of-nations.gfx-quality', '{gfx_quality}')")
    page.click("#start-new")
    page.wait_for_timeout(400)
    campaign_metrics = measure_fps(page, 1200)

    # Living Capital
    page.click("#capital-nav")
    page.locator("#hometown-screen").wait_for(state="visible", timeout=15000)
    page.wait_for_timeout(300)
    capital_metrics = measure_fps(page, 1000)
    page.keyboard.press("Escape")

    # 3D Battle
    if page.locator(".map-options").get_attribute("open") is None:
        page.locator(".map-options > summary").click()
    t_b0 = time.perf_counter()
    page.click("#battle-showcase")
    page.locator("#battle-screen").wait_for(state="visible", timeout=25000)
    page.wait_for_function("globalThis.__activeBattle?.ctx?.modelsReady === true", timeout=35000)
    battle_load_ms = round((time.perf_counter() - t_b0) * 1000)
    page.click("#battle-start")
    page.wait_for_timeout(300)
    battle_metrics = measure_fps(page, 1200)
    page.click("#battle-retreat")
    page.locator("#battle-return").wait_for(state="visible", timeout=15000)
    page.click("#battle-return")
    page.locator("#battle-screen").wait_for(state="hidden", timeout=15000)

    context.close()
    return {
        "profile": name,
        "cpuThrottleRate": cpu_rate,
        "graphicsQuality": gfx_quality,
        "coldLoadMs": cold_load_ms,
        "battleTransitionMs": battle_load_ms,
        "campaign": campaign_metrics,
        "capital": capital_metrics,
        "battle3d": battle_metrics,
        "errors": errors,
        "pass": (
            len(errors) == 0
            and cold_load_ms < 15000
            and battle_load_ms < 20000
            and (battle_metrics.get("jsHeapMB") or 0) < 1600
        ),
    }


def main() -> None:
    ThreadingHTTPServer.request_queue_size = 128
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"

    try:
        with sync_playwright() as p:
            flags = [
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--enable-unsafe-swiftshader",
                "--enable-webgl",
                "--use-gl=angle",
                "--use-angle=swiftshader",
            ]
            chrome = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
            kw = {"headless": True, "args": flags}
            if chrome.exists():
                kw["executable_path"] = str(chrome)
            browser = p.chromium.launch(**kw)

            results = [
                run_profile(browser, base, "Desktop Baseline (SwiftShader 1x CPU)", 1, "medium"),
                run_profile(browser, base, "Low-End 8GB iGPU Emulation (SwiftShader 4x CPU)", 4, "low"),
            ]
            browser.close()
    finally:
        server.shutdown()

    out = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "environment": "Headless Chromium + SwiftShader Software WebGL2 (CDP CPU Throttling Emulation)",
        "caveat": "Physical Windows 8 GB integrated-GPU & macOS M3 native Electron runs remain external hardware validation steps.",
        "ok": all(r["pass"] for r in results),
        "profiles": results,
    }
    (ROOT / "verification").mkdir(exist_ok=True)
    (ROOT / "verification" / "hardware-benchmark.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")

    lines = [
        "# Hardware Benchmark Matrix — Reign 1450",
        "",
        f"Generated: `{out['generatedAt']}`",
        f"Environment: `{out['environment']}`",
        "",
        f"> **Scope Note:** {out['caveat']}",
        "",
        "| Profile | Cold Load | Battle Load | Campaign FPS (Heap) | Capital FPS (Heap) | 3D Battle FPS (Heap) | Status |",
        "|---|---:|---:|---:|---:|---:|---|",
    ]
    for r in results:
        c, h, b = r["campaign"], r["capital"], r["battle3d"]
        lines.append(
            f"| {r['profile']} | {r['coldLoadMs']} ms | {r['battleTransitionMs']} ms | "
            f"{c['fps']} fps ({c['jsHeapMB']} MB) | {h['fps']} fps ({h['jsHeapMB']} MB) | "
            f"{b['fps']} fps ({b['jsHeapMB']} MB) | {'PASS' if r['pass'] else 'FAIL'} |"
        )
    (ROOT / "docs" / "production" / "HARDWARE_BENCHMARK_REPORT.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("HARDWARE BENCHMARK MATRIX:", "PASS" if out["ok"] else "FAIL")
    for r in results:
        print(
            f" - {r['profile']}: load={r['coldLoadMs']}ms, battle={r['battleTransitionMs']}ms, "
            f"fps(map/cap/3d)={r['campaign']['fps']}/{r['capital']['fps']}/{r['battle3d']['fps']}, "
            f"heap={r['battle3d']['jsHeapMB']}MB, errors={len(r['errors'])}"
        )


if __name__ == "__main__":
    main()
