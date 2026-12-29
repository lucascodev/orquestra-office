import { MEMORY_OUTCOME } from "../memory/domain/memory-book.js";
import { readJsonBody, sendJson } from "./json-io.js";
import { decodePathSegment } from "./url-path.js";

const API_BODY_LIMIT = 64 * 1024;
const STATUS_OF_OUTCOME = { [MEMORY_OUTCOME.SAVED]: 200, [MEMORY_OUTCOME.INVALID]: 400, [MEMORY_OUTCOME.FULL]: 409, [MEMORY_OUTCOME.NOT_FOUND]: 404 };
const PROJECT_MEMORY_ROUTE = /^\/api\/projects\/(.+)\/memory$/;
const FORGET_ROUTE = /^\/api\/projects\/(.+)\/memory\/([\w-]+)\/forget$/;
const ALL_MEMORY_ROUTE = "/api/memory";

// What leaves the collector about a note: never anything but what the note says and who wrote it.
const shownNote = ({ id, projectKey, title, text, tags, isPinned, source, kind = null, author, createdAt, updatedAt }) =>
  ({ id, projectKey, title, text, tags, isPinned, source, kind, author, createdAt, updatedAt });

const answerOf = ({ outcome, note }) => ({ status: STATUS_OF_OUTCOME[outcome], body: note ? { note: shownNote(note) } : outcome === MEMORY_OUTCOME.SAVED ? {} : { error: outcome } });

/**
 * The memory from three sides: the signed SessionStart hook reads what a starting session gets, the plugin's memory tools
 * (with the activity token) search, save and forget in the project they work in, and the paired page reads and edits all.
 */
export function createMemoryRoutes({ readMemory, saveAgentNote, savePersonNote, forgetNote, refresh = async () => {} }) {
  const projectRootOf = (payload) => payload?.office?.repoRoot || payload?.project_root || payload?.cwd;

  const signed = {
    "/hooks/claude/memory": (payload) => ({ context: readMemory.forSession(projectRootOf(payload)) }),
  };

  const mod = {
    "/mod/memory/search": (payload) => ({ status: 200, body: { notes: readMemory.search({ projectRoot: projectRootOf(payload), query: payload?.query }).map(shownNote) } }),
    "/mod/memory/save": (payload) => answerOf(saveAgentNote({
      projectRoot: projectRootOf(payload), title: payload?.title, text: payload?.text, tags: payload?.tags, isPinned: typeof payload?.pinned === "boolean" ? payload.pinned : undefined, sessionId: payload?.session_id,
    })),
    "/mod/memory/forget": (payload) => answerOf(forgetNote.byAgent({ projectRoot: projectRootOf(payload), id: payload?.id })),
  };

  const handlesGet = (pathname) => pathname === ALL_MEMORY_ROUTE || PROJECT_MEMORY_ROUTE.test(pathname);
  const handlesPost = (pathname) => FORGET_ROUTE.test(pathname) || PROJECT_MEMORY_ROUTE.test(pathname);

  async function get(res, url) {
    await refresh();
    if (url.pathname === ALL_MEMORY_ROUTE) {
      const { notes, projectNames } = readMemory.all();
      return sendJson(res, 200, { notes: notes.map(shownNote), projectNames });
    }
    const projectKey = decodePathSegment(url.pathname.match(PROJECT_MEMORY_ROUTE)[1]);
    if (projectKey === null) return sendJson(res, 400, {});
    return sendJson(res, 200, { notes: readMemory.ofProject(projectKey).map(shownNote) });
  }

  async function post(req, res, url) {
    const forgetRoute = url.pathname.match(FORGET_ROUTE);
    const projectKey = decodePathSegment((forgetRoute ?? url.pathname.match(PROJECT_MEMORY_ROUTE))[1]);
    if (projectKey === null) return sendJson(res, 400, {});
    if (forgetRoute) {
      const answer = answerOf(forgetNote.byPerson({ projectKey, id: forgetRoute[2] }));
      return sendJson(res, answer.status, answer.body);
    }
    const body = await readJsonBody(req, API_BODY_LIMIT);
    const id = typeof body?.id === "string" ? body.id : null;
    const answer = answerOf(savePersonNote({ projectKey, id, title: body?.title, text: body?.text, tags: body?.tags, isPinned: body?.isPinned }));
    return sendJson(res, answer.status, answer.body);
  }

  return { signed, mod, panel: { handlesGet, handlesPost, get, post } };
}
