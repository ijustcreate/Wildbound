# Wildbound web walk and run

In the previous browser build the compact run could rotate a boot past 110 degrees. The browser could also keep the archived eight-frame run when engine math produced slightly different retargeted keys. The stock walk and run now use a common forward knee plane. The run has a shorter reach and less swing-foot lift. The matching travel distance still drives the animation cycle.

Stock sole pitch is applied in screen space, including during gradual direction changes and transitions between standing, walking, and running. Authored clips and ankle overrides keep their existing route.

To fit the numbered release on Pages, repeated PNGs in the hosted archive were losslessly recompressed with the original PNG metadata and identical decoded pixels. The playable archive URLs are preserved.

The clean source commit for web build `alphav0.6` is `3682f219f47c1f5c92accfafd8a03ef9311ef75d`. Pages commit `0763221270fc2ab7da493e6a553ba011fab473cc` carries the build. All 34 focused checks passed. Muted Electron rendered 592 poses across 22 characters. An iPhone 13 WebKit session showed the old eight-frame run crossing behind the hip-to-ankle line. All sampled knees stayed forward on the new walk and run, with maximum rendered boot roll of 18 and 25 degrees respectively. The staged Alpha and numbered release both booted in the same viewport.

The branch-based Pages deploy timed out while syncing. Pages now uses the workflow on `gh-pages`, which retains the same archive and gives the sync up to 30 minutes. Commit `dc7fa2b0c07bd217056d1c81d767f92d770e7bd5` deployed successfully in run `48717498160`.
