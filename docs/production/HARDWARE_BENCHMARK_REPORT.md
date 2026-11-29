# Hardware Benchmark Matrix — Reign 1450

Generated: `2026-11-29T04:52:40.034432+00:00`
Environment: `Headless Chromium + SwiftShader Software WebGL2 (CDP CPU Throttling Emulation)`

> **Scope Note:** Physical Windows 8 GB integrated-GPU & macOS M3 native Electron runs remain external hardware validation steps.

| Profile | Cold Load | Battle Load | Campaign FPS (Heap) | Capital FPS (Heap) | 3D Battle FPS (Heap) | Status |
|---|---:|---:|---:|---:|---:|---|
| Desktop Baseline (SwiftShader 1x CPU) | 13553 ms | 5776 ms | 2.5 fps (55 MB) | 1.4 fps (94 MB) | 0.4 fps (280 MB) | PASS |
| Low-End 8GB iGPU Emulation (SwiftShader 4x CPU) | 3589 ms | 8056 ms | 44.4 fps (59 MB) | 28.7 fps (93 MB) | 3.2 fps (260 MB) | PASS |
