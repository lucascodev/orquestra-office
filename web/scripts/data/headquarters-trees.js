// Measured from the foot of the trunk for a "size" of 1; "tone" lightens a clump up in the sun or darkens one in the shade.
const clump = (x, y, z, span, tone) => ({ x, y, z, span, tone });

export const TREE_SPECIES = {
  oak: {
    trunk: { color: "#6b4a2a", height: 1.15, radius: 0.13 },
    leaves: "#4d8a3c",
    litter: ["#8fae4a", "#c98a3a"],
    clumps: [
      clump(0.34, 1.12, 0.12, 0.78, -0.16), clump(-0.36, 1.18, 0.1, 0.8, -0.12), clump(0.02, 1.16, -0.36, 0.78, -0.18), clump(-0.02, 1.2, 0.38, 0.74, -0.06),
      clump(0, 1.5, 0, 1.02, 0.04), clump(0.24, 1.72, -0.12, 0.62, 0.14), clump(-0.16, 1.86, 0.08, 0.6, 0.24),
    ],
  },
  ipe: {
    trunk: { color: "#5d4433", height: 1.25, radius: 0.1 },
    leaves: "#f0bd2d",
    litter: ["#f0bd2d", "#ffd84f"],
    clumps: [
      clump(0.38, 1.3, 0.06, 0.62, -0.12), clump(-0.36, 1.36, -0.08, 0.64, -0.08), clump(0.04, 1.3, 0.38, 0.58, -0.04), clump(0, 1.38, -0.34, 0.56, -0.14),
      clump(0.05, 1.62, 0.02, 0.8, 0.02), clump(-0.18, 1.84, 0.1, 0.46, 0.08),
    ],
  },
  pinkIpe: {
    trunk: { color: "#5a4238", height: 1.2, radius: 0.1 },
    leaves: "#e88bb4",
    litter: ["#e88bb4", "#f7b6d0"],
    clumps: [
      clump(0.36, 1.26, 0.1, 0.62, -0.1), clump(-0.34, 1.3, 0.04, 0.66, -0.06), clump(0.02, 1.28, -0.36, 0.6, -0.14), clump(0.06, 1.24, 0.36, 0.56, 0),
      clump(0, 1.56, 0, 0.84, 0.06), clump(0.16, 1.8, 0.02, 0.46, 0.12),
    ],
  },
  birch: {
    trunk: { color: "#e4dfd3", height: 1.5, radius: 0.075, marks: "#4a453d" },
    leaves: "#8bb84a",
    litter: ["#d6c24a", "#8bb84a"],
    clumps: [
      clump(0.18, 1.2, 0.08, 0.5, -0.14), clump(-0.2, 1.32, -0.04, 0.54, -0.1), clump(0.04, 1.4, 0.2, 0.52, 0),
      clump(0, 1.72, 0, 0.68, 0.06), clump(0.08, 2.06, 0, 0.5, 0.16), clump(-0.02, 2.32, 0.02, 0.3, 0.24),
    ],
  },
  pine: {
    trunk: { color: "#5a3f28", height: 0.6, radius: 0.1 },
    leaves: "#2f6b45",
    litter: ["#7a5a3a", "#5f4630"],
    tiers: [
      { y: 0.4, radius: 0.64, height: 0.78, tone: -0.14 }, { y: 0.84, radius: 0.53, height: 0.72, tone: -0.04 },
      { y: 1.28, radius: 0.41, height: 0.66, tone: 0.08 }, { y: 1.7, radius: 0.27, height: 0.58, tone: 0.2 },
    ],
  },
};
