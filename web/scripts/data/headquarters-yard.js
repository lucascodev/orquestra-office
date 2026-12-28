// "beyondFront" is measured forward from the facade, which moves with the number of rows; a plain "z" is measured from the back wall.
export const MAP_MARGIN = 2;
export const YARD_DEPTH = 9;

export const YARD = {
  path: { x: 21.5, beyondFront: 0, w: 2.4, d: 9 },
  parking: { x: 1, beyondFront: 3.4, w: 9, d: 4.6 },
  parkingStripes: [
    { x: 3, beyondFront: 3.4, w: 0.08, d: 2 },
    { x: 5.2, beyondFront: 3.4, w: 0.08, d: 2 },
    { x: 7.4, beyondFront: 3.4, w: 0.08, d: 2 },
  ],
  cars: [
    { x: 1.6, beyondFront: 4, w: 1.6, d: 1, height: 0.7, colorIndex: 0 },
    { x: 4, beyondFront: 4.2, w: 1.6, d: 1, height: 0.7, colorIndex: 1 },
    { x: 8.1, beyondFront: 3.9, w: 1.6, d: 1, height: 0.7, colorIndex: 2 },
  ],
  sign: {
    base: { x: 10.2, beyondFront: 3.4, w: 11, d: 1.4, height: 0.15 },
    block: { x: 10.4, beyondFront: 3.6, w: 10.6, d: 1, height: 1 },
    text: "ORQUESTRA",
  },
  flagpole: { x: 24.6, beyondFront: 3.2, height: 4.2, flagWidth: 1.3 },
  // The ones east of the building stand between the camera and its rooms, so they stay small. The ones with an id are raked by the gardener.
  trees: [
    { id: "west-ipe", x: -1, beyondFront: 1.2, species: "ipe", size: 1.15 },
    { id: "west-oak", x: -0.9, beyondFront: 6.3, species: "oak", size: 1.3 },
    { x: -1.1, z: 2.6, species: "pine", size: 1.5 },
    { x: -1.2, z: 6.2, species: "birch", size: 1.4 },
    { x: -1, z: 10.4, species: "oak", size: 1.35 },
    { x: -1.2, z: 14.4, species: "pine", size: 1.35 },
    { x: 4.2, z: -1.1, species: "oak", size: 1.4 },
    { x: 9.6, z: -1.2, species: "birch", size: 1.45 },
    { x: 14.8, z: -1.1, species: "pine", size: 1.55 },
    { x: 20.4, z: -1.1, species: "pinkIpe", size: 1.4 },
    { x: 26.2, z: -1.2, species: "oak", size: 1.35 },
    { x: 31.4, z: -1.1, species: "birch", size: 1.35 },
    { id: "sign-oak", x: 11.2, beyondFront: 7.7, species: "oak", size: 1.25 },
    { id: "path-ipe", x: 20.2, beyondFront: 7.8, species: "pinkIpe", size: 1.2 },
    { id: "corner-birch", x: 34, beyondFront: 0.9, species: "birch", size: 0.95 },
    { id: "corner-pine", x: 34, beyondFront: 6.6, species: "pine", size: 1.25 },
    { id: "east-birch", x: 34.1, z: 3.4, species: "birch", size: 0.9 },
    { id: "east-ipe", x: 34.1, z: 9.4, species: "ipe", size: 0.85 },
    { id: "east-oak", x: 34.1, z: 14.4, species: "oak", size: 0.8 },
    { id: "bikes-ipe", x: 28.5, beyondFront: 1.8, species: "ipe", size: 1.1 },
    { id: "fountain-oak", x: 28.6, beyondFront: 7.6, species: "oak", size: 1.1 },
  ],
  benches: [
    { x: 14, beyondFront: 6.4, w: 1.4, d: 0.4, height: 0.45 },
    { x: 17, beyondFront: 6.4, w: 1.4, d: 0.4, height: 0.45 },
    { x: 25.6, beyondFront: 6.5, w: 1.4, d: 0.4, height: 0.45 },
  ],
  flowerBeds: [
    { x: 0.4, beyondFront: 0.25, w: 4.2, d: 0.6 },
    { x: 5.4, beyondFront: 0.25, w: 4.2, d: 0.6 },
    { x: 10.4, beyondFront: 0.25, w: 4.2, d: 0.6 },
    { x: 15.4, beyondFront: 0.25, w: 4.2, d: 0.6 },
    { x: 26.4, beyondFront: 0.25, w: 6.2, d: 0.6 },
  ],
  lampPosts: [
    { x: 21.1, beyondFront: 1.6 },
    { x: 24.2, beyondFront: 1.6 },
    { x: 21.1, beyondFront: 6.6 },
    { x: 24.2, beyondFront: 6.6 },
  ],
  fountain: { x: 30.2, beyondFront: 4.4, radius: 1.15 },
  bikeRack: { x: 25.4, beyondFront: 1.3, w: 1.5, d: 1.5, bikes: 3 },
  arrival: { x: 22.7, beyondFront: 3 },
  exit: { x: 22.75, beyondFront: 0.6 },
};
