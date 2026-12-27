# Wilds Duel — strike anatomy, jumps and footsies (2026-12-27)

The actual native fighter rig formerly built elbows and knees from absolute offsets, producing visibly curved punches and broken-looking kick silhouettes. Strikes now use shoulder/hip-relative joint placement, staged windup, extension and recovery, planted support feet and ankle-aligned boots. The active strike boxes follow the new shoulder-height punch and rising uppercut paths. All six existing fighters and both facings retain their individual palettes and combat profiles.

Down + heavy punch now directly selects the rising uppercut, even with a recent directional input history. Jump edges are buffered for 145 ms through brief unavailable moments, without cancelling committed attacks or causing held-input repeat jumps. CPU opponents approach a bounded destination, pause, backstep, and take deliberate openings rather than continuously mashing forward; easier CPU blocking remains intentionally infrequent.

Verification on exact base aca09126f1b5c9e923d2e7be363683e3cebedf82:
- All 30 existing focused Node tests plus five new strike/jump/AI tests passed.
- Native painter review: six fighters, sixteen moves, nine sampled phase frames; mirrored active strikes inspected, no missing pose or browser errors.
- The actual cabinet passed keyboard and Xbox-style controller input checks in desktop and portrait Chromium: direct uppercut, responsive jump and low roundhouse. An isolated Electron verifier is included for the release machine; Electron execution was not claimed for the cloud review.
- No changes to saves, cabinet routing, or sound.
