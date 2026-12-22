# Natural victory shout — BUG-01066

Replaced the active robotic victory recording with a newly generated stock neural
voice saying `Wildbound!`. Both classic `beginSeal` and the held homestead finale
already route through `wildboundCall`; their timing and victory rewards are unchanged.
The cue now loads `assets/sfx/wildbound-victory-shout.wav` at fixed pitch, retaining
SFX volume, master mute, priority, cooldown and single-voice behavior.

The Descript connector repeatedly returned authentication retry responses, so the
voice was generated with edge-tts 7.4.2 / en-US-GuyNeural, +12% rate, +4Hz pitch.
Only the word Wildbound was submitted. Provenance and the distinction from the
CC0 library recordings are in assets/sfx/CREDITS.md. No runtime network dependency.

Review/correction passes:
- Raw take measured 1.872 seconds with excess leading/trailing silence.
- Trimmed to 0.807875 seconds with consonant padding and short endpoint fades;
  balanced peak to 0.78, 24 kHz mono 16-bit WAV (38,822 bytes).
- Refinement: disabled the mixer's random pitch variation for intelligible,
  consistent speech. Original WAV retained; no layered echo or vocoder applied.

Checks: `scripts/verify-victory-shout.cjs` passed 19 assertions in hidden muted
Electron with a temporary isolated profile. Covers real decode and Web Audio
playback, peak/headroom, full sample duration, rate, cooldown, SFX/master/global
mute, gain scheduling and one shout from each victory path. First test attempt
assumed a progressing audio clock in muted Electron; corrected to observe the
actual AudioParam scheduling calls. Final pass succeeded.

41/41 adaptive-audio-overhaul and homestead-board tests passed. Changed scripts
and sound-bank syntax checks passed. Scoped diff whitespace check passed with
CRLF-aware settings; unrelated concurrent changes have separate whitespace issues.

Limits: subjective listening quality and pronunciation are not verified by the
audio-capability-limited agent. User listening approval is pending. Source-only
on Wildbound_worlds, base a4561b1d2da885ef2d025831ace0fffbaa6617e3, modified source.
No package/version allocation, launcher or shortcut changes, commit or push.
Normal and preview saves untouched. Concurrent source edits, including the fox
sound-bank family entry, preserved. Rebuild required before packaged desktop play.
