AirMouse uses @mediapipe/tasks-vision 0.10.22-rc.20250304, distributed under Apache 2.0 (LICENSE). The JS bundle and SIMD and non-SIMD runtime files come from https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/ and its wasm directory.

hand.task is Google's MediaPipe Hand Landmarker float16 model, version 1, from https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task.

Serve .mjs as JavaScript and .wasm as application/wasm over HTTPS or localhost. Only the visitor's selected WebAssembly runtime and model load when camera access is granted.
