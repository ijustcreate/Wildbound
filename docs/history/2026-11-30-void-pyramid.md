# Void Pyramid

The northern desert has an exposed pyramid in the Twilight Realm. Its masonry rotates above a fixed southern arch, with a pulse of violet light at the top. A broad quicksand ring slows and sinks grounded explorers. The safe shore and the raised entrance are outside the sand. The original surface landmark keeps its buried appearance.

Fly from the southern shore and use Interact at the open arch. A broom, wearable flight wings, or the Astral Steed’s held jump can cross the inner rim. The entrance sets the traveler down in the chamber. The southern stairs return them to dry ground beyond the ring. The chamber has its own minimap and a sealed inner gate for future expansion. Travel is scoped to the explorer, and a checkpoint can restore the Twilight chamber. Returning to ordinary reality from inside it places the explorer on the exterior shore.

## Verification

Twenty-three focused Node tests passed. The exact package passed 21 muted Electron checks with zero renderer errors. These exercised the sand, blocked ordinary movement, three flight methods, normal entry and exit inputs, the chamber map, checkpoint reload, and the return to ordinary reality. The packaged Windows executable booted muted, and all 2,394 checked runtime and artwork files matched the source.

## Desktop build 1.2.256

The package was built from modified source at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. The normal-profile `Wildbound Worlds (1.2.256).lnk` points to `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.256\Wildbound-win32-x64"`. The executable and launcher both report 1.2.256. Captures and the verification report are in `test-output/void-pyramid/1.2.256/`.

## Rotating doorway and pixel art in 1.2.257

The exposed shape is a hovering eight-faced die. The arch is carved into one lower face, and its position, visibility, and interaction follow the same rotation as the masonry. Fly toward it as it turns into view. The chamber stairs still lead back to the dry southern bank. The exterior and chamber use stepped pixel edges, chipped masonry, and dithered lighting.

The packaged build passed 38 muted Electron checks and 25 focused Node tests. The replays covered the front and rear phases, ordinary and stale approach denial, all three flight methods, checkpoint restoration, and the safe return. The exact executable booted muted, and all 2,394 checked files matched the source. Captures are in `test-output/rotating-void-pyramid/1.2.257/`.

The package was built from modified source at `17c883788fcd0096ef7fe855dfd7513015d6ddb3`. The verified normal-profile `Wildbound Worlds (1.2.257).lnk` points to `Play Wildbound.cmd` with `-BuildDirectory "dist\1.2.257\Wildbound-win32-x64"`.
