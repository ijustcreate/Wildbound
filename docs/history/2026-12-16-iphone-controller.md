# iPhone Pro Controller input (BUG-00381)

The player reported no input over Bluetooth. Web alpha .65 accepted a sustained simulated button. The game polled past short connection presses and excluded touch users from solo controller takeover. The physical cause remains unconfirmed.

With touch enabled, the landing screen also accepts a button held at connection. Start/+ takes over a solo touch explorer at character selection, in the free lobby or during normal play. Other buttons retain co-op entry. Disconnect clears stale press state.

Local web build `dist/web-alphav0.69/index.html` uses browser storage and modified source at `42689d83`, including unrelated workspace edits. No deployment or desktop changes to launchers. The existing duplicate owner and Safari gear bundle warnings remain.

30 focused tests and 1,786 runtime syntax checks passed. Run `node scripts/verify-mobile-landing.cjs dist/web-alphav0.69 --controller` with local Playwright. iPhone-sized WebKit passed sustained and brief entry, touch takeover at selection, co-op and subsequent character creation navigation. Physical Bluetooth, in-expedition takeover and the hosted release remain unverified.
