# Coastal mining damage

On Wildbound_worlds at 39f32ce2 with local modifications, coastal stone ignored mining progress and caches could show intact art at each drop. Beach props now use seeded erosion, seams and rubble from partial and completed chunks. Wild Lands and split view bypass intact caches for chipped stone. Collision and rewards are unchanged.

36 focused Node tests passed including coastal-fractures, environment, scenery-batches, beach-wild-fauna and cinder-trail-beach-pier. Muted isolated Electron source review covered a beach scene and 37 distinct renders for 36 successive 12-damage hits on a size-192 cliff through depletion. Split view checked by test only. No package or launcher update.

Base revision replaced the horizontal salt marks and uniform erosion floor with staggered stone faces, contact shade and seeded remnants. Reviewed the beach beside a player and enlarged ledges in isolated muted Electron. The 36-hit sample still produced 37 distinct frames including depletion. All 14 coastal fracture, environment and scenery batch tests passed. Source only.

Follow-up removed separate base stones and decorative mining rubble. The rock now has a continuous uneven bottom, broken seams and irregular cuts. Muted Electron review covered both coastal forms and a 36-hit cliff with 37 distinct renders including depletion. 14 focused tests passed. No package change.
