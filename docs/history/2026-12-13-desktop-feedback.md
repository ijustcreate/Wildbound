# Wildbound desktop feedback and tasks · alphav0.41

The prior desktop game lacked the browser playtest form and the standalone copied tracker had sample records in browser storage. The developer console now exposes a persistent movable launcher toggle and a catalogue button. The local site, Electron and task commands use one per-user catalogue outside the checkout. Game screenshots require an explicit click. See [usage and build instructions](../../feedback/README.md). The original file clears its isolated preview keys on next load. Browser URL policy prevented refreshing the already open file tab. Its cleanup logic passed an isolated storage test.

The four assignments are recorded as BUG-00001 through BUG-00004. Future tasks follow AGENTS.md. No production data, saves or public endpoints were changed.

Built with scripts/package.cjs from modified source at 39f32ce278a4057dea6d8e0bf4afa95a1cc7ac39 on Wildbound_worlds. Verified the normal-profile shortcut Wildbound (alphav0.41).lnk targets Play Wildbound.cmd with -BuildDirectory "dist\alphav0.41\Wildbound-win32-x64". The executable metadata, manifest and launcher --check agree.

Muted Electron source and packaged --feedback-smoke-test passed toggle, three forms, screenshot, status, reload and catalogue checks with isolated data. Four targeted Node checks passed. No physical controller test. The wider Node suite passed 3,110 of 3,131. The 21 failures below were outside the tracker tests. No baseline comparison or fixes to those systems were performed.

- tests\banshee-queen.test.mjs:54:1
- tests\combat-workshop.test.mjs:21:1
- tests\hogwarts-balcony-travel.test.mjs:52:1
- tests\loot-art.test.mjs:28:1
- tests\necromancer.test.mjs:47:1
- tests\night-integration.test.mjs:17:1
- tests\night-integration.test.mjs:29:1
- tests\night-rigs.test.mjs:30:33
- tests\night-rigs.test.mjs:94:1
- tests\practice-world-updates.test.mjs:36:1
- tests\spider-polish.test.mjs:77:1
- tests\succubus.test.mjs:120:1
- tests\temple.test.mjs:18:1
- tests\train-gameplay.test.mjs:17:1
- tests\train-gameplay.test.mjs:68:1
- tests\villa-garden.test.mjs:52:1
- tests\warlock-robot-companions.test.mjs:21:1
- tests\warlock-robot-companions.test.mjs:43:1
- tests\winter-update.test.mjs:43:1
- tests\winter-update.test.mjs:44:1
- tests\xp-loot.test.mjs:9:1
