import { LIBRARIAN } from "../../data/headquarters-library.js";
import { daylightAt } from "../../domain/ambient/daylight.js";
import { workedSecondsAt } from "../../domain/behavior/staff-day.js";
import { boundsToFrameAt, wholeHeadquartersBounds } from "../../domain/camera/frame-target.js";
import { pressOn } from "../../domain/camera/repeated-press.js";
import { centerBetweenPanels, panBy, screenToGround, zoomAt } from "../../domain/camera/viewpoint.js";
import { projectAtPoint } from "../../domain/headquarters/area-of-point.js";
import { layoutHeadquarters } from "../../domain/headquarters/headquarters-layout.js";
import { headquartersSpots } from "../../domain/headquarters/headquarters-spots.js";
import { areaLabelDetail } from "../../domain/headquarters/label-detail.js";
import { projectShelves } from "../../domain/headquarters/project-shelves.js";
import { projectServers } from "../../domain/headquarters/project-servers.js";
import { headquartersRoutes } from "../../domain/navigation/headquarters-routes.js";
import { hourOf, localSecondsAt } from "../../domain/shared/local-time.js";
import { buildCommonRooms } from "../furniture/common-rooms.js";
import { buildHeadquartersShell } from "../furniture/headquarters-shell.js";
import { buildIsland } from "../furniture/island.js";
import { monumentSign } from "../furniture/monument-sign.js";
import { buildYard } from "../furniture/yard.js";
import { THREE } from "../kit.js";
import { placeLamps } from "../room-light.js";
import { FIGURE_LAYER, isShown } from "../people/crowd.js";
import { createAmbientLife } from "./ambient-life.js";
import { createAreaLabels } from "./area-labels.js";
import { attachCameraInput } from "./camera-input.js";
import { createCameraRig } from "./camera-rig.js";
import { createComputerScreens } from "./computer-screens.js";
import { createConfetti } from "./confetti.js";
import { createDaylight } from "./daylight.js";
import { createHeadquartersPeople } from "./headquarters-people.js";
import { watchHover } from "./hover-watch.js";
import { createProjectLibrary } from "./project-library.js";
import { createProjectServers } from "./project-servers.js";
import { batchStatic } from "./static-batch.js";

// Sharper than two device pixels per CSS pixel costs four times the drawing for a difference nobody sees.
const MAX_PIXEL_RATIO = 2;
const FOLLOW_MIN_ZOOM = 2;
const FOLLOW_STILL = 1e-3;
const MAP_LABEL = "Mapa da Sede";
const MAP_INSTRUCTIONS = "Arraste ou use as setas para mover, a roda, a pinça ou + e - para aproximar e afastar, duplo clique para seguir um agente ou enquadrar uma sala, 0 para enquadrar a Sede inteira e Esc para parar de seguir um agente.";
const FRAME_MS = 1000 / 30;
const MAX_STEP_SECONDS = 0.25;
const ROUTINE_CHECK_MS = 2_000;
const SIGNAL_REFRESH_MS = 1_000;
const DAYLIGHT_CHECK_MS = 5_000;

const seatSignature = (seat) => (seat.agent ? seat.agent.key : `-${seat.role ?? ""}`);
const islandSignature = (island) => `${island.projectKey}|${island.theme.id}|${island.x}|${island.z}|${island.seats.map(seatSignature).join(",")}`;
const siteSignature = (layout) => `${layout.size.D}|${layout.corners.map((corner) => corner.index).join(",")}`;
const routesSignature = (layout) => `${siteSignature(layout)}|${layout.islands.length}`;
const agentsOf = (projects) => Object.values(projects).flatMap((project) => Object.values(project.agents));

function disposePiece(piece) {
  piece.traverse((node) => {
    if (node.isInstancedMesh) node.dispose();
    else if (node.isMesh) {
      node.material.map?.dispose();
      node.material.dispose();
    }
  });
}

function buildSite(layout) {
  const piece = new THREE.Group();
  buildYard(piece, layout);
  buildHeadquartersShell(piece, layout);
  buildCommonRooms(piece, layout);
  monumentSign(piece, layout.yard.sign);
  return batchStatic(piece);
}

const islandPiece = (island) => batchStatic(buildIsland(new THREE.Group(), island));

