# New Wild Lands batch

## One decision per card

Use one location, one observable problem and one independently testable outcome. If the reviewer could approve half of a card, narrow it. Do not inflate a batch with several symptoms of one cause. Search the full history by coordinates, location and underlying cause before adding a card.

Check the native crop in context. Rule out tile boundaries, capture-only lighting, transient actors and intended game states. Explain what the player sees or loses. A visual clue alone cannot establish collision, a missing interior or a broken interaction. Test those claims in source or in play. Label subjective design changes as proposals. Retain one stable dismissal pattern per issue type.

1. Check the local tracker and previous review notes. Run the local Electron binary hidden with `--mute-audio scripts/export-atlas.cjs wild --fresh-review`. Keep the printed Atlas-review folder. A fresh render catches changes outside approved locations too.
2. Run hidden muted Electron with `--disable-gpu atlas/review/stage-map.cjs Atlas-review-XXXXXX` after the last tile. It checks all 110 tiles and stages the overview, 25 sections and aligned captures. Run `node scripts/join-atlas.cjs wild Atlas-review-XXXXXX` for the full map. Run `node atlas/review/refresh.cjs Atlas-review-XXXXXX` before adding new findings. It archives the previous map and comparisons and replaces only changed files. Never overwrite original WL images or edit votes.
3. Examine all 25 updated sections. Inspect full-size crops, check against earlier IDs and skip duplicates. Keep environmental findings and subjective prop reviews separate. Use the requested counts, continuing IDs above the current maximum. Each entry needs a place, coordinates, section, category and a short observable description. Add a unique source mapping in data.js for the new batch, retaining past mappings.
4. Stage again with the new data. Copy only newly assigned crops to images as originals. Check every pin and screenshot. Update the round assertions in verify.cjs and verify-live.cjs, run both in isolated muted Electron and check that the local atlas bridge reloads the new data on port 47822. Check the real queue read-only. Never approve or verify on the user's behalf.


## Indoor batches

For an indoor request, run the same muted fresh export with room IDs from scripts/atlas-maps.json in place of wild. Inspect the requested maps, using the room origin plus the local pixel position for x and y. Retain the map ID in s and the display name in room. Store pin positions px and py as percentages. Keep previous atlasFor mappings stable. Run node atlas/review/stage-rooms.cjs Atlas-review-XXXXXX WL-104 (substitute the affected IDs) for refreshed comparisons, or append --original for new cards. The indoor and outdoor capture scripts use separate coordinate spaces. Check room pins and run both review verifiers.

## Review preferences from round 6

Use the Dismissed tab's local preference summary before picking candidates. Do not treat missing tracker entries as confirmed dismissals. When local choices are unavailable, conservatively exclude earlier unapproved patterns including vegetation hiding scenery, small alignment or clearance differences, repeated set dressing, prop scale and subjective palette or silhouette complaints. Preserve decisions and avoid submitting duplicates. Use the existing pattern key for a recurring issue. Earlier cards without a pattern use their original tag. The site suppresses matches from later rounds while keeping the All history intact.

Prioritize specific vector-looking rendering, closed buildings, walking connectivity and actionable room design. Check indoor plans and alternate entrances before calling a building empty. For isolated paths, confirm with collision sampling, note the limits and attach the zone as [world left, top, width, height]. Set layout:true and write a current observation followed by the proposed change. Keep this suggestion in the tracker details. Use new map IDs in atlasFor and test in an isolated catalogue.
