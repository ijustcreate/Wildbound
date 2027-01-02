import {castleInteriorPlan} from './wild-castle-interior.mjs';
import {CASTLE_INTERIOR_SIZE} from './wild-castle-site.mjs';

import {createResidentNavigation} from './resident-navigation.mjs';

function stairGoals(story, destinationStory, collision, radius) {
 const direction = Math.sign(destinationStory - story), next = story + direction;
 const plan = castleInteriorPlan(story), nextPlan = castleInteriorPlan(next);
 return plan.stairs.filter(stair => stair.direction === direction).flatMap(stair => {
  const exit = nextPlan.stairs.find(other => other.link === stair.link && other.direction === -direction);
  if (!exit || collision(next, exit.spawn.x, exit.spawn.y, radius)) return [];
  const transfer = {story: next, ...exit.spawn};
  return [0, -stair.w / 4, stair.w / 4].map(offset => ({
   x: stair.x + stair.w / 2 + offset, y: stair.y + stair.h / 2, transfer,
  }));
 });
}

const navigation = createResidentNavigation({
 ...CASTLE_INTERIOR_SIZE, hasStory: castleInteriorPlan, transferGoals: stairGoals,
});
export const routeCastleResident = navigation.route;
export const walkCastleResident = navigation.walk;
