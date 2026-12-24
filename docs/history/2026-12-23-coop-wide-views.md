# Two-player split-screen and private storage framing (December 23, 2026)

- Feedback: BUG-01211 and BUG-01212.
- Exactly two individual split-screen views use 75% of the existing camera zoom (including camera preview and driving). Shared camera framing and three/four-player layouts are unchanged. Both players retain their pane ownership and the normal zoom smoothly returns after merging.
- Two-player private storage canvases use the available width of their owner’s half, up to 760 CSS px with margins. The single remaining world player uses the actual storage panel bounds instead of the older fixed rail. Both rooms remain separate when open together. Paired shop/backdrop layouts and solo storage sizing retain existing behavior.
- Validation: 34 targeted Node regressions; actual muted Electron boot and 36 checks covering split/reunion, real portal and room entry/exit, left/right isolation, room scale, and compact viewport. Capture evidence is under `test-output/coop-wide-views/`. Three/four players and shared framing are checked via focused unit regressions; physical controller play not manually observed.
