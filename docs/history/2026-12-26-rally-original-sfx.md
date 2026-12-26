# Wildbound Rally original cabinet sound effects

Source-only polish in Alpha270 staging; no package/deployment. Local feedback BUG-01264.

- Original short 370 Hz low countdown beeps at 3, 2 and 1; 780 Hz high cue at GO. Envelope/taper and harmonic shaping, no song or external recordings.
- Low filtered engine hum: two bounded oscillator voices, profile-dependent sedan/heavy/hover tuning, dynamic smoothed pitch, filter and amplitude following race speed, boost and offroad state. Tiny locally synthesized noise + descending mechanical thump on a new collision counter; softer bump, slightly longer barrier impact. No repeated playback for an unchanged collision count.
- app.mjs binds the existing GameAudio SFX mixer instance, preserving master/SFX/enable/night controls. Shared context and output bus, no parallel master mixer during normal play. Per-owner attenuation balances concurrent boards. Isolated cabinet tests may use a reference-counted fallback context which reads the same persisted preferences; no context when unavailable, no output if disabled.
- Rally engine has only import, per-instance helper, start/unlock, state observation and dispose hooks. Cup results, physics, saves, input mapping and native car art untouched. Paused, finished, hidden, exiting or disposed board stops the owned oscillators, transient voices and disconnects nodes; no world mixer shutdown. Resume or restored snapshot does not replay prior countdown or contacts. Gesture handling only on current cabinet document, aborts on dispose.

## Verification
- node --test tests/felix-arcade-rally-audio.test.mjs : 4/4 using fake audio graph, no audio output; exact low/low/low/high once, pitch changes and distinct vehicle timbre, collision dedup, pause/finish/mute/visibility/old snapshot behavior, shared fallback refcount/owner attenuation, no AudioContext and zero volume safety.
- node --check app.mjs and src/felix-arcade-rally.mjs pass.
- Muted real Electron (window.webContents.setAudioMuted(true) before load, disposable profile) tests/verify-rally-audio-native.cjs : 9/9, zero renderer errors. Report test-output/rally-audio-native/report.json. Starts existing GameAudio bus in actual Rally cabinet, four real buffer starts, two oscillators, pauses/stops, resumes with fresh bounded graph and no duplicate countdown, exits while world mixer context remains running, respects actual mixer mute. No sound audition during tests; subjective sound character and physical controller hardware require user playtest.
