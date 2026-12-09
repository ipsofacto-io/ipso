# Rive scenes

Drop a `.riv` file next to this note. The page already names the artboard and the state machine, so the file needs no code change. Until the file is there, or when the reader prefers reduced motion, the page shows the SVG fallback.

The runtime loads `@rive-app/canvas/rive.wasm` from this origin and sets `RuntimeLoader.setWasmFallbackUrl(null)`. It does not fetch a runtime from any other host.

| File | Artboard | State machine | Inputs |
| --- | --- | --- | --- |
| `pipeline.riv` | Pipeline | Flow | `phase` number, 0 record, 1 compiler, 2 gate |
| `terminal.riv` | Terminal | Steps | `step` number, 0 install, 1 init, 2 check |
| `hook.riv` | Hook | Guard | `blocked` boolean |
| `timeline.riv` | Timeline | Scrub | `validAt` and `knownAt` numbers, matching the scrubber indexes |
| `scope.riv` | Scope | Waiver | `waived` boolean |

Each file is one artboard and one state machine. Inputs use those names. The component reads `file`, `artboard`, and `stateMachine` from the page.
