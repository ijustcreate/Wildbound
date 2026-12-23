# Alpha203: Frostmere Overlook snowy station approach

The Overlook reservation painted its entire northern strip as house grass from y4542 through the hedge at y4615. The frontage now uses the same native snow ground as Frostmere, with a one-cell overlap under the hedge. The rail/deck, threshold paving, sign, hedges, collision and maze layout are unchanged. The apron is dry snow, never generated lake ice or removable thermal cover. Classification is shared by native renderer, streamed floor/fallback, weather and travel, and applies only to exterior Wilds.

Exact Alpha202 native baseline vs candidate: 68 of 68 original grass cells became dry snow; 57,564 sampled green floor pixels became snow with zero green. Existing rail protection samples 4420–4490 identical; actual movement through north threshold 66.5 units in both versions, hedges remain solid; 45 ice/enemy/skate/winter tests plus 2 new apron regressions passed. Real native matched screenshots at test-output/overlook-snow-alpha202-before and overlook-snow-candidate. No live saves, web publish or old builds touched.

Existing full-maze audit fails its Classic Villa rear-gate fixture identically on exact Alpha202 and Alpha203; unrelated and outside this terrain request. Dedicated native Alpha203 packaged eight checks and executable boot (failed 0) passed. Package matched 284/284 changed runtime paths.
