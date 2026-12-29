import { LANDING_PLAN, LANDING_REVISION, NOTIFY_PLAN, NOTIFY_PLAN_FIRST } from "./text/plans.js";

const MIN = 60_000;
const PLAN_TOOL = "ExitPlanMode";
const PROPOSED = "proposed";
const APPROVED = "approved";
const REVISED = "revised";

const PLAN_TEXTS = {
  "claude:a1": [NOTIFY_PLAN_FIRST, NOTIFY_PLAN],
  "claude:e2": [LANDING_PLAN, `${LANDING_PLAN}\n\n${LANDING_REVISION}`],
};

// Plans past the last written version repeat the last one, so the demo can keep asking.
function planText(agentKey, version) {
  const texts = PLAN_TEXTS[agentKey] ?? [];
  return texts[Math.min(version, texts.length) - 1] ?? null;
}

export function approvedPlan(now) {
  return { version: 2, state: APPROVED, proposedAt: now - 30 * MIN, decidedAt: now - 28 * MIN, length: NOTIFY_PLAN.length };
}

export function proposedPlan(agentKey, version, now, state = PROPOSED) {
  return { version, state, proposedAt: now, decidedAt: null, length: planText(agentKey, version)?.length ?? 0 };
}

export function planRequest(agentKey, now) {
  const text = planText(agentKey, 1);
  return {
    id: "demo-plan", kind: "permission", agentKey, toolName: PLAN_TOOL, summaryId: "use-tool", subject: PLAN_TOOL, detail: "",
    plan: text, planLength: text.length, isPlanTruncated: false, createdAt: now, expiresAt: now + 5 * MIN,
  };
}

export const isDemoPlanRequest = (request) => request.toolName === PLAN_TOOL;

// The agent asks again with a new version, the one the request carries. As in the collector, a version that comes while the
// one before was never approved is revised, and waits for approval like the first.
export function proposeAgain(agent, request, now) {
  const previous = agent.plan;
  const version = (previous?.version ?? 0) + 1;
  const state = previous && previous.state !== APPROVED ? REVISED : PROPOSED;
  agent.plan = proposedPlan(agent.key, version, now, state);
  const text = planText(agent.key, version);
  return { ...request, plan: text, planLength: text.length };
}

// As with the collector, only approving changes the plan: one sent back stays proposed until the agent sends the next version.
export function approvePlan(agent, now) {
  if (agent.plan) agent.plan = { ...agent.plan, state: APPROVED, decidedAt: now };
}

// What GET /api/agents/plan answers in the demo, for the agent as the page holds it: its key and the version the stream gave.
export function demoPlanDocument(agent) {
  const text = agent?.plan ? planText(agent.key, agent.plan.version) : null;
  if (!text) return { plan: null };
  const { version, state, proposedAt, decidedAt } = agent.plan;
  return { text, version, state, proposedAt, decidedAt };
}
