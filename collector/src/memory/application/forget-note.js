import { MEMORY_OUTCOME } from "../domain/memory-book.js";
import { memoryProjectKeyOf } from "./project-of.js";

// An agent forgets only notes of the project it works in; the memory screen names the project itself.
export function createForgetNote({ book }) {
  return {
    byAgent: ({ projectRoot, id }) => {
      const projectKey = memoryProjectKeyOf(projectRoot);
      return projectKey ? book.forget({ projectKey, id }) : { outcome: MEMORY_OUTCOME.INVALID };
    },
    byPerson: ({ projectKey, id }) => book.forget({ projectKey, id }),
  };
}