// The building, the common rooms and the yard as one static piece, one piece per island that is rebuilt alone when its project,
// theme or occupants change, and the people on top, who live through every rebuild.
// While measuring, each frame waits for the GPU to finish, so the time read is the whole frame and not only the commands sent.
export function createHeadquartersRenderer({
  onFrame = () => {}, onPick = () => {}, onPickIsland = () => {}, onPickServer = () => {}, onPickBookcase = () => {}, onFollowChange = () => {}, onManualMove = () => {}, onView = () => {},
  onHover = () => {}, describeStatus = (status) => status, isMeasuring = false, clockNow = () => Date.now(), computerScreens,
} = {}) {
  const stage = document.createElement("div");
  stage.className = "hq-stage";
  const canvas = document.createElement("canvas");
  canvas.className = "hq-canvas";
  const labelLayer = document.createElement("div");
  labelLayer.className = "hq-labels";
  const tagLayer = document.createElement("div");
  tagLayer.className = "hq-tags";
  const instructions = document.createElement("p");
  instructions.className = "hq-instructions";
  instructions.id = "hq-map-instructions";
  instructions.textContent = MAP_INSTRUCTIONS;
  stage.tabIndex = 0;
  stage.setAttribute("role", "region");
  stage.setAttribute("aria-label", MAP_LABEL);
  stage.setAttribute("aria-describedby", instructions.id);
  stage.append(canvas, labelLayer, tagLayer, instructions);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));

  const isMotionReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const scene = new THREE.Scene();
  const rig = createCameraRig({ isMotionReduced });
  scene.add(rig.sun, rig.sun.target);
  const showDaylight = createDaylight({ scene, sun: rig.sun, moveSun: rig.moveSun, stage });
  const localNow = () => localSecondsAt(Date.now());

  const people = createHeadquartersPeople({ scene, tagLayer, onPick: pickTag, describeStatus, isMotionReduced, clockNow, localNow });
  const throwConfetti = createConfetti(scene);
  const hoveredAt = watchHover({ stage, agentAt });
  const ambient = createAmbientLife(scene);
  const servers = createProjectServers(scene);
  const computers = createComputerScreens(scene, computerScreens);
  const library = createProjectLibrary(scene);
  const labels = createAreaLabels(labelLayer);
  const raycaster = new THREE.Raycaster();
  raycaster.layers.enable(FIGURE_LAYER);
  let layout = null;
  let librarianDay = null;
  let site = null;
  let siteKey = "";
  let routes = null;
  let routesKey = "";
  const islands = new Map();
  let isDirty = true;
  let lastStep = 0;
  let lastRoutineCheck = 0;
  let lastSignalRefresh = 0;
  let lastDaylightCheck = 0;
  let followedKey = null;
  let followScale = 1;
  let lastPress = null;

  function replace(previous, next) {
    if (previous) {
      scene.remove(previous);
      disposePiece(previous);
    }
    scene.add(next);
    return next;
  }

  function surroundings() {
    const hour = hourOf(localNow());
    return { hour, isDark: daylightAt(hour).isDark, people: people.passersby() };
  }

  function showSite() {
    const key = siteSignature(layout);
    if (key === siteKey) return;
    siteKey = key;
    site = replace(site, buildSite(layout));
    placeLamps(layout);
    showDaylight(hourOf(localNow()));
    ambient.show(layout, surroundings());
    rig.setMap(wholeHeadquartersBounds(layout));
  }

  function showIslands() {
    for (const island of layout.islands) {
      const key = islandSignature(island);
      const shown = islands.get(island.index);
      if (shown?.key === key) continue;
      islands.set(island.index, { key, piece: replace(shown?.piece, islandPiece(island)) });
    }
    for (const [index, { piece }] of islands) {
      if (index < layout.islands.length) continue;
      scene.remove(piece);
      disposePiece(piece);
      islands.delete(index);
    }
  }

  function routesFor() {
    const key = routesSignature(layout);
    if (key !== routesKey) {
      routesKey = key;
      routes = headquartersRoutes(layout);
    }
    return routes.routeFor;
  }

  function show(projects, outbox, { noteCounts, docCounts }) {
    layout = layoutHeadquarters(projects);
    showSite();
    showIslands();
    const serversNow = projectServers(layout, projects, noteCounts);
    servers.show(serversNow);
    computers.show(layout.islands);
    const shelvesNow = projectShelves(layout, projects, docCounts);
    library.show(shelvesNow);
    const spots = headquartersSpots(layout);
    librarianDay = spots.staff.find(({ id }) => id === LIBRARIAN.id);
    people.show({ layout, spots, routeFor: routesFor(), agents: agentsOf(projects), outbox }, performance.now() / 1000);
    labels.show(layout, serversNow, shelvesNow);
    isDirty = true;
  }

  function resize() {
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    renderer.setSize(width, height, false);
    rig.setViewport(width, height);
    isDirty = true;
  }

  // People move 30 times a second, smooth enough to the eye at half the drawing of every screen refresh; with reduced motion
  // they only change when something does. The staff is always in the building, so there is always someone to move.
  function stepPeople(now) {
    const elapsed = now - lastStep;
    if (elapsed < FRAME_MS || (isMotionReduced && !isDirty)) return;
    lastStep = now;
    const seconds = now / 1000;
    if (now - lastRoutineCheck > ROUTINE_CHECK_MS) {
      lastRoutineCheck = now;
      people.arrange(seconds);
    }
    const ambientSeconds = isMotionReduced ? null : localNow();
    const bookSeconds = isMotionReduced ? null : workedSecondsAt(librarianDay, ambientSeconds);
    const librarian = people.staffOf(LIBRARIAN.id);
    if (librarian) library.direct(librarian, librarianDay.posts, bookSeconds);
    people.step(Math.min(elapsed / 1000, MAX_STEP_SECONDS), seconds);
    throwConfetti(people.celebrations());
    if (librarian) library.step(librarian, librarianDay.posts, bookSeconds);
    ambient.step(ambientSeconds, surroundings());
    servers.step(ambientSeconds);
    computers.step(ambientSeconds, { now: seconds, localNow: localNow(), camera: rig.camera, scale: rig.viewpoint().scale });
    isDirty = true;
  }

  // Apart from the people, because the hour also goes by for whoever asked for less motion.
  function followTheHour(now) {
    if (now - lastDaylightCheck < DAYLIGHT_CHECK_MS) return;
    lastDaylightCheck = now;
    if (showDaylight(hourOf(localNow()))) isDirty = true;
  }

  // The tags are HTML over the canvas: their text changes without drawing the scene again.
  function refreshSignals(now) {
    if (now - lastSignalRefresh < SIGNAL_REFRESH_MS) return;
    lastSignalRefresh = now;
    people.refreshSignals();
  }

  const groundOf = (person) => ({ x: person.root.position.x, z: person.root.position.z });
  const followTargetOf = (person) => centerBetweenPanels({ point: groundOf(person), scale: followScale, viewport: rig.viewport(), insets: rig.insets() });

  function stopFollowing() {
    if (!followedKey) return;
    followedKey = null;
    people.highlight(null);
    onFollowChange(null);
  }

  // Following glides to the agent first and then keeps the hip in the middle of what the panels leave free, on every frame.
  function keepFollowing() {
    if (!followedKey) return;
    const person = people.personOf(followedKey);
    if (!person) {
      stopFollowing();
      return;
    }
    const target = followTargetOf(person);
    if (rig.isGliding()) {
      rig.retarget(target);
      return;
    }
    const current = rig.viewpoint();
    const isStill = Math.hypot(current.target.x - target.x, current.target.z - target.z) < FOLLOW_STILL && current.scale === followScale;
    if (isStill) return;
    rig.jumpTo({ target, scale: followScale });
    isDirty = true;
  }

  // Zooming keeps following, around the agent; only moving the camera away stops it.
  function zoomFollowing(factor) {
    const { min, max } = rig.limits();
    followScale = Math.min(max, Math.max(min, followScale * factor));
    isDirty = true;
  }

  function follow(key) {
    const person = people.personOf(key);
    if (!person) return;
    followedKey = key;
    people.highlight(key);
    followScale = Math.max(rig.viewpoint().scale, rig.limits().min * FOLLOW_MIN_ZOOM);
    rig.glideTo({ target: followTargetOf(person), scale: followScale }, performance.now());
    onFollowChange(key);
    isDirty = true;
  }

  function tick(now) {
    requestAnimationFrame(tick);
    if (!layout || !canvas.isConnected || document.hidden) return;
    const workStart = performance.now();
    refreshSignals(now);
    followTheHour(now);
    stepPeople(now);
    keepFollowing();
    if (rig.step(now)) isDirty = true;
    onHover(hoveredAt(now));
    if (!isDirty) return;
    isDirty = false;
    const { scale } = rig.viewpoint();
    people.follow(rig.camera, now / 1000, scale);
    labels.place(rig.camera, areaLabelDetail(scale));
    renderer.render(scene, rig.camera);
    onView({ layout, viewpoint: rig.viewpoint(), viewport: rig.viewport(), insets: rig.insets() });
    if (isMeasuring) renderer.getContext().finish();
    onFrame({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, scale, at: now, workMs: performance.now() - workStart });
  }

  function aimAt({ x, y }) {
    const { width, height } = rig.viewport();
    raycaster.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, -(y / height) * 2 + 1), rig.camera);
  }

  function serverAt(at) {
    aimAt(at);
    return servers.projectAt(raycaster);
  }

  function bookcaseAt(at) {
    aimAt(at);
    return library.bookcaseAt(raycaster);
  }

  function agentAt(at) {
    aimAt(at);
    const hit = raycaster.intersectObjects(people.bodies(), true).find(({ object }) => isShown(object));
    for (let node = hit?.object; node; node = node.parent) if (node.userData.agentKey) return node.userData.agentKey;
    return null;
  }

  function press(key, at) {
    lastPress = pressOn({ key, at, now: performance.now() }, lastPress);
    return lastPress;
  }

  // Pressed with the keyboard, a tag has no point on the map and no second press to wait for.
  function pickTag(key, event) {
    const rect = stage.getBoundingClientRect();
    const at = event.detail > 0 ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : null;
    const pressed = press(key, at);
    if (!pressed.isRepeated) onPick(pressed.key);
  }

  const islandAt = (at) => projectAtPoint(layout, screenToGround(rig.viewpoint(), at, rig.viewport()));

  function moveCamera(next) {
    if (!layout) return;
    stopFollowing();
    rig.jumpTo(next(rig.viewpoint()));
    isDirty = true;
    onManualMove();
  }

  function glideCamera(bounds) {
    stopFollowing();
    rig.glideToBounds(bounds, performance.now());
    isDirty = true;
  }

  const center = () => ({ x: rig.viewport().width / 2, y: rig.viewport().height / 2 });

  function zoomBy(factor, at) {
    if (followedKey) {
      zoomFollowing(factor);
      return;
    }
    moveCamera((viewpoint) => zoomAt(viewpoint, { factor, at, viewport: rig.viewport(), limits: rig.limits() }));
  }

  const centerOn = (point) => moveCamera(({ scale }) => ({ target: centerBetweenPanels({ point, scale, viewport: rig.viewport(), insets: rig.insets() }), scale }));

  const zoomAtCenter = (factor) => zoomBy(factor, center());

  function frameWhole() {
    if (layout) glideCamera(wholeHeadquartersBounds(layout));
  }

  function frame(bounds) {
    if (layout && bounds) glideCamera(bounds);
  }

  function setFrameInsets(insets) {
    rig.setInsets(insets);
    isDirty = true;
  }

  attachCameraInput({ surface: canvas, region: stage }, {
    pan: (dx, dy) => moveCamera((viewpoint) => panBy(viewpoint, { dx, dy })),
    zoomAt: zoomBy,
    zoomAtCenter,
    frameAt: (at) => {
      if (!layout) return;
      if (lastPress?.key) {
        follow(lastPress.key);
        return;
      }
      glideCamera(boundsToFrameAt(layout, screenToGround(rig.viewpoint(), at, rig.viewport())));
      onManualMove();
    },
    frameWhole,
    stopFollowing,
    pick: (at) => {
      if (!layout) return;
      const { key, isRepeated } = press(agentAt(at), at);
      if (isRepeated) return;
      if (key) {
        onPick(key);
        return;
      }
      const serverKey = serverAt(at);
      if (serverKey) {
        onPickServer(serverKey);
        return;
      }
      const bookcase = bookcaseAt(at);
      if (bookcase) {
        onPickBookcase(bookcase.projectKey);
        return;
      }
      const projectKey = islandAt(at);
      if (projectKey) onPickIsland(projectKey);
    },
  });

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    const at = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    canvas.style.cursor = layout && (agentAt(at) || serverAt(at) || bookcaseAt(at) || islandAt(at)) ? "pointer" : "";
  });
  new ResizeObserver(resize).observe(stage);
  requestAnimationFrame(tick);

  const invalidate = () => { isDirty = true; };

  return {
    element: stage, show, resize, invalidate, follow, stopFollowing, scene, rig, frame, frameWhole, zoomAtCenter, centerOn, setFrameInsets,
    layoutShown: () => layout, followedKey: () => followedKey, destinations: () => people.destinations(), tagOf: (key) => people.tagOf(key),
  };
}
