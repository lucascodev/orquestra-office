import { FULL_TAGS_FROM_SCALE } from "../../domain/headquarters/label-detail.js";
import { isScreenLit } from "../../domain/office/agent-status.js";
import { clockAt } from "../../domain/shared/local-time.js";
import { SCREEN_GLASS, stationGroup } from "../furniture/furniture.js";
import { group, THREE } from "../kit.js";

const GLASS = new THREE.PlaneGeometry(SCREEN_GLASS.width, SCREEN_GLASS.height);
const IN_FRONT = 0.004;
const FAR_WIDTH = 256;
const NEAR_WIDTH = 896;
const FAR_REFRESH_SECONDS = 1.5;
const NEAR_REFRESH_SECONDS = 0.12;
const PAINTS_PER_STEP = 2;
const LOOK_EVERY_SECONDS = 1;
const ANISOTROPY = 8;
// The map is only seen from the front, and these seats have their computers turned away from it.
const FACES_AWAY = 1;

function screensOf({ desk, seats, theme }) {
  return seats.filter(({ agent, direction }) => agent && direction !== FACES_AWAY && isScreenLit(agent))
    .map(({ agent, cx, direction }) => ({ agentKey: agent.key, x: cx, edgeZ: desk.z + desk.d, direction, accent: theme.screen }));
}

function createGlass(parent, { x, edgeZ, direction }) {
  const canvas = document.createElement("canvas");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = ANISOTROPY;
  const mesh = new THREE.Mesh(GLASS, new THREE.MeshBasicMaterial({ map: texture }));
  mesh.position.set(0, SCREEN_GLASS.bottom + SCREEN_GLASS.height / 2, SCREEN_GLASS.z - IN_FRONT);
  mesh.rotation.y = Math.PI;
  const station = stationGroup(parent, x, edgeZ, direction);
  station.add(mesh);
  station.updateMatrixWorld(true);

  function dispose() {
    parent.remove(station);
    mesh.material.dispose();
    texture.dispose();
  }

  return { canvas, texture, center: mesh.getWorldPosition(new THREE.Vector3()), dispose };
}

/**
 * The computers of the agents at work, each with its own picture. Only those in sight are drawn again, a couple per step, so many
 * agents cost the same as a few: often and in detail up close, now and then from afar.
 */
export function createComputerScreens(scene, { desktopOf, paintDesktop, desktopSize, onLook }) {
  const root = group(scene);
  const shown = new Map();
  const onView = new THREE.Vector3();
  let startedAt = null;
  let lastLook = -Infinity;

  function show(islands) {
    const wanted = new Map(islands.flatMap(screensOf).map((screen) => [screen.agentKey, screen]));
    for (const [key, { signature, glass }] of shown) {
      if (JSON.stringify(wanted.get(key)) === signature) continue;
      glass.dispose();
      shown.delete(key);
    }
    for (const [key, screen] of wanted) {
      if (!shown.has(key)) shown.set(key, { ...screen, signature: JSON.stringify(screen), glass: createGlass(root, screen), desktop: null, width: 0, clock: "", changedAt: 0, paintedAt: -Infinity });
    }
  }

  function isInSight({ glass }, camera) {
    onView.copy(glass.center).project(camera);
    return Math.abs(onView.x) <= 1.05 && Math.abs(onView.y) <= 1.05;
  }

  function paint(screen, desktop, { width, clock, now, seconds }) {
    const { canvas, texture } = screen.glass;
    if (screen.width !== width) {
      // A texture keeps the size it was first sent with.
      texture.dispose();
      canvas.width = width;
      canvas.height = Math.round((width * desktopSize.height) / desktopSize.width);
    }
    if (screen.desktop !== desktop) screen.changedAt = screen.desktop ? now : -Infinity;
    Object.assign(screen, { desktop, width, clock, paintedAt: now });
    const ctx = canvas.getContext("2d");
    ctx.setTransform(width / desktopSize.width, 0, 0, canvas.height / desktopSize.height, 0, 0);
    paintDesktop(ctx, desktop, { clock, accent: screen.accent, seconds, sinceChange: now - screen.changedAt });
    texture.needsUpdate = true;
  }

  /** "seconds" null keeps the screens still, apart from what changes on them. */
  function step(seconds, { now, localNow, camera, scale }) {
    startedAt ??= now;
    const isNear = scale >= FULL_TAGS_FROM_SCALE;
    const width = isNear ? NEAR_WIDTH : FAR_WIDTH;
    const refresh = isNear ? NEAR_REFRESH_SECONDS : FAR_REFRESH_SECONDS;
    const clock = clockAt(localNow);
    const inSight = [...shown.values()].filter((screen) => isInSight(screen, camera));
    if (isNear && now - lastLook >= LOOK_EVERY_SECONDS) {
      lastLook = now;
      onLook(inSight.map(({ agentKey }) => agentKey));
    }
    const due = inSight.map((screen) => ({ screen, desktop: desktopOf(screen.agentKey) })).filter(({ screen, desktop }) => desktop && (
      screen.desktop !== desktop || screen.width !== width || screen.clock !== clock || (seconds !== null && now - screen.paintedAt >= refresh)));
    due.sort((one, other) => one.screen.paintedAt - other.screen.paintedAt);
    due.slice(0, PAINTS_PER_STEP).forEach(({ screen, desktop }) => paint(screen, desktop, { width, clock, now, seconds: seconds === null ? null : now - startedAt }));
  }

  return { show, step };
}
