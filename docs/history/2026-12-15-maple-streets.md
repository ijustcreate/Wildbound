# Maple Court streets and creek

BUG-00286 through BUG-00291. The west lot crowded the bend. Set the cottage and north fence farther south and eased the bend east. Three intersection posts use the local address lettering from maple-court-details.mjs for Maple Lane and Imaginary Street. The street and garden paving definitions now also drive footstep and digging checks.

Static yard fences now use expedition damage sections for bumper hits, gaps, rendering and shadows. The creek previously blocked movement and reported grass. Swimming and vehicle contact now follow the painted shallows and channel with a dry bridge. The narrow channel uses the car center for deep water entry. Swimmers render after the neighborhood terrain.

72 Node tests passed across Maple Court, destruction, swimming and vehicle water. Muted source Electron passed 184 checks with node scripts/verify-wilds-board.cjs --final --court, including fence impact, sinking, ejection and shore exit. Reviewed the overhead map, sign and visible swimmers. No hardware or packaged check.

Modified Wildbound_worlds source at e8e9ed35. Run npm start from the repository for normal desktop play. Tests used isolated data. No packaged build, shortcut or player profile changes.
