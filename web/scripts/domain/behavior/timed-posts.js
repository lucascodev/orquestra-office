// The slowest walker, in floor units per second, and the wait for the next time the building looks at who goes where.
const SLOWEST_WALK = 1.25;
const NOTICE_SECONDS = 2.5;

const straightWalk = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

// Each post lasts the walk to it plus its work, so nothing moves before the person gets there, however deep the building is.
// "detour" is how much longer than straight that walk is.
export function timedPosts(posts) {
  return posts.map((post, index) => {
    if (post.workSeconds === undefined) return post;
    const walk = straightWalk(posts.at(index - 1), post) + (post.detour ?? 0);
    return { ...post, seconds: NOTICE_SECONDS + walk / SLOWEST_WALK + post.workSeconds };
  });
}
