import { agentKeyOf, mainAgentKey, sessionIdOfKey } from "./agent-key.js";
import { hasAgentExpired, hasSessionStalled, hasSubagentGoneQuiet, isBackAfterEnd, isBreakOver, isRoomAbandoned } from "./agent-expiry.js";
import { freshStats, growthOf } from "./daily-stats.js";
import { addCostToJournal, addToJournal, journalEntriesOf, journalWithoutProject, pruneJournal } from "./day-journal.js";
import { dictionaryOf } from "./dictionary.js";
import { officeStateFrom } from "./office-state.js";
import { baseName } from "./path-name.js";
import { projectKeyOf } from "./project-key.js";
import { addCost, advanceTimeline, countsOf, markNeedsYou, pruneTimeline } from "./status-timeline.js";
import { subagentRoleOf } from "./subagent-role.js";
import { isTemplate, nextTemplate } from "./templates.js";
import { createToolOrder } from "./tool-order.js";
import { dayOf } from "../../shared/time/day.js";
import { createAgentWork } from "../../work/domain/agent-work.js";

const LOG_LIMIT = 20;
const SOURCE_LABEL = { claude: "Claude Code", codex: "Codex" };
const NEEDS_YOU_STATUS = "needs_you";
const IDLE_STATUS = "idle";
const END_KINDS = new Set(["session-end", "subagent-stop"]);

// An agent that ended and acts again is back in the office: a subagent its coordinator woke up, a session resumed.
const actsAgainAfterEnd = (agent, event) => Boolean(event.actionId) && !event.endsTurn && !END_KINDS.has(event.kind) && isBackAfterEnd(agent, event.at);

