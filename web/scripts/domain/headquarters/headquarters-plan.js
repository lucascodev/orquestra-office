import { AREAS, DOORS, FREE_TIME_SPOTS, FURNITURE, WALK_PATHS, WALLS } from "../../data/headquarters-areas.js";
import {
  EAST_WING_AREAS, EAST_WING_DOORS, EAST_WING_FREE_TIME_SPOTS, EAST_WING_FURNITURE, EAST_WING_WALK_PATHS, EAST_WING_WALLS,
} from "../../data/headquarters-east-wing.js";
import { GARDENER } from "../../data/headquarters-garden.js";
import { LIBRARIAN } from "../../data/headquarters-library.js";
import { STAFF_ROUTINES } from "../../data/headquarters-routines.js";
import { STAFF } from "../../data/headquarters-staff.js";

export const PLAN = {
  areas: [...AREAS, ...EAST_WING_AREAS],
  walls: [...WALLS, ...EAST_WING_WALLS],
  doors: [...DOORS, ...EAST_WING_DOORS],
  furniture: [...FURNITURE, ...EAST_WING_FURNITURE],
  freeTimeSpots: [...FREE_TIME_SPOTS, ...EAST_WING_FREE_TIME_SPOTS],
  walkPaths: [...WALK_PATHS, ...EAST_WING_WALK_PATHS],
  staff: [...STAFF, LIBRARIAN, GARDENER].map((member) => ({ ...member, ...STAFF_ROUTINES[member.id] })),
};
