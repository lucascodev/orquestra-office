import { GETTING_READY_SECONDS } from "../behavior/staff-day.js";
import { timedPosts } from "../behavior/timed-posts.js";

const PILE_SHARE = 0.5;
// Where the gardener puts the open sack: this far in front of the feet and to the side the camera sees, in floor units.
export const SACK_AT = { ahead: 0.34, beside: 0.46 };

const offsetFrom = (tree, { x, z }) => ({ x: x - tree.x, z: z - tree.z });

function sackBeside(tree, post) {
  const reach = Math.hypot(tree.x - post.x, tree.z - post.z);
  const ahead = { x: (tree.x - post.x) / reach, z: (tree.z - post.z) / reach };
  return offsetFrom(tree, {
    x: post.x + ahead.x * SACK_AT.ahead + ahead.z * SACK_AT.beside,
    z: post.z + ahead.z * SACK_AT.ahead - ahead.x * SACK_AT.beside,
  });
}

// Which rounds of the gardener rake each tree and how far into them, and where its leaves are gathered and bagged, measured from the trunk.
export function treesWithRaking(trees, posts, schedule) {
  const rakings = new Map();
  let endsIn = GETTING_READY_SECONDS;
  for (const post of timedPosts(posts)) {
    endsIn += post.seconds;
    rakings.set(post.treeId, { startsIn: endsIn - post.workSeconds, post });
  }
  return trees.map((tree) => {
    const raking = rakings.get(tree.id);
    if (!raking) return { ...tree, raking: null };
    const toPost = offsetFrom(tree, raking.post);
    return {
      ...tree,
      raking: { schedule, startsIn: raking.startsIn, pile: { x: toPost.x * PILE_SHARE, z: toPost.z * PILE_SHARE }, sack: sackBeside(tree, raking.post) },
    };
  });
}