export function createOfficeStore(initial, { now: clock = Date.now } = {}) {
  const state = officeStateFrom(initial);
  const listeners = new Set();
  const toolOrder = createToolOrder();
  const work = createAgentWork();

  const emit = () => listeners.forEach((listener) => listener());

  const allAgents = () => Object.values(state.projects).flatMap((project) => Object.values(project.agents));

  // Counted again over every agent instead of tracking transitions: there are only a handful of them.
  function advanceTimelineTo(at) {
    state.timeline = pruneTimeline(advanceTimeline(state.timeline, at, countsOf(allAgents())), at);
  }

  function ensureProject(event) {
    const known = state.sessions[event.sessionId];
    const key = known ?? projectKeyOf(event.projectRoot || event.cwd);
    state.sessions[event.sessionId] = key;
    if (!state.projects[key]) {
      state.projects[key] = {
        key,
        name: baseName(key) || "sem nome",
        template: nextTemplate(state.projects),
        createdAt: event.at,
        updatedAt: event.at,
        stats: freshStats(dayOf(event.at)),
        agents: dictionaryOf(),
      };
    }
    return state.projects[key];
  }

  function ensureAgent(project, event) {
    const mainKey = mainAgentKey(event.source, event.sessionId);
    if (!project.agents[mainKey]) {
      const sameSourceSessions = Object.values(project.agents).filter((agent) => agent.kind === "main" && agent.source === event.source).length;
      project.agents[mainKey] = {
        key: mainKey, source: event.source, kind: "main", parentKey: null,
        label: `${SOURCE_LABEL[event.source] ?? event.source}${sameSourceSessions ? ` ${sameSourceSessions + 1}` : ""}`,
        status: "idle", activity: null, actionId: null, subject: null, startedAt: event.at, updatedAt: event.at, endedAt: null, tools: 0, log: [],
      };
    }
    if (!event.agentId) return project.agents[mainKey];
    const subKey = agentKeyOf(event);
    if (!project.agents[subKey]) {
      project.agents[subKey] = {
        key: subKey, source: event.source, kind: "subagent", parentKey: mainKey,
        label: event.agentType ?? "subagente",
        status: "working", activity: null, actionId: null, subject: null, startedAt: event.at, updatedAt: event.at, endedAt: null, tools: 0, log: [],
      };
    }
    return project.agents[subKey];
  }

  function statsOf(project, at) {
    if (project.stats.day !== dayOf(at)) project.stats = freshStats(dayOf(at));
    return project.stats;
  }

  function countStat(project, counter, at) {
    if (counter) statsOf(project, at)[counter] += 1;
  }

  function recordUsage(reading) {
    if (!reading?.sessionId) return;
    const previous = state.meters[reading.sessionId];
    const project = state.projects[state.sessions[reading.sessionId]];
    if (previous && project) {
      const stats = statsOf(project, reading.at);
      const costGrowth = growthOf(previous.costUsd, reading.costUsd);
      stats.tokens = (stats.tokens ?? 0) + growthOf(previous.tokens, reading.tokens);
      stats.costUsd = (stats.costUsd ?? 0) + costGrowth;
      state.timeline = addCost(state.timeline, reading.at, costGrowth);
      state.journal = addCostToJournal(state.journal, { at: reading.at, projectKey: project.key, costUsd: costGrowth });
    }
    state.meters[reading.sessionId] = { tokens: reading.tokens, costUsd: reading.costUsd };
    if (reading.rateLimits) state.usage = { rateLimits: reading.rateLimits, updatedAt: reading.at };
    emit();
  }

  function apply(event) {
    if (!event?.sessionId) return;
    // The end of a subagent the office never seated, such as a helper of Claude Code's own, seats nobody; the end of one
    // that already left says nothing new.
    const seated = agentAt(agentKeyOf(event));
    if (event.kind === "subagent-stop" && (!seated || seated.endedAt)) return;
    const project = ensureProject(event);
    const agent = ensureAgent(project, event);
    const isLate = toolOrder.isLate(agent.key, event);
    toolOrder.note(agent.key, event);
    if (!isLate && actsAgainAfterEnd(agent, event)) agent.endedAt = null;

    if (event.work) work.apply(agent, event.work, { at: event.at, isLate });
    if (event.leavesPlanMode && !isLate) work.leavePlanMode(agent, event.at);
    if (event.endsTurn) work.endTurn(agent);

    if (event.kind === "session-end") {
      for (const other of Object.values(project.agents)) {
        if (other.key === agent.key || other.parentKey === agent.key) {
          other.status = "idle";
          other.endedAt = event.at;
          work.endTurn(other);
        }
      }
    } else if (event.kind === "subagent-stop") {
      agent.endedAt = event.at;
    }

    if (event.actionId) {
      // A state saved before the action ids keeps the phrase in action; the id that arrives now replaces it.
      // A late event still goes to the log, but leaves the agent showing what it did after.
      if (!isLate) {
        delete agent.action;
        agent.actionId = event.actionId;
        agent.subject = event.subject ?? null;
      }
      agent.log.push({ at: event.at, actionId: event.actionId, subject: event.subject ?? null });
      if (agent.log.length > LOG_LIMIT) agent.log.splice(0, agent.log.length - LOG_LIMIT);
    }
    const isPlainProgress = event.actionId === null;
    const wasNeedingYou = agent.status === NEEDS_YOU_STATUS;
    if (!isLate && event.status && (!isPlainProgress || wasNeedingYou)) agent.status = event.status;
    const startedNeedingYou = !wasNeedingYou && agent.status === NEEDS_YOU_STATUS;
    if (startedNeedingYou) state.timeline = markNeedsYou(state.timeline, event.at);
    state.journal = pruneJournal(addToJournal(state.journal, journalEntriesOf(event, { agentKey: agent.key, projectKey: project.key, startedNeedingYou })), event.at);
    if (!isLate && event.activity) agent.activity = event.activity;
    if (event.team) project.team = event.team;
    if (event.transcriptPath && agent.transcriptPath !== event.transcriptPath) agent.transcriptPath = event.transcriptPath;
    if (event.counts === "tools") agent.tools += 1;
    countStat(project, event.counts, event.at);
    agent.updatedAt = event.at;
    project.updatedAt = event.at;
    advanceTimelineTo(event.at);
    emit();
  }

  // The coordinator's Agent call says what the subagent is for: its role becomes the label and its description the task.
  function briefSubagent(actor, { agentType, description, prompt }) {
    if (!actor?.sessionId || !actor.agentId) return null;
    const project = ensureProject(actor);
    const agent = ensureAgent(project, { ...actor, agentType: actor.agentType ?? agentType });
    const role = subagentRoleOf({ agentType: agentType ?? actor.agentType, description, prompt }, project.team);
    if (role) agent.label = role;
    if (description) agent.task = description;
    emit();
    return agent.key;
  }

  const hasOpenSubagent = (project, mainKey) => Object.values(project.agents).some((agent) => agent.parentKey === mainKey && !agent.endedAt);

  function standDown(agent) {
    agent.status = IDLE_STATUS;
    work.endTurn(agent);
  }

  function sweep(now) {
    let changed = false;
    for (const [key, project] of Object.entries(state.projects)) {
      for (const [agentKey, agent] of Object.entries(project.agents)) {
        if (hasAgentExpired(agent, now)) {
          delete project.agents[agentKey];
          work.forget(agentKey);
          changed = true;
          continue;
        }
        if (hasSubagentGoneQuiet(agent, now)) {
          agent.endedAt = now;
          standDown(agent);
          changed = true;
        } else if (hasSessionStalled(agent, now) && !hasOpenSubagent(project, agent.key)) {
          standDown(agent);
          changed = true;
        }
        if (isBreakOver(agent, now)) {
          agent.status = IDLE_STATUS;
          changed = true;
        }
        if (work.startDay(agent, now)) changed = true;
      }
      if (isRoomAbandoned(project, now)) {
        delete state.projects[key];
        changed = true;
      }
    }
    for (const [sessionId, projectKey] of Object.entries(state.sessions)) {
      const project = state.projects[projectKey];
      const alive = project && Object.keys(project.agents).some((agentKey) => sessionIdOfKey(agentKey) === sessionId);
      if (!alive) {
        delete state.sessions[sessionId];
        delete state.meters[sessionId];
        changed = true;
      }
    }
    // Time passing alone is no change: the page closes the open stretch with the collector's clock, so only a sweep
    // that changed an agent makes a new frame and a save.
    advanceTimelineTo(now);
    state.journal = pruneJournal(state.journal, now);
    if (changed) emit();
  }

  function setTemplate(projectKey, template) {
    const project = state.projects[projectKey];
    if (!project || !isTemplate(template)) return false;
    project.template = template;
    emit();
    return true;
  }

  function closeProject(projectKey) {
    if (!state.projects[projectKey]) return false;
    Object.keys(state.projects[projectKey].agents).forEach(work.forget);
    delete state.projects[projectKey];
    state.journal = journalWithoutProject(state.journal, projectKey);
    for (const [sessionId, key] of Object.entries(state.sessions)) {
      if (key !== projectKey) continue;
      delete state.sessions[sessionId];
      delete state.meters[sessionId];
    }
    advanceTimelineTo(clock());
    emit();
    return true;
  }

  function agentAt(agentKey) {
    for (const project of Object.values(state.projects)) {
      if (project.agents[agentKey]) return project.agents[agentKey];
    }
    return null;
  }

  function findAgent(agentKey) {
    const agent = agentAt(agentKey);
    return agent ? { ...agent } : null;
  }

  function planOf(agentKey) {
    const agent = agentAt(agentKey);
    return agent ? work.planOf(agent) : null;
  }

  return {
    apply,
    briefSubagent,
    recordUsage,
    sweep,
    setTemplate,
    closeProject,
    findAgent,
    planOf,
    journalSince: (since) => state.journal.filter(({ at }) => at >= since).map((entry) => ({ ...entry })),
    projectKeyOfSession: (sessionId) => state.sessions[sessionId] ?? null,
    projectKeys: () => Object.keys(state.projects),
    projectNameOf: (projectKey) => (Object.hasOwn(state.projects, projectKey) ? state.projects[projectKey].name : null),
    snapshot: () => structuredClone(state),
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
