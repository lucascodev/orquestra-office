import { freshestThoughts, thoughtAt, thoughtSubjectOf } from "../../domain/behavior/agent-thoughts.js";
import { createFreeTimeClock } from "../../domain/behavior/free-time-clock.js";
import { ralliersAmong } from "../../domain/behavior/game-pairs.js";
import { planMovement } from "../../domain/behavior/movement-plan.js";
import { placeAgents } from "../../domain/behavior/room-places.js";
import { staffActivityAt, workedSecondsAt } from "../../domain/behavior/staff-day.js";
import { dutyAt } from "../../domain/behavior/staff-rounds.js";
import { testOutcomeOf, testReactionAt } from "../../domain/behavior/test-reaction.js";
import { createConversationTracker } from "../../domain/conversations/conversation-tracker.js";
import { areaOfPoint } from "../../domain/headquarters/area-of-point.js";
import { bubbleDetail, figureDetail } from "../../domain/headquarters/figure-detail.js";
import { tagDetail } from "../../domain/headquarters/label-detail.js";
import { queuedCountOf, queuedText } from "../../domain/office/queued-messages.js";
import { agentWorkSignalOf, NO_WORK_SIGNAL } from "../../domain/work-signals/agent-work-signal.js";
import { group } from "../kit.js";
import { createCrowd } from "../people/crowd.js";
import { createPerson, isWalking, placeAt, removePerson, setReaction, standAt, stepPerson, walkTo } from "../people/people.js";
import { createNameTag, headPositionOf } from "./name-tags.js";
import { refreshSignal } from "./signal-refresh.js";
import { createThoughtBubble } from "./thought-bubble.js";

const HURRYING_THOUGHTS = "hurrying";
const LEAVING = "leaving";
const STAFF_KEY_PREFIX = "headquarters:";
const FIGURANT_STATUS = "idle";
const NEAR_FIGURES = "near";
const HIDDEN_BUBBLE = "hidden";
const COMPACT_BUBBLE = "compact";

function createFigurantTag(text) {
  const tag = document.createElement("span");
  tag.className = "name-tag is-figurant";
  tag.hidden = true;
  tag.textContent = text;
  return tag;
}

// Someone of the staff is drawn like an agent but is nobody to click on: no key on the figure, a tag that takes no pointer.
function createFigurant(parent, key) {
  const person = createPerson(parent, { key }, { isStaff: true });
  delete person.root.userData.agentKey;
  return person;
}

