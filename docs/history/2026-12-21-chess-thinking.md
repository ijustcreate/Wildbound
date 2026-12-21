# Chess Teacher free play (BUG-00968)

Modified Wildbound_worlds source based on f9394947. No package, launcher change or commit. Isolated muted Electron test profile only.

The old card suggested a capture by victim value and kept the rival monologue beside a separate instruction. Free play now shows one question. Think out loud defaults off, respects saved preferences and clears after the rival moves in free play. Scripted openings retain their directions. Selecting a piece and pointing at a legal square or moving board focus previews consequences without playing.

Review found that the first development prompt assumed a second target and the options heading could mismatch a departed lesson. Replaced the prompt with a comparison and matched the heading to the opening. A second pass compares mobility and checks whether a candidate permits immediate mate. Material prompts consider a legal recapture, not an exhaustive search. Touch retains tap-to-move.

70 chess tests passed. The Electron check waits for the resized window to settle before comparing painted shadows, after a stale capture failed at 1280. Coverage includes controller input simulation, preview without committing, small windows, saved settings, replay and opening departures. No physical controller or touch device tested.
