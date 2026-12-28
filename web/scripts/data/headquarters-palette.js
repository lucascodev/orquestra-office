import { MAP_TEXT } from "./text/pt-br/places.js";

export const HEADQUARTERS_PALETTE = {
  floors: {
    meeting: "#c9cfdc", pantry: "#ebe4d6", games: "#3a3f5c", lounge: "#c4a882", corridor: "#e3ddd0", work: "#ddd6c8", reception: "#d9d4c7",
    servers: "#3b4254", director: "#a9825c", library: "#b9946a",
  },
  slab: "#bfb9ad",
  wall: "#d8d4ca",
  glass: "#9fb3c8",
  glassOpacity: 0.28,
  accent: "#e8956b",
  furniture: {
    meetingTable: "#f4f6f8", chair: "#2a2d36", whiteboard: "#ffffff", coffeeCounter: "#5a3a24", fridge: "#e8eef2", highTable: "#f4f6f8",
    window: "#9fb3c8", pingpongTable: "#2b8a4f", net: "#f4f6f8", arcade: "#ff4fd8", puff: "#e3c13b", sofa: "#e85a3a", coffeeTable: "#f4f6f8",
    plant: "#3a6b34", receptionCounter: "#9a6a44", sign: "#e8956b", bench: "#7d8594", waterCooler: "#e8eef2", vendingMachine: "#c23b46",
    serverRack: "#2a2e3a", coolingUnit: "#dfe5ec", consoleDesk: "#39404f", powerCabinet: "#c3c9d2",
    executiveDesk: "#6e4426", executiveChair: "#2b2422", credenza: "#5a3a24", couch: "#2f5d50", roundTable: "#f1e7d3", floorLamp: "#ffe2a8",
    bookshelf: "#6b4a30", readingTable: "#8a5a34", armchair: "#7a3f2c",
  },
  yard: {
    lawn: "#6d9a52", path: "#c9b28f", asphalt: "#3b3f47", stripe: "#dcdce1", signBlock: "#2a2a31", signBase: "#3b3f47", pole: "#c9ced6",
    flag: "#e8956b", bench: "#9a6a44", cars: ["#5b8cff", "#f07a4a", "#e3c13b"],
    stone: "#b9b4a8", soil: "#5a4030", water: "#5cb8e6", spray: "#d8f1ff", lamp: "#ffe9a8",
    flowers: ["#ff7aa8", "#ffd166", "#ffffff", "#b28cff", "#f07a4a"],
  },
  minimap: { ground: "#4f7d43", building: "#bfb9ad", alert: "#e6c35c", footprint: "#ffffff" },
};

export const NEUTRAL_ISLAND_THEME = {
  id: "sede", name: MAP_TEXT.freeIsland,
  cabinet: "#eef1f5", leg: "#c9ced6", chair: "#9aa2b4", screen: "#4fb7e8", keyboard: "#e9edf2", desk: "#ece7dc", rug: "#cfc8b8", divider: "#b9b0a0",
  items: ["#3a6ab0", "#e85a3a", "#f2c94c", "#47b85e", "#8a4ab0", "#2b2f3a", "#e8ecf3", "#ff7aa8"],
};
