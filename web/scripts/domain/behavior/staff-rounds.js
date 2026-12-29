export const roundSecondsOf = (posts) => posts.reduce((sum, post) => sum + post.seconds, 0);

/**
 * Where someone of the staff is in the round: the post, how many rounds are done and, at a post with work of its own, the
 * seconds into that work, below zero while there is still time to get there. A null "seconds" (reduced motion) keeps everyone
 * at the first post.
 */
export function dutyAt(posts, seconds) {
  const roundSeconds = roundSecondsOf(posts);
  if (seconds === null || roundSeconds <= 0) return { post: posts[0], lap: 0, workElapsed: null };
  const lap = Math.floor(seconds / roundSeconds);
  let left = seconds - lap * roundSeconds;
  const post = posts.find(({ seconds: stay }) => {
    if (left < stay) return true;
    left -= stay;
    return false;
  }) ?? posts.at(-1);
  const isWork = typeof post.workSeconds === "number";
  return { post, lap, workElapsed: isWork ? left - (post.seconds - post.workSeconds) : null };
}
