import { RACK_LIGHT_CYCLES } from "../../data/headquarters-ambient.js";
import { litGroups } from "../../domain/ambient/blink-pattern.js";
import { rackLights, rackOfProject } from "../furniture/server-room.js";
import { box, group, THREE } from "../kit.js";
import { batchStatic } from "./static-batch.js";

// Spreads the lights of neighboring racks over the groups, so a whole rack never blinks as one.
const RACK_STRIDE = 5;
const LIGHT_STRIDE = 2;
const TARGET_COLOR = "#000000";

function buildLightGroup(servers, groupIndex) {
  const piece = new THREE.Group();
  servers.forEach(({ rack, projectKey }, rackIndex) => {
    if (projectKey) rackLights(piece, rack, (light) => (rackIndex * RACK_STRIDE + light * LIGHT_STRIDE) % RACK_LIGHT_CYCLES.length === groupIndex);
  });
  return batchStatic(piece);
}

function buildFronts(servers) {
  const piece = new THREE.Group();
  servers.forEach((server) => rackOfProject(piece, server));
  return batchStatic(piece);
}

function buildTargets(servers) {
  const targets = new THREE.Group();
  // Never drawn, only hit by the pointer.
  targets.visible = false;
  for (const { rack, projectKey } of servers.filter((server) => server.projectKey)) {
    box(targets, [rack.w, rack.height, rack.d], [rack.x, 0, rack.z], TARGET_COLOR).userData.serverProjectKey = projectKey;
  }
  targets.updateMatrixWorld(true);
  return targets;
}

function disposeGroup(piece) {
  piece.traverse((node) => {
    if (node.isInstancedMesh) node.dispose();
  });
}

// Apart from the static room, because the fronts change with the projects and their notes.
export function createProjectServers(scene) {
  const root = group(scene);
  let lightGroups = [];
  let targets = new THREE.Group();
  let signature = "";

  function show(servers) {
    const next = JSON.stringify(servers);
    if (next === signature) return;
    signature = next;
    disposeGroup(root);
    root.clear();
    lightGroups = RACK_LIGHT_CYCLES.map((_, groupIndex) => buildLightGroup(servers, groupIndex));
    targets = buildTargets(servers);
    root.add(...lightGroups, buildFronts(servers), targets);
  }

  function step(seconds) {
    litGroups(RACK_LIGHT_CYCLES, seconds).forEach((isLit, groupIndex) => {
      lightGroups[groupIndex].visible = isLit;
    });
  }

  const projectAt = (raycaster) => raycaster.intersectObjects(targets.children, false)[0]?.object.userData.serverProjectKey ?? null;

  return { show, step, projectAt };
}
