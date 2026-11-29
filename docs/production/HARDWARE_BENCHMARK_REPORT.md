# Hardware Benchmark Matrix — Reign 1450

Generated: `2026-11-29T05:10:15.539757+00:00`
Environment: `Headless Chromium + SwiftShader Software WebGL2 (CDP CPU Throttling Emulation)`

> **Scope Note:** Physical Windows 8 GB integrated-GPU & macOS M3 native Electron runs remain external hardware validation steps.

| Profile | Cold Load | Battle Load | Campaign FPS (Heap) | Capital FPS (Heap) | 3D Battle FPS (Heap) | Status |
|---|---:|---:|---:|---:|---:|---|
| Desktop Baseline (SwiftShader 1x CPU) | 5210 ms | 2134 ms | 29.7 fps (58 MB) | 22.8 fps (37 MB) | 1.7 fps (310 MB) | PASS |
| Low-End 8GB iGPU Emulation (SwiftShader 4x CPU) | 1989 ms | 6232 ms | 56.2 fps (60 MB) | 54.2 fps (94 MB) | 8.3 fps (293 MB) | PASS |
