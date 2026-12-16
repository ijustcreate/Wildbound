# Caboose chess

The rear window desk was empty. Its furniture painter now draws a fixed walnut board with ivory and dark pieces. The prompt and interaction use the same desk bounds and open the existing Canopy Chess dialog with the player's current match. There is no pickup or change to the portable set.

On modified source at 2d01cb2e, node scripts/verify-train-chess.cjs walked a keyboard player to the table in isolated muted Electron, checked prompt range, opened and closed chess twice and compared the complete inventory after each use. Reviewed the rendered caboose and enlarged crop. The furniture order, conductor and chess suites passed 35 tests. No hardware controller check or packaged build. Launcher and save profiles unchanged.

## Shared tables and Maple Court

The chess dialog previously consumed other players' gameplay controls. While a fixed board is open for solo play, another local explorer can move and interact. Using that board offers a fresh local match with the original player as White and visitor as Black. Train service and coach distinguish boards. The portable set keeps its previous behavior. Maple Court park has a permanent board at plan coordinates (96,159) with two facing chairs. Interact seats the player and opens or joins chess. Move to stand after closing it.

The expanded muted Electron check used simulated keyboard and gamepad inputs, including decline, acceptance, wrong-table rejection, a move by each side while riding, both chairs and reversed device roles in the park. Reviewed empty and occupied park renders. 48 focused tests passed. No physical controller or online multiplayer test. Source only, no package or profile changes.

Park scale correction. Reduced the table from 40 to 28 pixels wide, lowered the tabletop and seats, and moved the chairs from 34 to 23 pixels off center. Updated collision and reach. The preview now uses PLAYER_RENDER_SIZE (43) and seat depth ordering. Reviewed empty and occupied renders in muted Electron. Both approaches, local invitations and standing passed, plus 13 focused tests. No packaged build.

Park chair pose correction on modified source e8e9ed35. The train sitting pose extended the players' legs out in front. The park chess pose now anchors the hips farther back on the seats and uses level thighs and vertical shins with the existing segment lengths. Muted Electron verified both sides, board facing, half-frame samples through the loop, invitations and leaving the seats. Reviewed the occupied render at gameplay size. No package created.
