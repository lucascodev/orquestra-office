import { MAP_TEXT } from "../../data/text/places.js";
import { ISLAND_SEATS } from "../../domain/headquarters/island-grid.js";
import { countPhrase } from "../../domain/text/count-phrase.js";
import { fillPhrase } from "../../domain/text/fill-phrase.js";
import { worldPointOnScreen } from "./name-tags.js";

const LABELED_AREAS = new Set(["meeting", "pantry", "games", "lounge", "work", "reception", "servers", "director", "library"]);
const AREA_LABEL_INSET = 0.7;
const AREA_LABEL_HEIGHT = 1.1;
const ISLAND_LABEL_HEIGHT = 2.5;
const SERVER_LABEL_RISE = 0.25;
const SHELF_LABEL_RISE = 0.35;
const FREE_ISLAND_TEXT = fillPhrase(MAP_TEXT.freeIslandSeats, { seats: ISLAND_SEATS });

function areaEntries(layout) {
  return layout.areas.filter((area) => LABELED_AREAS.has(area.id)).map((area) => ({
    kind: "area", text: area.name, point: { x: area.x + AREA_LABEL_INSET, y: AREA_LABEL_HEIGHT, z: area.z + AREA_LABEL_INSET },
  }));
}

function islandEntries(layout) {
  return layout.islands.map((island) => ({
    kind: island.projectKey ? "island" : "free-island",
    text: island.projectKey ? island.projectName : FREE_ISLAND_TEXT,
    detail: island.projectKey ? ` · ${island.theme.name}` : "",
    point: { x: island.desk.x + island.desk.w / 2, y: ISLAND_LABEL_HEIGHT, z: island.desk.z + island.desk.d / 2 },
  }));
}

// Nothing to count says nothing: ten plates reading "no notes" only covered each other.
const countText = (forms, count) => (count === 0 ? "" : countPhrase(forms, count));

function serverEntries(servers) {
  return servers.filter((server) => server.projectKey).map(({ rack, projectName, noteCount }) => ({
    kind: "server", text: projectName, detail: countText(MAP_TEXT.notes, noteCount),
    point: { x: rack.x + rack.w / 2, y: rack.height + SERVER_LABEL_RISE, z: rack.z + rack.d / 2 },
  }));
}

function shelfEntries(shelves) {
  return shelves.filter(({ projectKey }) => projectKey).map(({ shelf, projectName, docCount }) => ({
    kind: "shelf", text: projectName, detail: countText(MAP_TEXT.documents, docCount),
    point: { x: shelf.x + shelf.w / 2, y: shelf.height + SHELF_LABEL_RISE, z: shelf.z + shelf.d / 2 },
  }));
}

function labelOf({ kind, text, detail = "" }) {
  const label = document.createElement("span");
  label.className = `area-label is-${kind}`;
  // Hidden until "place" says where it goes, or it would show at the corner of the screen.
  label.hidden = true;
  label.textContent = text;
  if (detail) {
    const extra = document.createElement("span");
    extra.className = "area-label-detail";
    extra.textContent = detail;
    label.append(extra);
  }
  return label;
}

// From afar only the project names stay, without their theme. A chair reserved for a role keeps its place but has no
// plate: a name over an empty chair read as someone missing.
export function createAreaLabels(layer) {
  let labels = [];
  let signature = "";

  function show(layout, servers = [], shelves = []) {
    const entries = [...areaEntries(layout), ...islandEntries(layout), ...serverEntries(servers), ...shelfEntries(shelves)];
    const next = JSON.stringify(entries);
    if (next === signature) return;
    signature = next;
    labels = entries.map((entry) => ({ element: labelOf(entry), point: entry.point }));
    layer.replaceChildren(...labels.map(({ element }) => element));
  }

  function place(camera, detail) {
    if (layer.dataset.detail !== detail) layer.dataset.detail = detail;
    for (const { element, point } of labels) {
      const { left, top, isInView } = worldPointOnScreen(point, camera);
      element.style.left = left;
      element.style.top = top;
      element.hidden = !isInView;
    }
  }

  return { show, place };
}