// Everyone in the building: one figure per agent, created when the agent shows up and kept until it is gone, so people walk
// across the whole headquarters instead of being rebuilt with each island.
export function createHeadquartersPeople({ scene, tagLayer, onPick, describeStatus, isMotionReduced, clockNow, localNow }) {
  const root = group(scene);
  const people = new Map();
  const reactionSince = new Map();
  const lastSeen = new Map();
  const freeTimeClock = createFreeTimeClock();
  const followConversations = createConversationTracker();
  const crowd = createCrowd(root);
  const staff = new Map();
  let agents = [];
  let places = new Map();
  let layout = null;
  let spots = null;
  let routeFor = () => [];
  let outbox = {};
  let hasShownPeople = false;
  let followedKey = null;

  function forget(key) {
    const { person, tag, bubble } = people.get(key);
    const wasAtDesk = Boolean(person.stop?.isDesk) && !isWalking(person);
    lastSeen.set(key, { x: person.root.position.x, z: person.root.position.z, wasAtDesk });
    removePerson(person);
    crowd.leave(key);
    tag.element.remove();
    bubble.element.remove();
    people.delete(key);
    reactionSince.delete(key);
  }

  function meet(agent) {
    const entry = { person: createPerson(root, agent), tag: createNameTag(agent.key, onPick), bubble: createThoughtBubble(), signal: NO_WORK_SIGNAL, testOutcome: null };
    // Sixty Tab stops on the map help nobody: the keyboard reaches each agent through the Ctrl K search instead.
    entry.tag.element.tabIndex = -1;
    tagLayer.append(entry.tag.element, entry.bubble.element);
    crowd.join(agent.key, entry.person.root);
    people.set(agent.key, entry);
    label(agent);
  }

  // Someone on the way out finishes the walk to the main door even if the agent is forgotten before getting there.
  function isWalkingOut(key) {
    const { person } = people.get(key);
    return reactionSince.get(key)?.reactionId === LEAVING && person.root.visible;
  }

  // Only agents with somewhere to be get a figure: one that would have no place would just stand at the origin of the map.
  function gather() {
    const placed = agents.filter((agent) => places.get(agent.key)?.stop);
    const present = new Set(placed.map((agent) => agent.key));
    for (const key of [...people.keys()]) if (!present.has(key) && !isWalkingOut(key)) forget(key);
    for (const agent of placed) {
      if (people.has(agent.key)) continue;
      meet(agent);
      lastSeen.delete(agent.key);
    }
  }

  const movementOf = (person) => ({
    stop: person.stop,
    position: person.hasPosition ? { x: person.root.position.x, z: person.root.position.z } : null,
    isWalking: isWalking(person),
    isHurrying: person.isHurrying,
    isSeated: person.isSeated,
    lastSeen: lastSeen.get(person.key) ?? null,
  });

  function direct(person, place) {
    const room = { door: spots.arrival, hasVisited: hasShownPeople, routeFor };
    const plan = planMovement({ person: movementOf(person), place, room, isMotionReduced });
    if (plan.kind === "place") placeAt(person, plan.stop);
    if (plan.kind !== "walk") return;
    if (!person.hasPosition) standAt(person, plan.from);
    walkTo(person, place.stop, plan.path, { isUrgent: plan.isUrgent });
  }

  function noteReaction(person, reactionId, seconds) {
    const current = reactionSince.get(person.key);
    if (current?.reactionId === reactionId) return;
    const since = current ? seconds : seconds - person.temperament.phaseSeconds;
    reactionSince.set(person.key, { reactionId, since });
  }

  function hire(member) {
    const key = `${STAFF_KEY_PREFIX}${member.id}`;
    const entry = { person: createFigurant(root, key), tag: createFigurantTag(member.tag) };
    crowd.join(key, entry.person.root);
    tagLayer.append(entry.tag);
    staff.set(member.id, entry);
    return entry;
  }

  function staffDutyAt(member, localSeconds) {
    const activity = staffActivityAt(member, localSeconds);
    if (activity === "onRound") return dutyAt(member.posts, isMotionReduced ? null : workedSecondsAt(member, localSeconds));
    return { post: member.breaks[activity] ?? member.posts[0], workElapsed: null };
  }

  function sendStaffWhereTheyBelong() {
    for (const member of spots.staff) {
      const { person } = staff.get(member.id) ?? hire(member);
      const { post } = staffDutyAt(member, localNow());
      setReaction(person, post.reaction);
      direct(person, { stop: post.stop, reaction: post.reaction, isUrgent: false });
    }
  }

  // Runs on every update and on a timer, because people with free time change activity as time passes.
  function arrange(seconds) {
    sendStaffWhereTheyBelong();
    const freeSince = freeTimeClock(agents);
    places = placeAgents({ agents, now: isMotionReduced ? null : Date.now(), spots, freeSince, previous: places });
    gather();
    for (const [key, { person }] of people) {
      const place = places.get(key);
      if (!place) continue;
      setReaction(person, place.reaction);
      noteReaction(person, place.reaction, seconds);
      direct(person, place);
    }
  }

  // The signal takes the place of the label under the name; the queue stays, since it asks something of the person.
  function showSignal(entry, signal) {
    const { element, mark, text } = entry.tag.signal;
    entry.signal = signal;
    element.hidden = !signal.kind;
    if (signal.kind) entry.tag.element.dataset.signal = signal.kind;
    else delete entry.tag.element.dataset.signal;
    mark.textContent = signal.icon;
    text.textContent = signal.text;
  }

  function label(agent) {
    const entry = people.get(agent.key);
    const { tag } = entry;
    entry.testOutcome = testOutcomeOf(agent);
    const queue = queuedText(queuedCountOf(outbox, agent.key));
    const signal = agentWorkSignalOf(agent, clockNow());
    showSignal(entry, signal);
    tag.element.dataset.status = agent.status;
    tag.name.textContent = agent.name;
    tag.title.textContent = [signal.kind ? "" : agent.label, queue].filter(Boolean).join(" · ");
    tag.element.setAttribute("aria-description", describeStatus(agent.status));
  }

  // Runs every second: the clock of a running test moves, and the passes and the writing go away after a minute. Only the
  // signal's own text is touched, and only when it changed, so sixty agents cost sixty comparisons and a write or two.
  function refreshSignals() {
    const now = clockNow();
    for (const agent of agents) {
      const entry = people.get(agent.key);
      if (!entry) continue;
      refreshSignal(entry, agentWorkSignalOf(agent, now), () => label(agent));
    }
  }

  function show(next, seconds) {
    ({ layout, spots, routeFor, outbox } = next);
    agents = next.agents;
    arrange(seconds);
    agents.filter((agent) => people.has(agent.key)).forEach(label);
    hasShownPeople = true;
  }

  function converse(seconds) {
    const positions = [...people.values()].map(({ person }) => ({
      key: person.key, x: person.root.position.x, z: person.root.position.z,
      areaId: areaOfPoint(layout, person.root.position),
      isStill: person.hasPosition && person.root.visible && !isWalking(person),
    }));
    const roles = isMotionReduced ? new Map() : followConversations({ people: positions, agents, places, nowMs: Date.now(), seconds });
    for (const { person } of people.values()) person.conversation = roles.get(person.key) ?? null;
  }

  function startRallies() {
    const ralliers = ralliersAmong([...people.values()].map(({ person }) => ({ key: person.key, activityId: person.stop?.activityId, isStill: !isWalking(person) })));
    for (const { person } of people.values()) person.hasOpponent = ralliers.has(person.key);
  }

  // Only at the desk, where the tests ran, and never over a conversation.
  function reactToTests() {
    const now = clockNow();
    for (const { person, testOutcome } of people.values()) {
      const canReact = !isMotionReduced && person.isSeated && Boolean(person.stop?.isDesk) && !person.conversation;
      person.testReaction = canReact ? testReactionAt(testOutcome, now) : null;
    }
  }

  const celebrations = () => [...people.values()].filter(({ person }) => person.testReaction?.id === "cheering").map(({ person }) => ({
    id: `${person.key}|${person.testReaction.runAt}`, elapsedSeconds: person.testReaction.elapsedSeconds,
    x: person.root.position.x, z: person.root.position.z,
  }));

  function giveStaffWork() {
    for (const member of spots?.staff ?? []) {
      const { post, workElapsed } = staffDutyAt(member, localNow());
      staff.get(member.id).person.work = { elapsed: workElapsed, seconds: post.workSeconds };
    }
  }

  function step(dt, seconds) {
    converse(seconds);
    startRallies();
    reactToTests();
    giveStaffWork();
    const isBlended = !isMotionReduced;
    for (const { person } of people.values()) stepPerson(person, dt, seconds, { isBlended });
    for (const { person } of staff.values()) stepPerson(person, dt, seconds, { isBlended });
  }

  function currentThought(person, agent, seconds) {
    const current = reactionSince.get(person.key);
    if (!agent || !current || !person.root.visible) return null;
    const reactionId = isWalking(person) && person.isHurrying ? HURRYING_THOUGHTS : current.reactionId;
    return thoughtAt({
      agentKey: person.key, reactionId, subject: thoughtSubjectOf(agent),
      sinceSeconds: current.since, nowSeconds: seconds, gapSeconds: person.temperament.thoughtGapSeconds,
    });
  }

  function showDetail(element, detail) {
    if (element.dataset.detail !== detail) element.dataset.detail = detail;
  }

  function pinTag(element, person, camera) {
    const position = headPositionOf(person, camera);
    element.hidden = !person.root.visible || !position.isInView;
    element.style.left = position.left;
    element.style.top = position.top;
    return position;
  }

  function showBubbles(thinking, speeches, scale) {
    const shown = freshestThoughts(thinking);
    const thoughts = new Map(thinking);
    for (const [key, { bubble }] of people) {
      const speech = speeches.get(key);
      const thought = shown.has(key) ? thoughts.get(key) : null;
      const said = speech ?? thought;
      const detail = said ? bubbleDetail({ scale, isSpeech: Boolean(speech), isFollowed: key === followedKey }) : HIDDEN_BUBBLE;
      if (detail === HIDDEN_BUBBLE) bubble.hide();
      else bubble.show(said.text, said.left, said.top, { isSpeech: Boolean(speech), isCompact: detail === COMPACT_BUBBLE });
    }
  }

  function drawFigures(scale) {
    const isNear = figureDetail(scale) === NEAR_FIGURES;
    for (const { person } of [...staff.values(), ...people.values()]) person.emote.mute(!isNear);
    crowd.draw({ hasFineParts: isNear, castsShadow: isNear });
  }

  // Only people on screen think out loud, and only the three freshest of them. From afar the tags shrink to their status dot,
  // thoughts give way to the dots and the figures lose their small parts and shadows.
  function follow(camera, seconds, scale) {
    for (const { person, tag } of staff.values()) {
      pinTag(tag, person, camera);
      showDetail(tag, tagDetail({ scale, status: FIGURANT_STATUS, isFollowed: false }));
    }
    const byKey = new Map(agents.map((agent) => [agent.key, agent]));
    const thinking = [];
    const speeches = new Map();
    for (const [key, { person, tag }] of people) {
      showDetail(tag.element, tagDetail({ scale, status: byKey.get(key)?.status, isFollowed: key === followedKey }));
      const { left, top, isInView } = pinTag(tag.element, person, camera);
      if (!isInView) continue;
      if (person.conversation) {
        if (person.conversation.speech) speeches.set(key, { text: person.conversation.speech, left, top });
        continue;
      }
      const thought = isMotionReduced ? null : currentThought(person, byKey.get(key), seconds);
      if (thought) thinking.push([key, { ...thought, left, top }]);
    }
    showBubbles(thinking, speeches, scale);
    drawFigures(scale);
  }

  function highlight(nextFollowedKey) {
    followedKey = nextFollowedKey;
    for (const [key, { tag }] of people) {
      const isFollowed = key === followedKey;
      tag.element.classList.toggle("is-followed", isFollowed);
      tag.element.setAttribute("aria-pressed", String(isFollowed));
    }
  }

  const destinations = () => new Map([...people.keys()].filter((key) => places.get(key)?.stop).map((key) => [key, places.get(key).stop]));
  const bodies = () => [...people.values()].map(({ person }) => person.root);
  const passersby = () => [...people.values(), ...staff.values()].map(({ person }) => person).filter((person) => person.hasPosition && person.root.visible)
    .map((person) => ({ x: person.root.position.x, z: person.root.position.z, isWalking: isWalking(person) }));
  const personOf = (key) => people.get(key)?.person ?? null;
  const staffOf = (id) => staff.get(id)?.person ?? null;
  const tagOf = (key) => people.get(key)?.tag.element ?? null;

  return { show, arrange, step, follow, highlight, refreshSignals, bodies, passersby, personOf, staffOf, tagOf, destinations, celebrations };
}
